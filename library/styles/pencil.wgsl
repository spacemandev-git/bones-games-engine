// Graphite: up to three layers of strokes that lie on the thing, harder where it is darker, and paper whose tooth lets them through on its hills only.
//@light
//@with strokes.wgsl
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let c = look_mark_own(q); let own = look_mark_grey(c); var tone = look_mark_light(q) * (0.50 + 0.72 * own); if (look_mark_body(q)) { tone = saturate(tone * 1.3 + 0.15) * look_mark_skin(q, own, 0.50); } if (look_mark_small(q)) { tone = saturate(tone * 1.25 + 0.12); } if (q.what == BONES_EYE) { tone = own; } tone = saturate(tone + ink_grey(q.glow));
  let p = look_mark_face(q); var k = (1.0 - tone) * LOOK_HATCH; if (q.living) { k *= select(0.72, 0.55, look_mark_body(q)); } k = min(k, 0.84); let turn = f32(u32(q.beat * LOOK_BEAT + 0.5) % 4u) * 0.21 * q.foot * LOOK_STROKES; let g = LOOK_STROKES; let r = LOOK_SHARP; let a1 = p.x * 0.55 + p.y * 0.83 + turn; let s1 = p.x * 0.83 - p.y * 0.55;
  let a = look_mark_strokes(a1, s1, q.foot, g, g * 0.72 * smoothstep(0.08, 0.60, k), r); let b = look_mark_strokes(p.x * 0.94 - p.y * 0.34 + turn, p.y, q.foot, g * 1.1, g * 0.72 * smoothstep(0.40, 0.82, k), r); let e = look_mark_strokes(p.y - turn, p.x, q.foot, g * 0.9, g * 0.88 * smoothstep(0.62, 1.0, k), r);
  let soft = smoothstep(0.10, 1.0, k) * 0.40; let ink = 1.0 - (1.0 - a * 0.42) * (1.0 - b * 0.42) * (1.0 - e * 0.5) * (1.0 - soft) * (1.0 - 0.42 * look_mark_lips(q)) * (1.0 - 0.30 * look_mark_under(q)); return mix(vec3f(1.0 - ink), mix(vec3f(1), saturate(c * 1.05), 0.35 + 0.65 * ink), LOOK_TINT);
}
@diagnostic(off, derivative_uniformity) fn look_sky(c: vec3f, d: vec3f) -> vec3f {
  let p = vec2f(atan2(d.x, -d.z), d.y) * 30.0; let blue = saturate((c.b - c.r) / max(max(c.r, max(c.g, c.b)), 1e-4)); let day = ink_day(); let k = mix(0.75, smoothstep(0.10, 0.60, blue) * (0.12 + 0.30 * smoothstep(0.05, 0.6, d.y)), day); let foot = 30.0 * 2.0 / (bones.proj[1][1] * bones.screen.y);
  let a = look_mark_strokes(p.x * 0.5 + p.y * 0.86, p.x * 0.86 - p.y * 0.5, foot, LOOK_STROKES * 1.3, LOOK_STROKES * smoothstep(0.02, 0.5, k), 0.9); return vec3f(1.0 - a * 0.45 - k * 0.25) + step(0.6, ink_grey(c)) * (1.0 - day);
}
@diagnostic(off, derivative_uniformity) fn look_water(q: InkWater) -> vec3f {
  let w = look_mark_wave(q); let k = 0.25 + 0.5 * (1.0 - smoothstep(0.3, 0.75, w)) + 0.2 * (1.0 - q.shadow); let a = look_mark_strokes(q.w.z + 0.1 * sin(q.w.x), q.w.x, q.foot, LOOK_STROKES, LOOK_STROKES * k, 0.8); return vec3f(1.0 - a * 0.55 - 0.12) + step(0.12, q.foam) * 0.4;
}
fn look_other(c: vec3f) -> vec3f { return vec3f(ink_srgb(vec3f(ink_grey(c))).r); }
// The paper is what shines: fire is left white, its rim is shaded.
fn look_effect(q: InkEffect) -> vec4f { let c = ink_effect(q); return vec4f(look_other(max(c.rgb, vec3f(smoothstep(0.1, 0.5, ink_grey(c.rgb))))), c.a * (1.0 - q.halo * step(c.a, 0.5) * ink_day())); }
fn look_air(c: vec3f, w: vec3f, haze: vec4f) -> vec3f { let far = distance(w, bones.eye.xyz); return mix(c, vec3f(1), saturate(0.45 * smoothstep(25.0, 400.0, far) + haze.a * LOOK_AIR * 0.4)); }
//@page
fn look_page(q: Page) -> vec3f {
  let s = q.px / (look.size.y / 1080.0); let g = ink_noise(s * 0.45) * 0.45 + ink_noise(s * 0.95 + 9.0) * 0.35 + ink_noise(s * 0.12) * 0.20; let hue = saturate(q.c); let light = max(hue.r, max(hue.g, hue.b)); let k = max(1.0 - light, max(q.line * 0.85, q.inner * 0.6)); let t = LOOK_SHEET;
  let ink = saturate(k * (1.0 + t * 1.5 * (g - 0.5)) + t * 0.5 * (g - 0.5) * smoothstep(0.02, 0.3, k)); let sheet = ink_srgb(LOOK_PAPER) * (0.97 + 0.05 * g); return ink_linear(mix(sheet * hue / max(light, 1e-3), ink_srgb(LOOK_INK), ink));
}
