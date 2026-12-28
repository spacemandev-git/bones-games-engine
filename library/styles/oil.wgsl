//@light
//@with hand.wgsl
/// The uppermost of the strokes that lie here: x = its number, y = across it -1..1, z = along it, w = bristles.
fn hand_strokes(uv0: vec2f, wide: f32, angle: f32, salt: f32) -> vec4f {
  let uv = uv0 / wide; let bend = vec2f(ink_noise(uv * 0.06 + salt), ink_noise(uv * 0.06 + salt + 91.0)) - 0.5; let a = vec2f(cos(angle), sin(angle)); let r = uv + bend * 7.0; let q = vec2f(r.x * a.x + r.y * a.y, r.y * a.x - r.x * a.y) * vec2f(0.32, 1.0); let c0 = floor(q); var o = vec4f(0.5, 0.0, 0.0, 0.5); var top = -1.0;
  for (var i = 0; i < 9; i++) {
    let c = c0 + vec2f(f32(i % 3), f32(i / 3)) - 1.0; let one = ink_hash(c + salt); if (one <= top) { continue; } let j = fract(vec3f(one * 57.3, one * 191.7, one * 733.1)) - 0.5;
    let d = q - (c + 0.5 + j.xy * 0.7); let v = (d.y - d.x * j.z * 0.9) / 0.88; let u = d.x / 0.82; if (abs(v) > 1.0 || abs(u) > 1.0) { continue; }
    let hair = ink_noise(vec2f(v * 5.0 + one * 90.0, u * 1.3 + one * 50.0)); if (abs(u) + (hair - 0.5) * 0.7 > 0.86 || abs(v) + (hair - 0.5) * 0.35 > 0.90) { continue; } top = one; o = vec4f(one, v, u, hair);
  } return o;
}
fn look_light(q: Ink) -> vec3f {
  let at = hand_on(q); let sh = hand_sheet(at.p, at.n); let key = hand_key(q);
  // Strokes come in sizes that double; between two, each patch goes over at its own moment.
  let g = hand_grow(LOOK_STROKE, 13.0 * LOOK_STROKE / 0.055, at.foot); let size = LOOK_STROKE * g.x * (1.0 + step(1.0 - g.y, ink_noise3(at.p / (0.4 * g.x)))); let s = hand_strokes(sh.uv, size, 0.5 + sh.x.x * 0.9 + fract(q.mark * 0.37) * 2.2, 3.0);
  let h = s.x; let h2 = fract(h * 57.0); let h3 = fract(h * 191.0); let k = key.x + (h2 - 0.5) * mix(0.22, 0.36, key.y); let t = smoothstep(mix(0.05, 0.20, key.y), mix(0.50, 0.32, key.y), k); let hot = smoothstep(0.62, 0.78, k); let m = LOOK_MIX * mix(0.22, 1.0, hand_kept(q));
  let own = hand_own(q); var c = own * mix(1.0, 0.66 + 0.68 * h3, m); c = mix(c, c * vec3f(1.55, 1.04, 0.48), step(0.60, h2) * t * 0.8 * m); c = mix(c, mix(own, vec3f(0.05, 0.10, 0.22), 0.32), step(0.64, h3) * (1.0 - t) * m); c = mix(c, mix(own, vec3f(0.26, 0.05, 0.03), 0.35), step(0.84, h) * (1.0 - t) * m); c = mix(c, own * 1.1 + vec3f(0.11, 0.085, 0.04), hot * step(0.55, h) * 0.7 * m);
  // Which way the brush went, for the page; 1 where it holds still, or a face would be gone.
  bones_line = select(ink_noise3(at.p * 0.6 / g.x) * 0.9, 1.0, hand_kept(q) < 0.5); let ridge = ((s.w - 0.5) * 0.30 - s.y * abs(s.y) * 0.20) * LOOK_THICK; return q.glow + c * hand_sum(mix(hand_cool(q), q.warm * (0.86 + 0.20 * hot), t), q.lamps) * (1.0 + ridge * mix(0.35, 1.0, hand_kept(q)));
}
fn look_sky(c0: vec3f, d: vec3f) -> vec3f {
  let c = hand_soft(c0); if (d.y < -0.02) { return c; }
  // Broad strokes that belong to the sky, each in the one colour of its middle.
  let q0 = d.xz / (d.y + 0.35) * 17.0; let b = vec2f(ink_noise(q0 * 0.13), ink_noise(q0 * 0.13 + 31.0)) - 0.5; let r = q0 + b * 9.0; let s = hand_strokes(vec2f(r.x * 0.8 + r.y * 0.6, r.y * 0.8 - r.x * 0.6), 1.0, 0.0, 8.0);
  let off = vec2f(s.z * 0.82 / 0.32, s.y * 0.88); let q1 = q0 - vec2f(off.x * 0.8 - off.y * 0.6, off.y * 0.8 + off.x * 0.6); let e = q1 / 17.0; let l = dot(e, e); let y = (sqrt(max(0.1225 * l * l + (1.0 + l) * (1.0 - 0.1225 * l), 0.0)) - 0.35 * l) / (1.0 + l); let mid = normalize(vec3f(e.x * (y + 0.35), max(y, 0.0), e.y * (y + 0.35)));
  let stars = saturate(ink_grey(c) - 0.5) * (1.0 - smoothstep(0.05, 0.3, ink_day())); var o = mix(hand_mirror(mid, 0.0), c, 0.25 + 0.75 * stars); o *= 0.93 + 0.14 * fract(s.x * 57.0); o = mix(o, o * vec3f(1.10, 1.0, 0.84), step(0.7, fract(s.x * 191.0)) * LOOK_MIX); return o * (1.0 + ((s.w - 0.5) * 0.18 - s.y * abs(s.y) * 0.12) * LOOK_THICK);
}
fn look_water(q: InkWater) -> vec3f {
  let far = distance(q.w, bones.eye.xyz); let l = exp2(floor(log2(max(q.foot * bones.screen.y / 720.0 * 14.0 / 0.16, 1.0)))); let s = hand_strokes(q.w.xz + vec2f(sin(q.time * 0.35 + q.w.z * 0.3), q.time * 0.10) * 0.35, 0.16 * l, 0.12, 5.0); let r = reflect(-q.v, normalize(q.n + vec3f((s.x - 0.5) * 0.35, 1.2, (fract(s.x * 57.0) - 0.5) * 0.35))); let sky = hand_mirror(r, 1.5);
  let lit = hand_lit(q); let flat_ = pow(1.0 - saturate(q.v.y), 2.5); var c = mix(mix(sqrt(max(q.color, vec3f(0.002))) * vec3f(0.55, 0.75, 1.0) * lit, q.under, exp(-q.deep * 1.2) * 0.8), sky, 0.10 + 0.55 * flat_ * (0.5 + fract(s.x * 91.0))); c *= 0.80 + 0.40 * fract(s.x * 57.0); c = mix(c, vec3f(0.92) * lit, step(0.12 + 0.2 * s.w, q.foam)); return c * (1.0 + ((s.w - 0.5) * 0.25 - s.y * abs(s.y) * 0.15) * LOOK_THICK);
}
//@page
fn hand_all(uv: vec2f) -> vec4f { return vec4f(page_c(uv), page_lined(uv)); }
fn look_page(q: Page) -> vec3f {
  let k = look.size.y / 720.0; let px = k * look.size.zw; let p = q.px / k; let m0 = page_near(q.uv); var o = q.c;
  if (q.far < 9e4) {
    // The brush pulls colour along the forms, and nothing nearer or farther into it: rims are rough, but they stay.
    let r = px * 3.0; let c0 = hand_all(q.uv + vec2f(r.x, 0.0)); let c1 = hand_all(q.uv - vec2f(r.x, 0.0)); let c2 = hand_all(q.uv + vec2f(0.0, r.y)); let c3 = hand_all(q.uv - vec2f(0.0, r.y)); let told = page_lined(q.uv); if (max(told, max(max(c0.a, c1.a), max(c2.a, c3.a))) > 0.95) { return o; } let e = vec2f(ink_grey(c0.rgb) - ink_grey(c1.rgb), ink_grey(c2.rgb) - ink_grey(c3.rgb)); let l = length(e); let own = (told / 0.9 - 0.5) * 5.0; var way = vec2f(cos(own), sin(own)); if (l > 0.02) { way = vec2f(-e.y, e.x) / l; }
    let w = (vec2f(ink_noise(p * 0.17 + 3.0), ink_noise(p.yx * 0.17 + 50.0)) - 0.5) * 3.0; o = vec3f(0.0); var t = 0.0; for (var i = -3; i <= 3; i++) { let at = q.uv + (w + way * f32(i) * 2.1) * px * LOOK_SMEAR; let m = step(abs(page_near(at) - m0), 0.08 * m0) + 0.02; o += page_c(at) * m; t += m; } o /= t;
  }
  return max(o * (1.0 + sin(p.x * 1.9) * sin(p.y * 1.9) * 0.05 * LOOK_SHEET), vec3f(0.0));
}
