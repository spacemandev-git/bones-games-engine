// The clear line: even contours, flat colours with white in them, one flat tone of shade, no light on anything.
//@light
//@with strokes.wgsl
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let c0 = look_mark_own(q); let g = look_mark_grey(c0); let c = mix(vec3f(g), c0, 1.2) * (1.0 - LOOK_LIFT) + LOOK_LIFT; var l = max(look_mark_sun(q) * mix(0.4, 1.0, q.day), ink_grey(q.lamps)); if (look_mark_body(q)) { l = l * 1.2 + 0.1; if (q.what != BONES_EYE) { bones_line = 0.9; } } var lit = ink_cut(l, 0.24, 0.0); if (q.what == BONES_EYE) { lit = 1.0; }
  return ink_linear(c * mix(ink_srgb(LOOK_COOL), ink_srgb(LOOK_WARM), lit) * mix(vec3f(0.55, 0.60, 0.80), vec3f(1), max(q.day, lit))) + q.glow;
}
fn look_sky(c: vec3f, d: vec3f) -> vec3f { let day = ink_day(); return mix(c, ink_linear(look_mark_sky(c, d, vec3f(0.96, 0.93, 0.80), vec3f(0.55, 0.80, 0.90), vec3f(1.0, 0.99, 0.95), vec3f(0.87, 0.91, 0.93))), smoothstep(0.3, 0.6, day)); }
@diagnostic(off, derivative_uniformity) fn look_water(q: InkWater) -> vec3f {
  let w = look_mark_strokes(q.w.z + 0.25 * sin(q.w.x * 0.8 + q.time * 0.6), q.w.x, q.foot, 26.0, 1.8, 0.6) * smoothstep(0.55, 0.62, ink_noise(q.w.xz * vec2f(0.22, 0.8) - q.time * vec2f(0.1, 0.0))); let k = exp(-q.deep * 1.6);
  let c = mix(mix(vec3f(0.42, 0.70, 0.76), vec3f(0.62, 0.84, 0.84), k), vec3f(0.14, 0.28, 0.36), w); return ink_linear(mix(c, vec3f(1), step(0.12, q.foam)) * mix(0.86, 1.0, q.shadow)) * mix(0.4, 1.0, q.day);
}
fn look_air(c: vec3f, w: vec3f, haze: vec4f) -> vec3f { let far = distance(w, bones.eye.xyz); return mix(c, LOOK_DISTANCE * mix(0.12, 1.0, ink_day()), 0.55 * smoothstep(30.0, 500.0, far) + saturate(haze.a * LOOK_AIR) * 0.3); }
//@page
//@with folds.wgsl
fn look_page(q: Page) -> vec3f { return mix(q.c, LOOK_INK, max(q.line, look_fold(q))); }
