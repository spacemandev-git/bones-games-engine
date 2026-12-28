// Woodcut: every plane has its cuts, level on walls and across on the ground; light opens them until only paper is left.
//@light
//@with strokes.wgsl
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let own = look_mark_grey(look_mark_own(q)); let p = look_mark_face(q); var l = look_mark_light(q) * (0.42 + 0.86 * own); let n = transpose(q.turn) * q.n; let at = q.at * q.unit; var x = p.y; var side = p.x; if (abs(n.y) < 0.75) { x = at.y + 0.02 * sin(atan2(n.x, n.z) * 3.0); side = at.x + at.z; } else { x = p.y * 0.94 + p.x * 0.34 + 0.05 * sin(p.x * 2.0); }
  if (look_mark_body(q)) { l = max(saturate(l * 1.5 + 0.22) * look_mark_skin(q, own, 0.62), 0.42) * (1.0 - 0.9 * look_mark_lips(q)) * (1.0 - (0.2 + 0.4 * smoothstep(0.2, 0.5, own)) * look_mark_under(q)); } if (q.what == BONES_EYE) { return vec3f(step(0.4, own)); } if (q.what == BONES_HAIR) { l = l * 1.2; } if (look_mark_small(q)) { l = l * 1.15; }
  let cut = look_mark_strokes(x, side, q.foot, LOOK_CUTS, LOOK_CUTS * 1.05 * smoothstep(0.14, 0.86, l), 0.5); return vec3f(select(cut, 1.0, l > 0.92)) + ink_grey(q.glow) * 2.0;
}
@diagnostic(off, derivative_uniformity) fn look_sky(c: vec3f, d: vec3f) -> vec3f {
  let blue = saturate((c.b - c.r) / max(max(c.r, max(c.g, c.b)), 1e-4)); let day = ink_day(); let swirl = ink_noise(vec2f(atan2(d.x, -d.z) * 3.0, d.y * 7.0)); let l = mix(0.10 + smoothstep(0.1, 0.5, ink_grey(c)), mix(1.0, 0.42 + 0.35 * (1.0 - smoothstep(0.0, 0.5, d.y)), smoothstep(0.22, 0.45, blue)), smoothstep(0.3, 0.6, day));
  let cut = look_mark_strokes((d.y + 0.05 * swirl) * 40.0, atan2(d.x, -d.z) * 40.0, 80.0 / (bones.proj[1][1] * bones.screen.y), LOOK_CUTS * 1.2, LOOK_CUTS * 1.3 * l, 0.5); return vec3f(select(cut, 1.0, l > 0.9));
}
@diagnostic(off, derivative_uniformity) fn look_water(q: InkWater) -> vec3f { let w = look_mark_wave(q); let cut = look_mark_strokes(q.w.z + 0.35 * sin(q.w.x * 0.9 + 0.8 * sin(q.w.z * 1.3) + q.time * 0.5), q.w.x, q.foot, LOOK_CUTS, LOOK_CUTS * (0.18 + 0.75 * smoothstep(0.35, 0.8, w)), 0.6); return vec3f(max(cut, step(0.12, q.foam))); }
fn look_other(c: vec3f) -> vec3f { return vec3f(smoothstep(0.15, 0.5, ink_grey(c))); }
fn look_air(c: vec3f, w: vec3f, haze: vec4f) -> vec3f { return mix(c, vec3f(1), 0.45 * smoothstep(60.0, 600.0, distance(w, bones.eye.xyz)) * ink_day()); }
//@page
fn look_page(q: Page) -> vec3f {
  let s = q.px / (look.size.y / 1080.0); let g = ink_noise(s * 0.33) * 0.5 + ink_noise(s * 0.95) * 0.5; let worn = ink_noise(s * vec2f(0.035, 0.27)) * 0.6 + ink_noise(s * vec2f(0.27, 0.6)) * 0.4; let v0 = ink_grey(q.c); let e = 5.0 * look.size.y / 1080.0 / look.size.xy; let round_ = (ink_grey(page_c(q.uv + vec2f(e.x, e.y))) + ink_grey(page_c(q.uv - vec2f(e.x, e.y))) + ink_grey(page_c(q.uv + vec2f(e.x, -e.y))) + ink_grey(page_c(q.uv + vec2f(-e.x, e.y))) + v0) * 0.2;
  // In the black a line is a cut: the knife takes ink away.
  let line = max(q.line, q.inner); let v = select(v0 * (1.0 - line), max(v0, line), round_ < 0.22 && q.far < 60.0); let k = smoothstep(0.35, 0.65, v + (g - 0.5) * 0.35 * LOOK_SHEET);
  return mix(LOOK_INK * (1.0 + 2.5 * LOOK_SHEET * smoothstep(0.55, 0.95, worn)), LOOK_PAPER * (0.94 + 0.10 * g), k);
}
