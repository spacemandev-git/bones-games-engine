// Marks of a hand that lie on the things: `//@with strokes.wgsl` behind `//@light`. Colours here are those of a picture file; `ink_linear` gives them to the screen.
//@with faces.wgsl
fn look_mark_small(q: Ink) -> bool { return q.what == BONES_GRASS || q.what == BONES_LEAF; }
fn look_mark_body(q: Ink) -> bool { return q.what == BONES_SKIN || q.what == BONES_FACE || q.what == BONES_EYE; }
/// Two coordinates in metres on the surface, from the axes of the resting thing.
fn look_mark_face(q: Ink) -> vec2f {
  let n = abs(transpose(q.turn) * q.n); let p = q.at * q.unit; if (n.y > max(n.x, n.z)) { return p.xz; } if (n.x > n.z) { return p.zy; } return p.xy;
}
/// The sun that a point gets, 0 to 1: leaves and blades take that of their place, and what is a face is not cut to pieces.
fn look_mark_sun(q: Ink) -> f32 { let f = select(q.facing, 0.62 + 0.25 * q.facing, look_mark_small(q)); return saturate(max(f, 0.0) * 1.5) * q.shadow * mix(0.75, 1.0, q.cloud); }
/// All light, 0 to 1: sun, a little sky, lamps, and the night.
fn look_mark_light(q: Ink) -> f32 { let l = (look_mark_sun(q) * 0.80 + 0.14 + 0.08 * q.n.y) * mix(0.35, 1.0, q.day); return saturate(l + min(ink_grey(q.lamps) * 0.9, 0.85)); }
/// Lamps that never burn a colour out, however near.
fn look_mark_lamps(q: Ink) -> vec3f { return q.lamps / (1.0 + 0.8 * max(q.lamps.r, max(q.lamps.g, q.lamps.b))); }
fn look_mark_own(q: Ink) -> vec3f { let c = ink_srgb(q.albedo); let g = dot(c, vec3f(0.3, 0.59, 0.11)); return saturate(mix(vec3f(g), c, 1.08) * 1.12); }
fn look_mark_grey(c: vec3f) -> f32 { return dot(c, vec3f(0.3, 0.59, 0.11)); }
/// Strokes along `side`, one at every whole number of `x` in metres, `gap` pixels apart however far away: every second one thins out before the next size takes over.
/// Gives how much ink is there. `wide` counts pixels, `rough` says how unsteady the hand is.
@diagnostic(off, derivative_uniformity) fn look_mark_strokes(x0: f32, side: f32, foot0: f32, gap0: f32, wide0: f32, rough: f32) -> f32 {
  let px = bones.screen.y / 1080.0; let gap = gap0 * px; let wide = wide0 * px; let foot = clamp(length(vec2f(dpdx(x0), dpdy(x0))), foot0 * 0.5, foot0 * 24.0); let lod = log2(max(foot * gap, 1e-6)) + 20.0; let s = exp2(floor(lod) - 20.0); let f = fract(lod);
  let x = x0 / s + (ink_noise(vec2f(side / s * 0.05, floor(x0 / s) * 3.1)) - 0.5) * rough; let k = round(x); let odd = abs(k % 2.0) > 0.5;
  let w = wide * select(1.0 + 0.25 * f, 1.0 - f, odd) * (1.0 + rough * 0.8 * (ink_noise(vec2f(side / s * 0.23, k * 5.7)) - 0.5));
  return clamp(w * 0.5 + 0.5 - abs(x - k) * s / foot, 0.0, 1.0) * clamp(w * 2.0, 0.0, 1.0);
}
/// Round dots of print on the surface, `gap` pixels apart, that cover the share `cover` of it.
@diagnostic(off, derivative_uniformity) fn look_mark_dots(p: vec2f, foot0: f32, gap0: f32, cover: f32) -> f32 {
  if (cover <= 0.01) { return 0.0; } let px = bones.screen.y / 1080.0; let r = mat2x2f(0.7071, 0.7071, -0.7071, 0.7071) * p; let foot = clamp(length(fwidth(r)) * 0.7, foot0 * 0.5, foot0 * 12.0); let lod = log2(max(foot * gap0 * px, 1e-6)) + 20.0; let s = exp2(floor(lod) - 20.0); let f = fract(lod);
  let k = round(r / s); let odd = any(abs(k % vec2f(2)) > vec2f(0.5)); let d = length(r / s - k); let c = select(mix(cover, min(cover * 2.2, 1.0), f), cover * (1.0 - f), odd); let big = sqrt(c) * 0.66; return clamp((big - d) * s / foot + 0.5, 0.0, 1.0);
}
/// The sky of the game as three flat colours by its own clouds and light: `high` above, `low` at its edge, clouds in `puff` and in the shade `dim`.
fn look_mark_sky(c: vec3f, d: vec3f, low: vec3f, high: vec3f, puff: vec3f, dim: vec3f) -> vec3f {
  let blue = saturate((c.b - c.r) / max(max(c.r, max(c.g, c.b)), 1e-4)); let cloud = 1.0 - ink_cut(blue, 0.34, 0.02); return mix(mix(low, high, smoothstep(0.0, 0.55, d.y)), mix(dim, puff, ink_cut(ink_grey(c), 0.50, 0.02)), cloud);
}
/// Waves on water, in metres: 0 to 1.
fn look_mark_wave(q: InkWater) -> f32 { return ink_noise(q.w.xz * vec2f(0.55, 1.5) + q.time * vec2f(0.2, 0.3)) * 0.7 + ink_noise(q.w.xz * vec2f(1.7, 3.1) - q.time * vec2f(0.3, 0.2)) * 0.3; }
