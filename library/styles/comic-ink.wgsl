// Bold comic inks: every shadow is black, light eats into it with wedges of the brush, and a cold second light keeps the edge of what is black.
//@light
//@with strokes.wgsl
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let p = look_mark_face(q); let small = look_mark_small(q); let c = look_mark_own(q); let lamps = min(ink_grey(q.lamps), 1.0); var sun = max(look_mark_sun(q) * mix(0.3, 1.0, q.day), lamps * 0.9); if (q.what == BONES_EYE) { sun = 1.0; }
  if (look_mark_body(q)) { sun = saturate(sun * 1.25 + 0.06); }
  // On skin the black is a few wedges and never a patch: an eye in it would be gone. On a face of planes even wedges are a net over neck and eye: there the darker tone is enough.
  let skin = q.what == BONES_SKIN || q.what == BONES_FACE; if (skin) { sun = 0.24 + 0.76 * sun; bones_line = 0.9; }
  let grit = ink_noise(p * 6.0) * 0.10; let wide = 1.0 - smoothstep(0.08, 0.42, sun); let wedge = look_mark_strokes(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6, q.foot, LOOK_WEDGE, LOOK_WEDGE * wide, 0.5) * select(1.0, 0.0, skin && look_mark_planes(q));
  let half = ink_srgb(LOOK_COOL); var o = select(c, c * half, sun < 0.45 + grit); var black = max(wedge, 1.0 - smoothstep(0.05, 0.08, sun + grit * 0.3));
  // Lawns and floors are too wide to be black: they keep a deep tone of their own.
  if (small || q.what == BONES_GROUND || (q.n.y > 0.85 && !q.living)) { black *= 0.72; } let ink = ink_srgb(LOOK_INK); let edge = smoothstep(0.52, 0.60, (1.0 - saturate(dot(q.n, q.v))) * 1.25 * (0.6 + 0.4 * dot(q.n, normalize(vec3f(-bones.sun_dir.x, 0.35, -bones.sun_dir.z)))));
  o = mix(o, ink, black); if (!small && q.what != BONES_GROUND && (q.living || q.n.y < 0.85) && sun < 0.12) { o = mix(o, mix(c, ink_srgb(LOOK_COLD), 0.7), edge * 0.8); if (q.living) { o = mix(o, c, 0.16); } } return ink_linear(o) + q.glow;
}
fn look_sky(c: vec3f, d: vec3f) -> vec3f {
  let day = ink_day(); let sky = look_mark_sky(c, d, vec3f(0.98, 0.80, 0.42), vec3f(0.86, 0.42, 0.20), vec3f(1.0, 0.95, 0.80), ink_srgb(LOOK_INK)); return mix(c * 0.6, ink_linear(sky), smoothstep(0.35, 0.6, day));
}
fn look_water(q: InkWater) -> vec3f {
  let w = look_mark_wave(q); let far = smoothstep(0.1, 0.5, q.foot / max(q.v.y, 0.03)); let on = mix(step(0.60, w), 0.25, far); let c = mix(ink_srgb(LOOK_INK), vec3f(0.30, 0.52, 0.62), on * (0.3 + 0.7 * q.shadow)); return ink_linear(mix(c, vec3f(0.97, 0.95, 0.88), step(0.12, q.foam))) * mix(0.35, 1.0, q.day);
}
//@page
//@with folds.wgsl
fn look_page(q: Page) -> vec3f {
  // In the black a line is drawn with the light that is left.
  let dark = 1.0 - smoothstep(0.012, 0.05, ink_grey(q.c)); return mix(q.c, mix(LOOK_INK, LOOK_COLD * 0.8, dark * step(q.far, 60.0)), max(q.line, look_fold(q)));
}
