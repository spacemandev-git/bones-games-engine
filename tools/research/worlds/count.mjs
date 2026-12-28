// node tools/research/worlds/count.mjs MAKER... [--rows DIR]: counts, for every seed drawn beforehand, what the brief asks: faults of sense (on the finished triangles, by
//   `nav` and by the body), sights and stretches without change (from the views of the real walk), choices, how far seeds lie apart and how soon they repeat.
//   Writes DIR/MAKER.csv (one row a seed) and DIR/MAKER.json (the sums), and prints the sums. Reads build/worlds/MAKER, made by run.sh and draw-all.sh.
import fs from 'node:fs';
import { load, grid, column, above, bounds } from './lib.mjs';
import { topBox } from './draw.mjs';
const seeds = JSON.parse(fs.readFileSync(new URL('./seeds-2.json', import.meta.url)));
const args = process.argv.slice(2), ri = args.indexOf('--rows'), rowsDir = ri >= 0 ? args[ri + 1] : 'notes/next/worlds/rows';
const makers = args.filter((a, i) => !a.startsWith('--') && (ri < 0 || i !== ri + 1));
fs.mkdirSync(rowsDir, { recursive: true });
const STEEP = 48.7;   // degrees: what a body of `phys` climbs as it comes (max_slope 0.85)

function distToLine(p, pts) {
  let best = 1e9;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / l));
    best = Math.min(best, Math.hypot(p[0] - a[0] - dx * t, p[2] - a[2] - dz * t));
  }
  return best;
}
function inRing(p, ring) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[2] > p[2]) !== (b[2] > p[2]) && p[0] < (b[0] - a[0]) * (p[2] - a[2]) / (b[2] - a[2]) + a[0]) c = !c; } return c; }
// A coarse picture of what is built and where, 32 x 32, for telling two worlds of one maker apart: the map from above, what is not ground or water.
function layout(w) {
  const box = topBox(w), roofed = w.maker.startsWith('dungeon');
  const cv = above(w, box, 64, 64, roofed ? { cut: (w.stops?.[0]?.[1] ?? box.lo) + 2.4 } : {});
  const g = new Uint8Array(32 * 32);
  const land = w.maker === 'land', pieces = w.maker === 'harbour' || w.maker === 'station', base = bounds(w).lo[1];
  let lo = 1e9, hi = -1e9; if (land) for (let i = 0; i < 4096; i++) if (cv.k[i] !== 255) { lo = Math.min(lo, cv.z[i]); hi = Math.max(hi, cv.z[i]); }
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
    let n = 0;
    for (const q of [j * 2 * 64 + i * 2, j * 2 * 64 + i * 2 + 1, (j * 2 + 1) * 64 + i * 2, (j * 2 + 1) * 64 + i * 2 + 1]) {
      // Land has nothing built: there it is water against high and low ground. A dungeon is where one walks against rock.
      if (land) n += cv.k[q] === 1 ? 0 : cv.z[q] > (lo + hi) / 2 ? 2 : 1; else if (roofed) n += cv.k[q] !== 255 && cv.z[q] < (w.stops[0][1] + 0.5) ? 1 : 0; else if (pieces) n += cv.k[q] !== 255 && cv.z[q] > base + 4.5 ? 1 : 0; else n += cv.k[q] >= 2 && cv.k[q] !== 4 && cv.k[q] !== 5 && cv.z[q] > -1e8 ? 1 : 0;
    }
    g[j * 32 + i] = land ? Math.round(n / 4) : n >= 2 ? 1 : 0;
  }
  return g;
}
function unlike(a, b) { let same = 0, any = 0; for (let i = 0; i < a.length; i++) { if (a[i] || b[i]) any++; if (a[i] && a[i] === b[i]) same++; } return any ? 1 - same / any : 0; }
const pct = (a, b) => b ? `${a} of ${b}` : '-';
const mid = (v) => { const s = v.filter(x => x !== null && !Number.isNaN(x)).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };

