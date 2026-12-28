//@light
//@with hand.wgsl
/// Panes on a sheet: x = way to the lead, in cells; y = number of the pane.
fn hand_panes(p: vec2f) -> vec2f {
  let c0 = floor(p); var a = vec2f(9.0); var b = vec2f(9.0); var da = 99.0; var db = 99.0; var who = 0.0;
  for (var i = 0; i < 9; i++) { let c = c0 + vec2f(f32(i % 3), f32(i / 3)) - 1.0; let h = ink_hash(c + 7.0); let r = c + 0.14 + 0.72 * fract(vec2f(h * 57.3, h * 191.7)) - p; let d = dot(r, r); if (d < da) { db = da; b = a; da = d; a = r; who = h; } else if (d < db) { db = d; b = r; } }
  return vec2f(dot(0.5 * (a + b), normalize(b - a + vec2f(1e-6))), who);
}
/// The glass of one pane: `c` through it, `one` its number, `p` its place in panes.
fn hand_glass(c: vec3f, one: f32, p: vec3f) -> vec3f { let l = ink_grey(c); let rich = max(mix(vec3f(l), c, 1.45), vec3f(0.003)); let ripple = hand_fbm(p * vec3f(1.6, 3.8, 1.6)); let bubble = smoothstep(0.82, 0.88, ink_noise3(p * 14.0)) * 0.25; let k = LOOK_UNLIKE; return pow(rich, vec3f(mix(1.0, 0.85 + 0.45 * (1.0 - one), k))) * mix(1.0, 0.60 + 0.80 * one, k) * mix(1.0, 0.62 + 0.85 * ripple, LOOK_RIPPLE) + bubble * rich * LOOK_RIPPLE; }
fn look_light(q: Ink) -> vec3f {
  let at = hand_on(q); let sh = hand_sheet(at.p, at.n); let g = hand_grow(LOOK_PANE, 34.0, at.foot); let size = LOOK_PANE * g.x; let w = hand_panes(sh.uv / size); let foot = at.foot / size; let width = LOOK_LEAD * 0.5 * bones.screen.y / 1080.0 * foot; let key = hand_key(q); let small = q.what == BONES_GRASS || q.what == BONES_LEAF || q.what == BONES_EYE || hand_skin(q) > 0.5;
  // Light comes through the glass, so shade is only a quieter pane.
  let lit = hand_sum(mix(hand_cool(q), q.warm, smoothstep(0.1, 0.6, key.x)), q.lamps); let lead = select(max(1.0 - smoothstep(width * 0.75, width * 1.3 + foot * 0.5, w.x), (1.0 - smoothstep(0.7, 1.5, sh.fold / (LOOK_LEAD * 0.5 * bones.screen.y / 1080.0))) * smoothstep(0.12, 0.04, foot) * f32(!hand_person(q))), 0.0, small); let solder = smoothstep(width * 0.6, 0.0, abs(w.x - width * 0.4)) * 0.04; if (small) { bones_line = 0.0; } else if (w.x < width * 3.0 + foot * 3.0) { bones_line *= 0.9; }  // told to the page: there is lead here already
  return q.glow * 1.2 + mix(hand_glass(hand_own(q), select(w.y, 0.55, hand_skin(q) > 0.5), at.p / size) * lit * 1.30, LOOK_INK * 0.5 + solder * lit, lead);
}
fn look_sky(c0: vec3f, d: vec3f) -> vec3f {
  let c = hand_soft(c0);   let w = hand_panes(vec2f(atan2(d.x, -d.z) * 6.0, asin(clamp(d.y, -1.0, 1.0)) * 9.5)); let l = max(ink_grey(c), 0.003); let s0 = pow(l, 0.4545); let day = smoothstep(0.03, 0.25, ink_day()); let s = pow((floor(s0 * 5.0 + w.y * 0.9) + 0.3) / 5.0, 2.2) + 0.004; let warm = smoothstep(0.62, 0.90, s0) * step(0.45, w.y); var g = max(mix(vec3f(l), c, 1.9), vec3f(0.0)) / l * s; g = mix(g, s * vec3f(1.20, 0.86, 0.40), warm * 0.6); g = mix(g, s * vec3f(0.30, 0.60, 1.20), (1.0 - warm) * 0.5);
  let foot = 9.5 * 2.0 / (bones.proj[1][1] * bones.screen.y); let width = LOOK_LEAD * 0.6 * bones.screen.y / 1080.0 * foot; return mix(hand_glass(g, 0.4 + 0.5 * w.y, d * 6.0), LOOK_INK * 0.5, 1.0 - smoothstep(width * 0.75, width * 1.3 + foot * 0.5, w.x));
}
fn look_water(q: InkWater) -> vec3f {
  let size = LOOK_PANE * exp2(floor(log2(max(q.foot * bones.screen.y / 720.0 * 40.0 / LOOK_PANE, 1.0)))); let p = q.w.xz / size * vec2f(0.45, 1.3) + vec2f(ink_noise(q.w.xz / size * 0.6), 0.0); let w = hand_panes(p); let foot = q.foot / size; let width = LOOK_LEAD * 0.45 * bones.screen.y / 1080.0 * foot; let r = reflect(-q.v, normalize(q.n + vec3f((w.y - 0.5) * 0.3, 1.0, 0.0))); let sky = hand_mirror(r, 3.0);
  let lit = hand_lit(q); let flow = hand_fbm(vec3f(q.w.xz / size * vec2f(1.0, 3.0) + q.time * 0.15, q.time * 0.1)); let c = hand_glass(mix(sqrt(max(q.color, vec3f(0.002))) * mix(vec3f(0.35, 0.75, 1.3), vec3f(0.4, 1.0, 0.9), w.y) * lit, sky, 0.10 + 0.25 * w.y), w.y, vec3f(q.w.x, q.time * 0.2, q.w.z) / size) * (0.8 + 0.4 * flow); return mix(mix(c, vec3f(0.9) * lit, step(0.12, q.foam) * 0.7), LOOK_INK * 0.5, 1.0 - smoothstep(width * 0.75, width * 1.3 + foot, w.x));
}
//@page
fn hand_hue(c: vec3f) -> vec3f { return c / (ink_grey(c) + 0.02); }
fn look_page(q: Page) -> vec3f {
  let k = look.size.y / 720.0; var edge = max(q.line, q.inner * 0.9);
  // What is thinner than its lead, a petal or a stalk, keeps its colour.
  let m = page_near(q.uv) * 0.96; let t = LOOK_LEAD * 0.9 * look.size.y / 1080.0 * look.size.zw; if (max(page_near(q.uv + vec2f(t.x, 0.0)), page_near(q.uv - vec2f(t.x, 0.0))) < m || max(page_near(q.uv + vec2f(0.0, t.y)), page_near(q.uv - vec2f(0.0, t.y))) < m) { return q.c * 1.1; }
  // Between two colours of one thing lies lead too, thinner.
  if (q.far < 16.0 && page_lined(q.uv) > 0.95) { let r = LOOK_LEAD * 0.28 * k * look.size.zw; let x = hand_hue(page_c(q.uv + vec2f(r.x, 0.0))) - hand_hue(page_c(q.uv - vec2f(r.x, 0.0))); let y = hand_hue(page_c(q.uv + vec2f(0.0, r.y))) - hand_hue(page_c(q.uv - vec2f(0.0, r.y))); edge = max(edge, smoothstep(1.0, 1.6, sqrt(dot(x, x) + dot(y, y))) * smoothstep(0.004, 0.02, ink_grey(q.c)) * (1.0 - smoothstep(9.0, 16.0, q.far))); }
  let e = q.uv * 2.0 - 1.0; return mix(q.c, LOOK_INK * 0.5, edge) * (1.05 - 0.22 * dot(e, e));
}
