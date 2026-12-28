// Puts the answers of the trial into one game, `games/test_trial_1`, which draws and plays each: `node judge.mjs [WITHOUT,...]` leaves out those that do not compile. Way D needs `ways/view.blood.txt` as `engine/ui/view.blood`.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../../../..'), out = join(root, 'games/test_trial_1'), skip = (process.argv[2] ?? '').split(',')
rmSync(out, { recursive: true, force: true }); mkdirSync(out)
writeFileSync(join(out, 'package.blood'), `/// The answers of the trial.
Package {
    name: "test_trial_1"
    entry: "test_trial_1.main"
    caps: [.Fs, .Stdio, .Env]
    deps: [Dep { name: "ui" }, Dep { name: "app" }, Dep { name: "plat", allow_ffi: true }, Dep { name: "rhi", allow_ffi: true }, Dep { name: "image", source: .Blood }]
}
`)
const samples = {
  1: `Run { tracked: 1, quests: [
        Quest { name: "The lost bell", icon: .Key, about: "The bell of Tarn has not rung since the flood. Somebody in the mill knows why.", reward: 120, steps: [Step { text: "Ask the miller", done: true }, Step { text: "Search the river", done: false }] },
        Quest { name: "Wolves at the gate", icon: .Shield, about: "Three nights in a row they came closer.", reward: 80, steps: [Step { text: "Light the fires", done: true }, Step { text: "Mend the fence", done: false }, Step { text: "Wait for the night", done: false }] },
        Quest { name: "A present for Mira", icon: .Gem, about: "She likes blue.", reward: 15, steps: [Step { text: "Find a blue stone", done: false }] }] }`,
  2: `Run { speed: 212.4, top_speed: 280.0, gear: 4, fuel: 12.0, lap: 2, laps: 3, time: 83.4, best: 79.1, place: 4, paused: false, powers: [Power { name: "Boost", icon: .Bolt, ready: 1.0 }, Power { name: "Shield", icon: .Shield, ready: 0.4 }, Power { name: "Oil", icon: .Skull, ready: 0.0 }] }`,
  3: `Run { coins: 260, fire: 0.7, recipes: [
        Recipe { name: "Long sword", icon: .Sword, group: "Weapons", about: "Reaches further than most.", can: false, needs: [Need { name: "Iron", have: 3, count: 5 }, Need { name: "Leather", have: 2, count: 1 }] },
        Recipe { name: "Buckler", icon: .Shield, group: "Weapons", about: "Light and quick.", can: true, needs: [Need { name: "Iron", have: 3, count: 2 }] },
        Recipe { name: "Lantern key", icon: .Key, group: "Weapons", about: "Opens what light has closed.", can: true, needs: [Need { name: "Brass", have: 9, count: 1 }] }] }`,
}
const structs = t => [...readFileSync(join(here, `tasks/${t}.md`), 'utf8').matchAll(/^pub struct (.*?\})/gm)].map(m => `@derive(ui.Shown) struct ${m[1]}`).join('\n')
const methods = { 1: 'fn Game.track(mut g: Game, i: u64) { g.log.push("track $i") }\nfn Game.give_up(mut g: Game, i: u64) { g.log.push("give_up $i") }', 2: '', 3: 'fn Game.make(mut g: Game, i: u64, n: u32) { g.log.push("make $i x$n") }' }
const shape = { 1: 'Step text:text done:yes\nQuest name:text icon:text about:text reward:num steps:list(Step)\nRun quests:list(Quest) tracked:num', 2: 'Power name:text icon:text ready:num\nRun speed:num top_speed:num gear:num fuel:num lap:num laps:num time:num best:num place:num powers:list(Power) paused:yes', 3: 'Need name:text have:num count:num\nRecipe name:text icon:text group:text about:text can:yes needs:list(Need)\nRun recipes:list(Recipe) coins:num fire:num' }
const calls = []
for (const f of readdirSync(join(here, 'answers')).filter(f => f.endsWith('.md')).sort()) {
  const [way, task, model] = f.replace('.md', '').split('-'), id = `${way}${task}${model[0]}`; let said = readFileSync(join(here, 'answers', f), 'utf8'); if (skip.includes(id)) continue
  if (id === 'd3h') said = said.replace('let mut ', 'let ') // counted as a mistake
  if (id === 'd2h') said = said.replace(/enum Msg \{\s*\}/, 'enum Msg { Nothing }') // counted as a mistake
  const defaults = { bool: 'false', f32: '0.0', u64: '0', u32: '0' }; if (/^[bd]/.test(id)) said = said.replace(/```fields\n[^]*?```/, t => t.replace(/^(\w+: (bool|f32|u64|u32)),?$/gm, (_, a, k) => `${a} = ${defaults[k]}`).replace(/^(\w+: Option<\w+>),?$/gm, '$1 = Option.None')) // counted: a field without a default
  if (id === 'b3h' || id === 'b3s') said = said.replaceAll('let shown = 0', 'let shown: u64 = 0') // counted: a number without a type
  if (id === 'd1h') said = said.replaceAll('.Col,', '.Column,').replaceAll('.Col }', '.Column }') // counted
  const blocks = k => [...said.matchAll(new RegExp('```' + k + '\\n([^]*?)```', 'g'))].map(m => m[1].trimEnd()), text = way === 'a' || way === 'c'
  const uis = blocks('ui').map(t => ({ name: /^screen (\S+)/m.exec(t)?.[1] ?? 'none', t })), blood = blocks('blood').join('\n'), lines = t => t.split('\n').filter(l => l.trim() && !l.trim().startsWith('//')).length
  const actions = [...blood.matchAll(/\.did\("(\w+)"/g)].map(m => m[1]).join(' '), str = t => JSON.stringify(t).replaceAll('$', '\\$')
  writeFileSync(join(out, `${id}.blood`), `namespace test_trial_1.${id}
${structs(task)}
struct Game {
    run: Run = ${samples[task]}
    log: Vec<str> = [], down: Vec<str> = []
    ui: ui.Ui = ui.Ui.new()
${text ? '    s: ui.Screens = ui.Screens {}' : ''}
${blocks('fields').join('\n').split('\n').map(l => '    ' + l.replace(/,\s*$/, '')).join('\n')}
}
fn Game.pressed(g: Game, k: str) -> bool { g.down.contains(k) }
${methods[task]}
// ---- the answer
${blood}
// ---- its end
${way === 'd' ? `fn Game.screens(mut g: Game) {
    for k in g.down.clone() { if key(k) is .Some(m) { on(mut g, m) } }
    let u = std.mem.replace(mut g.ui, ui.Ui.new_light())
    let said = u.view() { mut v => draw(g, mut v) }
    let _ = std.mem.replace(mut g.ui, move u)
    for m in said { on(mut g, m) }
}` : ''}
pub struct Seat { g: Game }
pub fn Seat.new() -> Seat {
    let g = Game {}
${uis.map(u => `    g.s.put("${u.name}", ${str(u.t)})`).join('\n')}
    Seat { g }
}
pub fn Seat.faults() -> Vec<str> {
    let all: Vec<str> = []
${uis.map(u => `    for x in ui.form_faults("${u.name}", ${str(u.t)}, ui.Names.parse(${str(`${shape[task]}\nscreen ${u.name} Run\nactions ${actions}`)})) { all.push("${u.name}.ui $x") }`).join('\n')}
    all
}
pub fn Seat.ui(mut s: Seat) -> mut ui.Ui { s.g.ui }
pub fn Seat.frame(mut s: Seat, i: app.Input, w: u32, h: u32, keys: Vec<str>) needs { rhi.Host } {
    s.g.down = [k.clone() for k in keys]
    s.g.ui.wear("")
    s.g.ui.begin(i, ui.Pad.new(), w * 2, h * 2, 0.033)
    s.g.screens()
    s.g.ui.finish()
}
pub fn Seat.log(s: Seat) -> str { std.text.join([l.clone() for l in s.g.log], ", ") }
pub fn Seat.check(mut s: Seat) -> Vec<ui.Problem> { s.g.ui.check() }
pub fn Seat.dump(s: Seat) -> str { s.g.ui.dump() }
pub fn Seat.picture(mut s: Seat, mut p: ui.Painter) -> Vec<u8> needs { rhi.Host } { p.picture(mut s.g.ui.canvas) }
`.replace(/pub fn Seat\.ui\(.*\n/, ''))
  calls.push({ id, task, lines: uis.reduce((n, u) => n + lines(u.t), 0) + lines(blood) + lines(blocks('fields').join('\n')), code: lines(blood) + lines(blocks('fields').join('\n')) })
}
writeFileSync(join(out, 'main.blood'), `namespace test_trial_1
fn key(code: u32) -> app.Input {
    let i = app.Input.new()
    i.events.push(app.Event { kind: app.EV_KEY_DOWN, code })
    i
}
fn click(x: f32, y: f32, down: bool) -> app.Input {
    let i = app.Input.new()
    i.apply(app.Event { kind: app.EV_MOUSE_MOVE, x: x * 2.0, y: y * 2.0 })
    i.apply(app.Event { kind: if down { app.EV_BUTTON_DOWN } else { app.EV_BUTTON_UP }, code: 1, x: x * 2.0, y: y * 2.0 })
    i
}
/// The middle of the first thing of that kind and those words in the tree.
fn place_of(dump: str, what: str) -> Option<(f32, f32)> {
    for l in dump.lines() { if l.trim().starts_with(what) && !l.ends_with(" off") {
        let w = l.trim().split(" ")
        for k in 1..w.len() { if w[k].contains("x") && w[k - 1].contains(",") {
            let (a, b) = (w[k - 1].split(","), w[k].split("x"))
            return .Some((num(a[0]) + num(b[0]) * 0.5, num(a[1]) + num(b[1]) * 0.5))
        } }
    } }
    .None
}
fn num(t: str) -> f32 { (std.num.parse_f64(t) ?? 0.0).to_f32() }
fn save(file: str, w: u32, h: u32, move px: Vec<u8>) needs { std.sys.Fs } {
    let png = image.png_encode(image.Image { w: w * 2, h: h * 2, pixels: px }) catch { _ => return }
    let _ = try std.sys.Fs.write(file, png)
}
pub fn main() -> u8 {
    provide { rhi.Host, plat.Plat, std.sys.Host } {
        let h = app.App.open("ui", 64, 64)
        if h.quit { return 69 }
        let p = ui.Painter.new()
${calls.map(c => `        play_${c.id}(mut p)`).join('\n')}
        0
    }
}
${calls.map(c => `fn play_${c.id}(mut p: ui.Painter) needs { rhi.Host, std.sys.Fs, std.sys.Stdio } {
    for x in ${c.id}.Seat.faults() { std.sys.Stdio.eprintln("${c.id} fault: $x") }
    for (w, h, name) in [(1280u32, 720u32, "wide"), (430u32, 932u32, "phone")] {
        let s = ${c.id}.Seat.new()
        let none = app.Input.new()
        for k in 0..12u64 { s.frame(if k == 2 { key(app.KEY_A + ${c.task === '1' ? 9 : 5}) } else { none.clone() }, w, h, if k == 2 { ["${c.task === '1' ? 'j' : 'f'}"] } else { [] }) }
        for what in [${c.task === '1' ? '"option \\"The lost", "button \\"Track", "button \\"Give"' : c.task === '2' ? '"number' + '"' : '"button \\"Make"'}${c.task === '3' ? ', "tab \\"Tools"' : ''}] {
            let .Some(q) = place_of(s.dump(), what) else {
                std.sys.Stdio.eprintln("${c.id} $name: no $what")
                continue
            }
            s.frame(click(q.0, q.1, true), w, h, [])
            s.frame(click(q.0, q.1, false), w, h, [])
            for k in 0..6u64 { s.frame(none.clone(), w, h, []) }
        }
        for k in 0..20u64 { s.frame(none.clone(), w, h, []) }
        let bad: Vec<str> = []
        for x in s.check() { bad.push("\${x.kind}: \${x.text}") }
        std.sys.Stdio.eprintln("${c.id} $name: did \${s.log()}; \${bad.len()} finding(s) \${std.text.join(bad, "; ")}")
        save("build/trial/${c.id}-$name.png", w, h, s.picture(mut p))
    }
}`).join('\n')}
`)
console.log(calls.map(c => `${c.id} ${c.lines} lines, ${c.code} of them code`).join('\n'))
