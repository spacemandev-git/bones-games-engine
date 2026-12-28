// Woodcut: every plane has its cuts, level on walls and across on the ground; light opens them until only paper is left.
//@light
//@with strokes.wgsl
/// Level cuts on skin. How far apart they are comes from the distance alone, not from the tilt of a plane: else each plane of a turning head would change its cuts by itself. A shut lid, drawn out of its folds, has none.
fn look_skin_cuts(y: f32, own: f32, up: f32, foot: f32, wide: f32) -> f32 {
  let px = bones.screen.y / 1080.0; let lod = log2(max(foot * LOOK_CUTS * px, 1e-6)) + 20.0; let s = exp2(floor(lod) - 20.0); let f = fract(lod); let k = round(y / s); if (own * sqrt(max(1.0 - up * up, 0.0)) > foot * 1.7) { return 1.0; }
  let w = wide * px * select(1.0 + 0.25 * f, 1.0 - f, abs(k % 2.0) > 0.5); return clamp((w * 0.5 * foot - abs(y - k * s)) / max(own, foot * 0.5) + 0.5, 0.0, 1.0) * clamp(w * 2.0, 0.0, 1.0);
}
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let own = look_mark_grey(look_mark_own(q)); let p = look_mark_face(q); var l = look_mark_light(q) * (0.42 + 0.86 * own); let n = transpose(q.turn) * q.n; let at = q.at * q.unit; var x = p.y; var side = p.x; if (abs(n.y) < 0.75) { x = at.y + 0.02 * sin(atan2(n.x, n.z) * 3.0); side = at.x + at.z; } else { x = p.y * 0.94 + p.x * 0.34 + 0.05 * sin(p.x * 2.0); }
  if (look_mark_body(q)) { l = saturate(l * 1.5 + 0.22); } let skin = q.what == BONES_SKIN && look_mark_planes(q); let lips = look_mark_lips(q);
  // A face of planes is cut in two tones, light and shade: a tone for every plane would change the width of the cuts at each edge, which flickers when a head turns.
  // Far away there is room for little shade, and an eye is one dark mark.
  let far = look_mark_planes(q) && q.foot * bones.screen.y / 1080.0 > 0.0035;
  // Lips: cuts close together on the upper one, hardly more than skin on the lower. Both black are a hole in the face.
  if (skin) { l = look_mark_skin(q, own, select(0.62, 1.0, far)) * mix(select(0.68, 0.84, far), 1.0, smoothstep(0.42, 0.58, look_mark_light(q))) * (1.0 - (0.2 + 0.4 * smoothstep(0.2, 0.5, own)) * smoothstep(0.6, 0.75, -q.n.y)); if (lips > 0.0) { l = mix(l, select(l * 0.9, 0.30, lips > 0.75), saturate(lips * 2.0)); } } if (q.what == BONES_EYE) { return vec3f(step(select(0.4, 2.0, far), own)); }
  if (q.what == BONES_HAIR) { l = l * 1.2; } if (look_mark_small(q)) { l = l * 1.15; }
  let wide = LOOK_CUTS * 1.05 * smoothstep(0.14, 0.86, l); let tilt = length(vec2f(dpdx(at.y), dpdy(at.y))); var cut = look_mark_strokes(x, side, q.foot, LOOK_CUTS, wide, 0.5); if (skin) { bones_line = 0.9; cut = look_skin_cuts(at.y, tilt, q.n.y, q.foot, wide); }
  return vec3f(select(cut, 1.0, l > 0.92)) + ink_grey(q.glow) * 2.0;
}
@diagnostic(off, derivative_uniformity) fn look_sky(c: vec3f, d: vec3f) -> vec3f {
  let blue = saturate((c.b - c.r) / max(max(c.r, max(c.g, c.b)), 1e-4)); let day = ink_day(); let swirl = ink_noise(vec2f(atan2(d.x, -d.z) * 3.0, d.y * 7.0)); let l = mix(0.10 + smoothstep(0.1, 0.5, ink_grey(c)), mix(1.0, 0.42 + 0.35 * (1.0 - smoothstep(0.0, 0.5, d.y)), smoothstep(0.22, 0.45, blue)), smoothstep(0.3, 0.6, day));
  let cut = look_mark_strokes((d.y + 0.05 * swirl) * 40.0, atan2(d.x, -d.z) * 40.0, 80.0 / (bones.proj[1][1] * bones.screen.y), LOOK_CUTS * 1.2, LOOK_CUTS * 1.3 * l, 0.5); return vec3f(select(cut, 1.0, l > 0.9));
}
@diagnostic(off, derivative_uniformity) fn look_water(q: InkWater) -> vec3f { let w = look_mark_wave(q); let cut = look_mark_strokes(q.w.z + 0.35 * sin(q.w.x * 0.9 + 0.8 * sin(q.w.z * 1.3) + q.time * 0.5), q.w.x, q.foot, LOOK_CUTS, LOOK_CUTS * (0.18 + 0.75 * smoothstep(0.35, 0.8, w)), 0.6); return vec3f(max(cut, step(0.12, q.foam))); }
fn look_other(c: vec3f) -> vec3f { return vec3f(smoothstep(0.15, 0.5, ink_grey(c))); }
// Fire is the paper itself, and cuts that rise with it make its rim; smoke is black with a few cuts.
@diagnostic(off, derivative_uniformity) fn look_effect(q: InkEffect) -> vec4f {
  let c = ink_effect(q); let g = ink_srgb(vec3f(ink_grey(c.rgb))).r; let x = dot(q.w, vec3f(bones.view[0][0], bones.view[1][0], bones.view[2][0])) + 0.06 * sin(q.w.y * 5.0 + q.seed * 6.0) + q.uv.x * q.foot * 6.0;
  // Fire is paper with a black rim, and smoke is cut in lines, never solid: a black column would hide that it burns.
  let hot = ink_most(q.glow) * q.a > 0.3; let smoke = q.cover >= 0.2 && !hot;
  return vec4f(vec3f(select(look_mark_strokes(x, q.w.y, q.foot, LOOK_CUTS, LOOK_CUTS * select(saturate(g * 1.5 - 0.25), 0.34 + 0.4 * g, smoke), 0.6), 1.0, g > select(0.68, 0.58, hot))), c.a * (1.0 - q.halo * step(c.a, 0.5) * ink_day()));
}
fn look_air(c: vec3f, w: vec3f, haze: vec4f) -> vec3f { return mix(c, vec3f(1), 0.45 * smoothstep(60.0, 600.0, distance(w, bones.eye.xyz)) * ink_day()); }
//@page
//@with folds.wgsl
fn look_page(q: Page) -> vec3f {
  let s = q.px / (look.size.y / 1080.0); let g = ink_noise(s * 0.33) * 0.5 + ink_noise(s * 0.95) * 0.5; let worn = ink_noise(s * vec2f(0.035, 0.27)) * 0.6 + ink_noise(s * vec2f(0.27, 0.6)) * 0.4; let v0 = ink_grey(q.c); let e = 5.0 * look.size.y / 1080.0 / look.size.xy; let round_ = (ink_grey(page_c(q.uv + vec2f(e.x, e.y))) + ink_grey(page_c(q.uv - vec2f(e.x, e.y))) + ink_grey(page_c(q.uv + vec2f(e.x, -e.y))) + ink_grey(page_c(q.uv + vec2f(-e.x, e.y))) + v0) * 0.2;
  // In the black a line is a cut: the knife takes ink away.
  var fold = q.inner; if (fold > 0.0 && look_fold_skin(q)) { fold = look_turn(q, 0.30, 0.45); } let line = max(q.line, fold); let v = select(v0 * (1.0 - line), max(v0, line), round_ < 0.22 && q.far < 60.0); let k = smoothstep(0.35, 0.65, v + (g - 0.5) * 0.35 * LOOK_SHEET);
  return mix(LOOK_INK * (1.0 + 2.5 * LOOK_SHEET * smoothstep(0.55, 0.95, worn)), LOOK_PAPER * (0.94 + 0.10 * g), k);
}
