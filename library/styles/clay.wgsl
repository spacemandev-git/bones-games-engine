//@light
//@with hand.wgsl
//@with faces.wgsl
/// The nearest thumb dent: the way to its middle in xyz, its kind in w.
fn hand_thumb(q: vec3f) -> vec4f { let c0 = floor(q - 0.5); var near_ = 9.0; var o = vec4f(9.0); for (var i = 0; i < 8; i++) { let c = c0 + vec3f(f32(i & 1), f32((i >> 1u) & 1), f32(i >> 2u)); let h = ink_hash3(c); if (h < 0.30) { continue; } let r = 0.2 + 0.6 * fract(vec3f(h * 57.3, h * 191.7, h * 733.1)); let v = q - c - r; let d = dot(v, v); if (d < near_) { near_ = d; o = vec4f(v, h); } } return o; }
/// How high the clay stands: dents with the lines of the skin in them, and lumps.
fn hand_relief(q: vec3f, fine: f32) -> f32 {
  let t = hand_thumb(q); let v = t.xyz; let dent = smoothstep(0.62, 0.12, length(v)); let a = t.w * 6.28; let r = vec2f(v.x * cos(a) - v.y * sin(a) + v.z * 0.6, v.x * sin(a) + v.y * cos(a) + v.z * 0.8);
  return ink_noise3(q * 1.6) * 0.30 + ink_noise3(q * 3.7) * 0.10 - dent * 0.42 + sin(length(r * vec2f(1.0, 1.7) + vec2f(0.0, 0.35)) * 46.0 + ink_noise3(q * 2.5) * 3.0) * 0.022 * dent * fine;
}
fn look_light(q: Ink) -> vec3f {
  let kept = hand_kept(q);
  let at = hand_on(q); let g = hand_grow(LOOK_THUMB, 30.0 * LOOK_THUMB / 0.16, at.foot); let size = LOOK_THUMB * g.x; let p = at.p / size + floor(q.beat * max(LOOK_BEAT, 0.0)) * 0.13 * LOOK_BOIL; let fine = saturate(2.0 - at.foot * 46.0 / size) * LOOK_PRINTS * select(1.0, 0.3, q.what == BONES_HAIR); let h = hand_relief(p, fine); let n = hand_bump(q, h * size * 0.60 * LOOK_DENTS * kept * (1.0 - 0.3 * g.y));
  let mixed = smoothstep(0.55, 0.75, hand_fbm(at.p * vec3f(1.6, 4.0, 1.6))); let self_ = hand_own(q); let l = ink_grey(self_); let own = clamp(mix(vec3f(l), self_, 1.25) * 1.22 + 0.012, vec3f(0.01), vec3f(0.92)) * (0.80 + 0.45 * h * kept) * mix(vec3f(1.0), vec3f(1.12, 1.02, 0.90), mixed);
  // Wax in the clay: light goes a little way in and softens the border of shade; the surface has a dull shine.
  let sun = bones.sun_dir.xyz; let s = hand_sun(q, n, 0.25); let up = 0.62 + 0.38 * n.y; let rough = 0.30 + 0.25 * ink_noise3(p * 2.0); let hv = normalize(q.v + sun); let dull = mix(1.0, saturate(l * 2.2), max(hand_skin(q), look_mark_lock(q))); let glint = pow(saturate(dot(n, hv)), 2.0 / (rough * rough)) * q.shadow * 0.28 * select(1.0, dull, look_mark_planes(q));  // Of dark skin and hair made of planes a shine would leave grey plates.
  let top = normalize(q.v + vec3f(0.0, 1.0, 0.0)); let gleam = pow(saturate(dot(n, top)), 14.0) * 0.10 * dull; let bump = saturate(0.5 + 0.5 * dot(n, q.v)) / saturate(0.5 + 0.5 * dot(q.n, q.v) + 1e-3);
  return q.glow + own * hand_sum(hand_cool(q) * up + (q.warm - q.cool * 0.45) * smoothstep(0.0, 0.85, s), q.lamps * bump) + (mix(own, q.warm, 0.6) * glint * bones.sun_dir.w + (q.cool + q.lamps) * gleam) * LOOK_GLINT;
}
fn look_sky(c: vec3f, d: vec3f) -> vec3f {
  // The backdrop is one slab, with the clouds pressed on as flat pieces: blue below a clear sky, slate below a covered one.
  let q = d * vec3f(5.0, 12.0, 5.0); let day = ink_day(); let n = hand_fbm(q * 0.6 + 4.0) + d.y * 0.10; let puff = ink_cut(n, 0.552, 0.012); let under = smoothstep(0.51, 0.545, n) * (1.0 - puff); let e = hand_fbm(q * 3.0) - hand_fbm(q * 3.0 + vec3f(0.0, 0.28, 0.0)); let l = max(ink_grey(c), 0.02); let hue = clamp(c / l, vec3f(0.3), vec3f(2.0));
  let up = bones_irradiance(vec3f(0.0, 1.0, 0.0), bones.eye.xyz); let open = smoothstep(0.05, 0.16, l / max(day, 0.06)); let clear = smoothstep(1.02, 1.35, up.b / max(up.r, 1e-5)) * open; let slab = mix(vec3f(0.30, 0.34, 0.40) * mix(vec3f(1.0), hue, 0.6), mix(vec3f(0.24, 0.46, 0.76), vec3f(0.30, 0.55, 0.75) * hue, 0.45), clear); let o = (mix(slab, vec3f(0.93, 0.90, 0.82) * mix(0.55, 1.0, clear) * mix(vec3f(1.0), hue, 0.3), puff * 0.95) * (1.0 - under * 0.25)) * (1.0 + e * 1.1 * LOOK_DENTS) * max(day, 0.06) * mix(0.42, clamp(0.55 + l, 0.6, 1.1), open); let night = 1.0 - smoothstep(0.03, 0.2, day); return mix(o, c, night * 0.6);
}
fn look_water(q: InkWater) -> vec3f {
  // Rolled sausages of clay lie side by side and sway a little.
  let wide = exp2(floor(log2(max(q.foot * 26.0, 0.18)))); let y = q.w.z / wide + (ink_noise(q.w.xz / wide * vec2f(0.35, 0.2)) + 0.35 * sin(q.time * 0.7 + q.w.x / wide * 0.6)) * 1.6; let e = fract(y) * 2.0 - 1.0; let one = ink_hash(vec2f(floor(y), 9.0)); let round_ = sqrt(max(1.0 - e * e, 0.0)); let lump = ink_noise(vec2f(q.w.x / wide * 1.8, floor(y) * 3.1)); let lit = hand_lit(q);
  let c = clamp(sqrt(max(q.color, vec3f(0.01))) * vec3f(0.85, 0.95, 1.1), vec3f(0.02), vec3f(0.9)) * (0.75 + 0.45 * one); let shine = pow(saturate(1.0 - abs(e + 0.35) * 2.2), 2.0) * (0.5 + 0.7 * lump) * 0.22; return mix(c * lit * (0.35 + 0.75 * round_) * (0.85 + 0.3 * lump) + shine * lit * LOOK_GLINT, vec3f(0.92, 0.90, 0.84) * lit * (0.5 + 0.5 * round_), step(0.12, q.foam));
}
//@page
fn look_page(q: Page) -> vec3f {
  let k = look.size.y / 720.0; let px = k * look.size.zw; let m0 = page_near(q.uv); var o = q.c;
  if (q.far < 9e4) {
    // Rims turn away from the eye: bright where they look up, dark where they look down.
    var up = 0.0; var down = 0.0; for (var i = 1; i <= 3; i++) { let v = vec2f(0.35, 1.0) * f32(i) * 1.9 * LOOK_ROUNDED * px; up += step(page_near(q.uv - v), m0 * 0.95); down += step(page_near(q.uv + v), m0 * 0.95); }
    let thin = step(0.5, up) * step(0.5, down); let near_ = saturate(1.4 - q.far / 40.0); o *= 1.0 + (up * 0.22 - down * 0.20) * (1.0 - thin) * near_;
  }
  let e = (q.uv - vec2f(0.5, 0.52)) * vec2f(1.05, 1.1); return max(o, vec3f(0.0)) * (1.0 - smoothstep(0.36, 0.80, length(e)) * 0.45 * LOOK_FRAME);
}
