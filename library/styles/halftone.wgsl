// Cheap print: flat loud colours, shade as dots that lie on the things, and a red plate that slipped a little.
//@light
//@with strokes.wgsl
fn look_loud(c: vec3f) -> vec3f { let g = dot(c, vec3f(0.33)); return saturate(vec3f(g) + (c - g) * LOOK_LOUD + 0.08); }
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let c = look_loud(look_mark_own(q)); let deep = ink_srgb(LOOK_SHADOW); var l = max(look_mark_sun(q) * mix(0.35, 1.0, q.day), min(ink_grey(q.lamps), 1.0)); if (look_mark_body(q)) { l = saturate(l * 1.3 + 0.12); } if (q.what == BONES_EYE) { l = 1.0; }
  var k = (1.0 - smoothstep(0.10, 0.72, l)) * LOOK_HATCH; var base = c; if (look_mark_small(q)) { base = mix(c, mix(c * 0.6, deep, 0.35), step(l, 0.25) * 0.7); k = 0.0; } else if (l < 0.08) { base = mix(c * 0.72, deep, 0.30); k = 0.42; }
  // Dots as large as an eye would break a face: skin gets small ones, in a darker skin and not in ink.
  let skin = q.what == BONES_SKIN || q.what == BONES_FACE; if (skin) { base = c * mix(vec3f(1), vec3f(0.84, 0.70, 0.74), 1.0 - smoothstep(0.10, 0.50, l)); k = min(k, 0.40); bones_line = 0.9; }
  return ink_linear(mix(base, select(mix(c * 0.5, deep, 0.55), c * vec3f(0.62, 0.46, 0.54), skin), look_mark_dots(look_mark_face(q), q.foot, select(LOOK_DOTS, LOOK_DOTS * 0.45, skin), k))) + q.glow;
}
@diagnostic(off, derivative_uniformity) fn look_sky(c: vec3f, d: vec3f) -> vec3f {
  let sky = look_mark_sky(c, d, vec3f(0.99, 0.93, 0.66), vec3f(0.20, 0.68, 0.90), vec3f(1.0, 0.98, 0.93), vec3f(0.72, 0.84, 0.95)); let p = vec2f(atan2(d.x, -d.z), d.y) * 40.0; let dots = look_mark_dots(p, 40.0 * 2.0 / (bones.proj[1][1] * bones.screen.y), LOOK_DOTS, (1.0 - smoothstep(0.05, 0.75, d.y)) * 0.45);
  let blue = saturate((c.b - c.r) / max(max(c.r, max(c.g, c.b)), 1e-4)); let day = ink_day(); return mix(c * 0.7, ink_linear(mix(sky, vec3f(1.0, 0.86, 0.36), dots * step(0.34, blue) * 0.7)), smoothstep(0.3, 0.6, day));
}
@diagnostic(off, derivative_uniformity) fn look_water(q: InkWater) -> vec3f {
  let w = look_mark_wave(q); let k = look_mark_dots(q.w.xz, q.foot, LOOK_DOTS, smoothstep(0.35, 0.75, w) * 0.6); let c = mix(vec3f(0.10, 0.52, 0.80), vec3f(1.0, 0.98, 0.93), max(k, step(0.12, q.foam))); return ink_linear(mix(c, ink_srgb(LOOK_SHADOW), 0.35 * (1.0 - q.shadow))) * mix(0.35, 1.0, q.day);
}
//@page
//@with folds.wgsl
fn look_page(q: Page) -> vec3f {
  let px = look.size.y / 1080.0; var c = q.c; c.r = page_c(q.uv + vec2f(LOOK_SLIP, LOOK_SLIP * 0.4) * px / look.size.xy).r; c = mix(c, LOOK_INK, max(q.line, look_fold(q))); let s = q.px / px; let g = ink_noise(s * 0.7) * 0.5 + ink_noise(s * 0.21) * 0.5;
  return mix(c, max(c, LOOK_INK * 1.5) * LOOK_PAPER * (0.90 + 0.16 * g), LOOK_SHEET);
}
