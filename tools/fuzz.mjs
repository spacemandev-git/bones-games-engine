// node tools/fuzz.mjs [NAME-PART] [COUNT] [FIRST]: breaks samples COUNT times (100000) for every target whose name holds NAME-PART,
// restarts after each trap or hang, shrinks what caused it and keeps it in build/fuzz/. Then: build/fuzz-run try NAME FILE
import { spawn, spawnSync, execSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { cpus } from "node:os";

const [part = "", count = "100000", first = "0"] = process.argv.slice(2);
const MEMORY_KB = 4_000_000, KINDS = 12;
const exe = "build/fuzz-run", dir = "build/fuzz";
mkdirSync(dir, { recursive: true });
if (!process.env.FUZZ_BUILT) {
  const b = spawnSync("tools/blood", ["build", "fuzz.main", "-o", exe], { stdio: ["ignore", "ignore", "inherit"] });
  if (b.status !== 0) process.exit(1);
}
const mine = `${dir}/run-${process.pid}`;
copyFileSync(exe, mine);
process.on("exit", () => { try { unlinkSync(mine); } catch { } });
const names = spawnSync(mine, ["list"], { encoding: "utf8" }).stdout.trim().split("\n").filter((n) => n.includes(part));

// Whoever builds a model from the text may take its time, as long as it ends.
const patience = (name) => name.endsWith("build") ? 90000 : 10000;
// One run of the program. Resolves with what it printed, and how it ended.
const run = (args) => new Promise((done) => {
  const p = spawn(mine, args, { env: { ...process.env, BLOOD_THREADS: "1" } });
  let out = "", err = "", why = "", quiet = Date.now();
  p.stdout.on("data", (d) => { out += d; quiet = Date.now(); });
  p.stderr.on("data", (d) => { if (err.length < 20000) err += d; });
  const timer = setInterval(() => {
    if (Date.now() - quiet > patience(args[1])) { why = "hang"; p.kill("SIGKILL"); return; }
    try { if (+execSync(`ps -o rss= -p ${p.pid}`, { encoding: "utf8" }) > MEMORY_KB) { why = "memory"; p.kill("SIGKILL"); } } catch { }
  }, 500);
  p.on("close", (code) => { clearInterval(timer); done({ out, err, code, why }); });
});
const lastAt = (out) => { const m = out.match(/at (\d+)\n(?![\s\S]*at \d+\n)/); return m ? +m[1] : -1; };
// What a failure is called, so the same defect is reported once.
const sign = (r) => r.why || (r.err.split("\n").filter((l) => /trap|overflow|at .*blood:\d+/.test(l)).slice(0, 4).join(" | ").replace(/\b0x[0-9a-f]+\b/g, "").slice(0, 700) || `exit ${r.code}`);

// The smallest input that still ends the same way: cut halves, quarters, … of its lines, then of its bytes.
let serial = 0;
async function shrink(name, bytes, want) {
  const file = `${dir}/shrink-${process.pid}-${serial++}`;
  const same = async (b) => { writeFileSync(file, b); const r = await run(["try", name, file]); return r.code !== 0 && r.code !== 3 && sign(r) === want; };
  let tries = 0;
  if (want !== "hang" && want !== "memory") for (const cut of [(b) => b.toString("latin1").split(/(?<=\n)/), (b) => b.toString("latin1").split("")]) {
    let p = cut(bytes);
    for (let n = Math.ceil(p.length / 2); n >= 1 && tries < 1500; n = n === 1 ? 0 : Math.ceil(n / 2)) {
      for (let i = 0; i < p.length && tries < 1500;) {
        const q = [...p.slice(0, i), ...p.slice(i + n)];
        tries++;
        if (q.length && await same(Buffer.from(q.join(""), "latin1"))) p = q; else i += n;
      }
    }
    bytes = Buffer.from(p.join(""), "latin1");
  }
  try { unlinkSync(file); } catch { }
  return bytes;
}

// Found so far, by target: traps and hangs by how they ended, complaints by their words.
const found = new Map(names.map((n) => [n, { seen: new Map(), bad: new Map(), ms: [0, 0], kb: [0, 0], left: 0 }]));
async function hunt({ name, at, end }) {
  const f = found.get(name);
  while (at < end && f.seen.size < KINDS) {
    const r = await run(["run", name, `${at}`, `${end - at}`, "16"]);
    for (const l of r.out.split("\n")) if (l.startsWith("bad ")) {
      const k = l.replace(/^bad \d+ /, "").replace(/[\d.]+/g, "#").slice(0, 40);
      f.bad.set(k, [(f.bad.get(k)?.[0] ?? 0) + 1, f.bad.get(k)?.[1] ?? l]);
    }
    if (r.code === 0 && !r.why) {
      const m = r.out.match(/slowest ([\d.e-]+) ms at (\d+), most memory (\d+) KB at (\d+)/);
      if (+m[1] > f.ms[0]) f.ms = [+m[1], m[2]];
      if (+m[3] > f.kb[0]) f.kb = [+m[3], m[4]];
      break;
    }
    const from = Math.max(lastAt(r.out), at);
    const fine = await run(["run", name, `${from}`, "16", "1"]);
    const seed = lastAt(fine.out), what = sign(fine);
    if (!f.seen.has(what)) {
      const file = `${dir}/${name.replace("/", "-")}-${seed}`;
      f.seen.set(what, [1, file]);
      spawnSync(mine, ["input", name, `${seed}`, file]);
      writeFileSync(file, await shrink(name, readFileSync(file), what));
    } else f.seen.get(what)[0]++;
    at = seed + 1;
  }
  if (--f.left === 0) report(name);
}
function report(name) {
  const f = found.get(name);
  const lines = [`${name}: ${f.seen.size + f.bad.size ? "BROKEN" : "ok"}, slowest ${f.ms[0].toFixed(1)} ms at ${f.ms[1]}, most memory ${f.kb[0]} KB at ${f.kb[1]}`];
  for (const [w, [n, p]] of f.seen) lines.push(`  ${n} x ${w}\n    ${p}: ${JSON.stringify(readFileSync(p).toString("latin1").slice(0, 200))}`);
  for (const [, [n, l]] of f.bad) lines.push(`  ${n} x ${l.slice(0, 400)}`);
  console.log(lines.join("\n"));
}
// Text a thousand times as long as usual must not take a thousand times as long squared.
async function grow(name) {
  const f = found.get(name), r = await run(["grow", name, name.endsWith("build") ? "200" : "2000"]);
  for (const l of r.out.split("\n")) if (l.startsWith("slow ")) f.bad.set(l, [1, l]);
  if (r.why || r.code) f.seen.set(`grown: ${sign(r)} ${r.out.trim().split("\n").pop()}`, [1, "/dev/null"]);
  if (--f.left === 0) report(name);
}
// Every target is cut into stretches of seeds, so slow ones use every worker.
const queue = [], stretch = Math.max(500, Math.ceil(+count / 20));
for (const name of names) { found.get(name).left = 1; queue.push({ name }); }
for (const name of names) for (let at = +first; at < +first + +count; at += stretch) {
  queue.push({ name, at, end: Math.min(at + stretch, +first + +count) });
  found.get(name).left++;
}
await Promise.all(Array.from({ length: Math.max(2, Math.floor(cpus().length * 0.6)) }, async () => { while (queue.length) { const j = queue.shift(); await (j.end ? hunt(j) : grow(j.name)); } }));
const failed = [...found.values()].filter((f) => f.seen.size + f.bad.size).length;
console.log(failed ? `${failed} of ${names.length} targets are broken` : `all ${names.length} targets are sound`);
process.exit(failed ? 1 : 0);