for (const maker of makers) {
  const dir = `${process.env.WORLDS_DIR ?? "build/worlds"}/${maker}`, rows = [], lay = [];
  for (const seed of seeds[maker]) {
    if (!fs.existsSync(`${dir}/${seed}.json`)) { rows.push({ seed, made: 0, why: 'not run' }); continue; }
    const w = load(dir, seed);
    const r = { seed, made: w.ok ? 1 : 0, why: w.why, way: w.way ? 1 : 0, body: w.there ? 1 : 0, metres: w.metres, seconds: w.seconds, triangles: w.triangles, ms: w.ms, notes: (w.notes ?? []).length, report: w.report };
    if (!w.ok) { rows.push(r); continue; }
    const T = w.things ?? [], L = w.lines ?? [];
    const by = (k) => T.filter(t => t.kind === k);
    const lost = (k) => by(k).filter(t => t.reach === 0).length;
    // Chimneys and the like are named places nobody is meant to stand on.
    for (const t of T) if (t.kind === 'place' && /^(chimney|settlement|square|field)/.test(t.name)) t.kind = 'spot';
    for (const k of ['room', 'door', 'inner door', 'chest', 'key', 'foe', 'way', 'place', 'landmark', 'hall']) if (by(k).length) { r[`n_${k.replace(' ', '_')}`] = by(k).length; r[`lost_${k.replace(' ', '_')}`] = lost(k); }
    // Stairs too steep for a body as it comes.
    const stairs = by('stair'); if (stairs.length) { r.n_stair = stairs.length; r.steep_stair = stairs.filter(s => parseFloat(s.name) > STEEP).length; }
    if (maker.startsWith('dungeon')) {
      const areas = T.filter(t => ['room', 'hall', 'gate', 'stairs', 'mouth'].includes(t.kind)).map(t => { const [role, links, depth] = t.name.split('|'); return { kind: t.kind, role, links: +links, depth: +depth }; });
      const rooms = areas.filter(a => a.kind === 'room');
      r.rooms = rooms.length; r.no_use = rooms.filter(a => !a.role).length;
      r.loops = Math.max(0, areas.reduce((s, a) => s + a.links, 0) / 2 - areas.length + 1);
      r.dead_ends = rooms.filter(a => a.links === 1).length;
      r.roles = new Set(rooms.map(a => a.role)).size;
      // The same piece of furniture within 12 m of the walker, at the worst place of the walk.
      const F = by('furniture'); let worst = 0, what = '';
      for (let k = 0; k < (w.track ?? []).length; k += 6) { const p = w.track[k], c = {}; for (const f of F) if (Math.hypot(f.pos[0] - p[0], f.pos[2] - p[2]) < 12 && Math.abs(f.pos[1] - p[1]) < 3) c[f.name] = (c[f.name] ?? 0) + 1; for (const [n, v] of Object.entries(c)) if (v > worst) { worst = v; what = n; } }
      r.same_in_sight = worst; r.same_what = what; r.furniture_kinds = new Set(F.map(f => f.name)).size;
    }
    const rivers = L.filter(l => l.kind.startsWith('river')), lakes = L.filter(l => l.kind === 'lake'), roads = L.filter(l => /street|lane|road/.test(l.kind));
    // A river that runs uphill: its line rises by more than 0.3 m somewhere on the way down.
    if (rivers.length) { r.rivers = rivers.length; r.river_uphill = rivers.filter(l => { let low = l.points[0][1]; for (const p of l.points) { if (p[1] > low + 0.3) return true; low = Math.min(low, p[1]); } return false; }).length; }
    if (roads.length) {
      let steep = 0, wet = 0, n = 0;
      for (const l of roads) for (let k = 1; k < l.points.length; k++) { const a = l.points[k - 1], b = l.points[k], d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (d < 0.5) continue; n++; if (Math.abs(b[1] - a[1]) / d > 0.36) steep++; if (w.sea > -1e8 && b[1] < w.sea - 0.1) wet++; }
      r.road_pieces = n; r.road_steep = steep; r.road_under_sea = wet;
    }
    const houses = by('house');
    if (houses.length && rivers.length) r.house_in_river = houses.filter(h => rivers.some(l => distToLine(h.pos, l.points) < l.width / 2 + Math.min(h.size[0], h.size[2]) / 2 - 0.5)).length;
    if (houses.length) r.houses = houses.length;
    const trees = T.filter(t => t.kind === 'tree' || t.kind === 'plant');
    if (trees.length) {
      r.trees = trees.length;
      r.tree_on_road = trees.filter(t => t.kind === 'tree' && roads.some(l => distToLine(t.pos, l.points) < l.width / 2)).length;
      r.tree_in_water = trees.filter(t => (w.sea > -1e8 && t.pos[1] < w.sea - 0.3) || rivers.some(l => distToLine(t.pos, l.points) < l.width / 2 - 0.5) || lakes.some(l => inRing(t.pos, l.points) && t.pos[1] < l.points[0][1] - 0.3)).length;
      r.tree_in_house = trees.filter(t => houses.some(h => Math.hypot(t.pos[0] - h.pos[0], t.pos[2] - h.pos[2]) < Math.min(h.size[0], h.size[2]) / 2 - 0.3)).length;
      // In the air or in the ground: the foot of the tree against the triangles of the land under it. 200 trees a world, every n-th.
      const g = grid(w, 4), every = Math.max(1, Math.floor(trees.length / 200)); let off = 0, seen = 0;
      for (let k = 0; k < trees.length; k += every) { const t = trees[k]; const col = column(w, g, t.pos[0], t.pos[2]).filter(c => c.cls === 0); if (!col.length) continue; seen++; if (Math.min(...col.map(c => Math.abs(c.y - t.pos[1]))) > 0.6) off++; }
      r.tree_checked = seen; r.tree_off_ground = off;
    }
    if (maker === 'land') {
      const words = w.facts.words; r.words = words;
      r.wished_river_none = /river/.test(words) && !rivers.length ? 1 : 0; r.wished_lake_none = /lake/.test(words) && !lakes.length ? 1 : 0; r.lakes = lakes.length;
      let steep = 0; for (let k = 1; k < w.track.length; k++) { const a = w.track[k - 1], b = w.track[k]; if (Math.abs(b[1] - a[1]) / Math.max(0.1, Math.hypot(b[0] - a[0], b[2] - a[2])) > Math.tan(STEEP * Math.PI / 180)) steep++; }
      r.walk_too_steep_share = +(steep / Math.max(1, w.track.length - 1)).toFixed(3);
      r.relief = +(bounds(w).hi[1] - bounds(w).lo[1]).toFixed(0);
    }
    if (w.facts) for (const k of ['style', 'form', 'tries', 'broken', 'bridges', 'kind', 'picked', 'left_out', 'town_left_out', 'houses', 'ways', 'stairs', 'gardens']) if (w.facts[k] !== undefined && r[k] === undefined) r[k] = w.facts[k];
    r.check_notes = (w.notes ?? []).filter(n => n.startsWith('check:') || n.includes('village:')).length;
    r.left_out_notes = (w.notes ?? []).filter(n => n.startsWith('left out')).length;
    const vf = `${dir}/pics/${seed}-views.json`;
    if (fs.existsSync(vf)) { const v = JSON.parse(fs.readFileSync(vf)); r.sights = v.sights; r.sight_mean = v.sight_mean; r.sight_best = v.sight_best; r.still_s = v.still_longest_s; r.sky_frames = v.sky_frames; r.view_samples = v.samples; }
    lay.push({ seed, g: layout(w) });
    rows.push(r);
  }
  // How far seeds lie apart: for every world the nearest other one, and all pairs. 0 = the same map, 1 = nothing in common.
  const near = lay.map((a, i) => Math.min(...lay.filter((_, j) => j !== i).map(b => unlike(a.g, b.g))));
  let pairs = [], twins = 0; for (let i = 0; i < lay.length; i++) for (let j = i + 1; j < lay.length; j++) { const d = unlike(lay[i].g, lay[j].g); pairs.push(d); if (d < 0.15) twins++; }
  lay.forEach((a, i) => { const r = rows.find(x => x.seed === a.seed); r.nearest_other = +near[i].toFixed(3); });
  // How soon it repeats: the first seed, in the order drawn, that has a twin (under 0.15 apart) among those before it.
  let first = null; for (let i = 1; i < lay.length && first === null; i++) for (let j = 0; j < i; j++) if (unlike(lay[i].g, lay[j].g) < 0.15) { first = i + 1; break; }
  const keys = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const esc = (v) => v === undefined || v === null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""').replace(/\n/g, ' ')}"` : String(v);
  fs.writeFileSync(`${rowsDir}/${maker}.csv`, keys.join(',') + '\n' + rows.map(r => keys.map(k => esc(r[k])).join(',')).join('\n') + '\n');
  const made = rows.filter(r => r.made), sum = (k) => made.reduce((s, r) => s + (+r[k] || 0), 0), cnt = (f) => made.filter(f).length;
  const S = { maker, seeds: rows.length, made: made.length, way: cnt(r => r.way), body: cnt(r => r.body), metres_mid: mid(made.map(r => r.metres)), seconds_mid: mid(made.map(r => r.seconds)), ms_mid: mid(made.map(r => r.ms)),
    sights_mid: mid(made.map(r => r.sights ?? null)), sight_mean: +(made.reduce((s, r) => s + (r.sight_mean ?? 0), 0) / Math.max(1, made.length)).toFixed(3), still_mid: mid(made.map(r => r.still_s ?? null)), still_worst: Math.max(...made.map(r => r.still_s ?? 0)),
    apart_mean: +(pairs.reduce((a, b) => a + b, 0) / Math.max(1, pairs.length)).toFixed(3), nearest_mid: mid(near), twins, pairs: pairs.length, first_repeat: first, faults: {} };
  const fault = (name, worlds, things, of) => { if (of) S.faults[name] = { worlds, of_worlds: made.length, things, of_things: of }; };
  for (const k of ['room', 'door', 'inner_door', 'chest', 'key', 'foe', 'way', 'place']) fault(`${k} that nav does not reach`, cnt(r => r[`lost_${k}`] > 0), sum(`lost_${k}`), sum(`n_${k}`));
  fault('no way for nav along the walk', cnt(r => !r.way), cnt(r => !r.way), made.length);
  fault('the body does not arrive', cnt(r => r.way && !r.body), cnt(r => r.way && !r.body), cnt(r => r.way));
  fault('stair steeper than a body climbs', cnt(r => r.steep_stair > 0), sum('steep_stair'), sum('n_stair'));
  fault('room without a use', cnt(r => r.no_use > 0), sum('no_use'), sum('rooms'));
  fault('river uphill', cnt(r => r.river_uphill > 0), sum('river_uphill'), sum('rivers'));
  fault('piece of road steeper than 20 degrees', cnt(r => r.road_steep > 0), sum('road_steep'), sum('road_pieces'));
  fault('piece of road under the sea', cnt(r => r.road_under_sea > 0), sum('road_under_sea'), sum('road_pieces'));
  fault('house in the river', cnt(r => r.house_in_river > 0), sum('house_in_river'), made.some(r => r.house_in_river !== undefined) ? sum('houses') : 0);
  fault('tree on a road', cnt(r => r.tree_on_road > 0), sum('tree_on_road'), made.some(r => r.road_pieces) ? sum('trees') : 0);
  fault('tree in water', cnt(r => r.tree_in_water > 0), sum('tree_in_water'), sum('trees'));
  fault('tree inside a house', cnt(r => r.tree_in_house > 0), sum('tree_in_house'), made.some(r => r.houses) ? sum('trees') : 0);
  fault('tree off the ground by 0.6 m', cnt(r => r.tree_off_ground > 0), sum('tree_off_ground'), sum('tree_checked'));
  fault('sky seen from inside', cnt(r => r.sky_frames > 0), sum('sky_frames'), maker.startsWith('dungeon') ? sum('view_samples') : 0);
  fault('wished a river, got none', sum('wished_river_none'), sum('wished_river_none'), made.filter(r => /river/.test(r.words ?? '')).length);
  fault('wished a lake, got none', sum('wished_lake_none'), sum('wished_lake_none'), made.filter(r => /lake/.test(r.words ?? '')).length);
  fault("the maker's own check names something", cnt(r => r.check_notes > 0), sum('check_notes'), made.some(r => r.check_notes !== undefined) ? made.length : 0);
  fault('the maker left something out', cnt(r => r.left_out_notes > 0), sum('left_out_notes'), made.length);
  if (maker.startsWith('dungeon')) Object.assign(S, { loops_mid: mid(made.map(r => r.loops)), dead_ends_mid: mid(made.map(r => r.dead_ends)), same_in_sight_mid: mid(made.map(r => r.same_in_sight)), same_in_sight_worst: Math.max(...made.map(r => r.same_in_sight)) });
  fs.writeFileSync(`${rowsDir}/${maker}.json`, JSON.stringify(S, null, 1) + '\n');
  console.log(`\n${maker}: ${S.made} of ${S.seeds} made; nav ${S.way}, body ${S.body}; walk ${S.metres_mid} m, ${S.seconds_mid} s; sights ${S.sights_mid}, longest without change ${S.still_mid} s (worst ${S.still_worst}); apart ${S.apart_mean}, nearest ${S.nearest_mid?.toFixed?.(3)}, twins ${twins} of ${pairs.length} pairs, first repeat at ${first}`);
  for (const [k, f] of Object.entries(S.faults)) if (f.things) console.log(`  ${k}: ${pct(f.worlds, f.of_worlds)} worlds, ${pct(f.things, f.of_things)}`);
}
