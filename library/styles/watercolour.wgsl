//@light
//@with hand.wgsl
fn look_light(q: Ink) -> vec3f {
  let self_ = hand_own(q); let at = hand_on(q); let g = hand_grow(1.0, 60.0, at.foot); let p = at.p / g.x; let key = hand_key(q); let hard = key.y;
  let run = hand_fbm(p * 1.9); let pool = mix(hand_fbm(p * 0.8 + 5.0), hand_fbm(p * 0.4 + 5.0), g.y); let k = key.x + (run - 0.5) * mix(0.10, 0.34, hard);
  let shade = 1.0 - smoothstep(mix(0.02, 0.22, hard), mix(0.55, 0.29, hard), k); let rim = exp(-pow((k - 0.305) / 0.03, 2.0)) * hard; let ran = smoothstep(0.52, 0.75, hand_fbm(p * 0.7 + 77.0));
  let fine = clamp(1.7 - at.foot * 60.0, 0.0, 1.0); let grain = ((ink_noise3(at.p * 34.0) - 0.5) * 0.30 + (ink_noise3(at.p * 85.0) - 0.5) * 0.2) * fine * LOOK_GRAIN;
  // Pigment lies thin on white paper: colours are clear and light, and dark ones never close up.
  let l = ink_grey(self_); let own = clamp(mix(vec3f(l), self_, 1.30) * 1.15 + 0.025, vec3f(0.012), vec3f(0.94)); var thick = 0.62 + 1.05 * LOOK_POOLS * (pool - 0.30) + grain * (0.4 + shade * 0.6) + rim * 0.22;
  thick *= 1.0 - 0.45 * LOOK_POOLS * smoothstep(0.58, 0.74, hand_fbm(p * 1.7 + 31.0)) * (1.0 - shade);
  // A strong colour keeps its pigment, and so do skin and hair: a figure then stands before pale ground.
  let most = max(self_.r, max(self_.g, self_.b)); var full = saturate((most - min(self_.r, min(self_.g, self_.b))) / (most + 0.02) * 1.25); if (q.what >= BONES_HAIR && q.what <= BONES_EYE) { full = 1.0; } full = max(full, hand_skin(q)); thick = max(thick, full * LOOK_FIRM * (0.80 + 0.2 * pool));
  var c = pow(own, vec3f(clamp(thick, 0.12, 1.25))); c *= mix(vec3f(1.0), vec3f(1.05, 0.90, 0.88), ran * 0.5 * LOOK_POOLS); c = mix(c, LOOK_PAPER, smoothstep(0.80, 0.95, k) * 0.30 * hard * select(1.0, smoothstep(0.10, 0.50, l), q.what >= BONES_HAIR && q.what <= BONES_EYE));  // what is dark on a person stays so
  // How wet the place was, for the page: there one colour runs into the next. Ground stays below 0.3: it has no firm edges between blades of grass.
  if (hand_skin(q) > 0.5) { bones_line = 0.32; } else if (bones_line > 0.0) { let wet = smoothstep(0.46, 0.64, ink_noise3(p * 0.55 + 4.0)); bones_line = select(0.3 + 0.7 * wet, 0.1 + 0.18 * wet, hand_ground(q, at)); } let cool = pow(hand_cool(q) / max(q.day, 1e-3), vec3f(0.7 + 0.9 * (pool - 0.4))) * q.day; return q.glow + c * hand_sum(mix(q.warm, cool, shade), q.lamps);
}
fn look_sky(c0: vec3f, d: vec3f) -> vec3f {
  let c = hand_soft(c0);   let p = d * 6.0; let n = hand_fbm(p * vec3f(0.5, 1.1, 0.5) + 3.0); let m = ink_noise3(p * vec3f(2.3, 4.7, 2.3) + 11.0); let edge = n + (m - 0.5) * 0.25; let puddle = exp(-pow((edge - 0.5) / 0.012, 2.0)); let l = ink_grey(c); let blue = saturate((c.b - c.r) * 3.0);
  let dens = mix(0.45, 0.80, blue) * (0.72 + 0.34 * smoothstep(0.34, 0.60, edge) + (m - 0.5) * 0.30) + puddle * 0.07; let night = 1.0 - smoothstep(0.02, 0.25, ink_day()); return pow(max(mix(vec3f(l), c, 1.25), vec3f(0.004)), vec3f(mix(dens, 0.85, night)));
}
fn look_water(q: InkWater) -> vec3f {
  let p = q.w.xz * vec2f(0.5, 1.1); let m = hand_fbm(vec3f(p + q.time * vec2f(0.06, 0.10), q.time * 0.07)); let r = reflect(-q.v, normalize(q.n + vec3f(0.0, 1.0, 0.0))); let sky = hand_mirror(r, 2.5); let lit = hand_lit(q); let flat_ = pow(1.0 - saturate(q.v.y), 3.0);
  var c = mix(mix(sqrt(max(q.color, vec3f(0.01))) * lit, q.under, exp(-q.deep * 1.1) * 0.7), sky, 0.12 + 0.45 * flat_); let edge = smoothstep(0.47, 0.485, m) * (1.0 - smoothstep(0.485, 0.53, m)); c = mix(c, c * 1.22 + 0.05 * lit, smoothstep(0.50, 0.52, m)); c *= 1.0 - edge * 0.16; return mix(c, LOOK_PAPER * lit, step(0.12, q.foam));
}
//@page
fn hand_sheet(p: vec2f) -> f32 { return ink_noise(p * 0.42) * 0.45 + ink_noise(p * 0.17 + 9.0) * 0.35 + ink_noise(p * 0.9) * 0.2; }
fn look_page(q: Page) -> vec3f {
  let k = look.size.y / 720.0; let p = q.px / k; let px = k * look.size.zw;
  let w = vec2f(ink_noise(p * 0.021), ink_noise(p.yx * 0.021 + 40.0)) - 0.5; let fine = vec2f(ink_noise(p * 0.12), ink_noise(p.yx * 0.12 + 8.0)) - 0.5; let uv = q.uv + (w * 5.0 + fine * 2.4) * px * LOOK_WANDER; let c = page_c(uv); let m0 = page_near(uv);
  // What is nearer keeps its own colours: only what stands about as far away runs into it.
  var close = vec3f(0.0); var wide = c; var wn = 1.0; var front = 0.0; let turn = ink_noise(p * 0.05) * 3.0;
  for (var i = 0; i < 6; i++) { let a = f32(i) * 1.0472 + turn; let e = vec2f(cos(a), sin(a)); let q1 = uv + e * 3.0 * px; let q2 = uv + e * (8.0 + 6.0 * f32(i & 1)) * px; let m1 = page_near(q1); let m2 = page_near(q2); close += page_c(q1); front = max(front, step(m1 * 1.08, m0) * step(1e-4, m0)); let m = step(abs(m2 - m0), 0.06 * m0 + 1e-6); wide += min(page_c(q2), c * 1.8 + 0.06) * m; wn += m; }
  close /= 6.0; wide /= wn; let told = page_lined(uv); let wet = select(select(told - 0.3, (told - 0.1) * 3.9, told < 0.29) * 1.43, 0.0, q.far > 9e4); front *= step(0.29, told); var o = mix(c, wide, saturate(wet) * 0.8 * LOOK_BLEED);
  // Pigment gathers at the rim of the darker wash, and a thing that stands in front ends in a firm one.
  let rim = max(ink_grey(close) - ink_grey(c), 0.0); o *= 1.0 - min(rim * 2.4, 0.42) * LOOK_EDGE; o = mix(o, o * o * vec3f(0.80, 0.82, 0.95), front * 0.45 * LOOK_EDGE);
  let gap = smoothstep(0.10, 0.26, length(close - c)) * smoothstep(0.56, 0.66, ink_noise(p * 0.05 + 60.0)) * step(ink_grey(c), ink_grey(close)) * (1.0 - front); o = mix(o, LOOK_PAPER * max(ink_grey(wide), 0.12) * 1.15, gap * 0.5 * LOOK_EDGE);
  let h = hand_sheet(p); let hx = hand_sheet(p + vec2f(1.3, 0.9)); let lum = saturate(ink_grey(o)); o *= 1.0 - (h - 0.45) * 0.45 * LOOK_SHEET * (1.0 - lum); return max(min(o, vec3f(1.0)) * mix(vec3f(1.0), LOOK_PAPER, 0.8) + (h - hx) * 0.14 * LOOK_SHEET * (0.15 + 0.85 * lum) * sqrt(lum), vec3f(0.0));
}
