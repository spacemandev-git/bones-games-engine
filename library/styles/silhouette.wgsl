//@light
//@with hand.wgsl
fn hand_air_of(d: vec3f) -> f32 { let a = ink_grey(ink_shown(textureSampleLevel(bones_env, bones_linear, normalize(vec3f(d.x, max(d.y, 0.0) + 0.08, d.z)), 3.0).rgb)); let s = max(dot(d, bones.sun_dir.xyz), 0.0) * bones.sun_dir.w; return a * 0.85 / (a + 0.30) + (0.35 * pow(s, 7.0) + 0.2 * pow(s, 60.0)) * ink_day() + 0.03; }
fn look_light(q: Ink) -> vec3f {
  // Lamps still draw a rim: light that touches a thing from the side. The nearer, the blacker.
  let rim = pow(1.0 - saturate(dot(q.n, q.v)), 3.0); let thing = q.what <= BONES_EYE && !hand_ground(q, hand_on(q)); let sun = max(dot(-q.v, bones.sun_dir.xyz), 0.0) * q.shadow * q.day; return q.glow * 1.3 + q.lamps * (rim * 0.40 + 0.012) + vec3f(rim * sun * 0.35 * LOOK_RIM) + q.albedo * 0.006 * q.day
    // The floor lies in the mist and is paler than what stands on it.
    + vec3f(hand_air_of(reflect(-q.v, vec3f(0.0, 1.0, 0.0))) * smoothstep(0.55, 0.95, q.n.y) * select(LOOK_FLOOR, LOOK_FLOOR * 0.12, thing) * mix(0.35, 1.0, max(q.shadow, 1.0 - q.day)));
}
fn look_air(c: vec3f, w: vec3f, haze: vec4f) -> vec3f { if (bones_what == BONES_SKY) { return c; } let way = w - bones.eye.xyz; let far = length(way); let k = 1.0 - exp(-max(far - LOOK_CLEAR, 0.0) * 0.017 * LOOK_AIR * (1.0 - 0.75 * smoothstep(0.30, 0.75, -way.y / max(far, 1e-3)))); let low = exp(-max(w.y - bones.eye.y + 1.6, 0.0) * 1.1) * smoothstep(LOOK_CLEAR, LOOK_CLEAR + 16.0, far) * 0.22 * LOOK_AIR; return mix(c, vec3f(hand_air_of(way / max(far, 1e-3))), clamp(k * 0.95 + low, 0.0, 0.93)); }
fn look_sky(c: vec3f, d: vec3f) -> vec3f { let low = 1.0 - smoothstep(0.0, 0.45, abs(d.y)); return vec3f(mix(ink_grey(c), hand_air_of(d), 0.20 + 0.65 * low)); }
fn look_water(q: InkWater) -> vec3f { let r = reflect(-q.v, normalize(q.n + vec3f(0.0, 1.6, 0.0))); let flat_ = pow(1.0 - saturate(q.v.y), 2.0); return vec3f(hand_air_of(vec3f(r.x, abs(r.y), r.z)) * (0.06 + 0.75 * flat_) + step(0.12, q.foam) * 0.25 * q.day); }
fn look_other(c: vec3f) -> vec3f { return vec3f(ink_grey(c)); }
// What burns is the lightest thing in the picture, whatever its colour.
fn look_effect(q: InkEffect) -> vec4f { var e = q; e.glow = vec3f(ink_most(q.glow) * select(2.0, 0.35, q.halo > 0.5 && q.wide > 6.0)); let c = ink_effect(e); return vec4f(vec3f(ink_grey(c.rgb)), c.a); }
//@page
fn look_page(q: Page) -> vec3f {
  let k = look.size.y / 720.0; var c = ink_grey(q.c) * 0.4; for (var i = 0; i < 6; i++) { let a = f32(i) * 1.0472; c += ink_grey(page_c(q.uv + vec2f(cos(a), sin(a)) * (1.4 + 1.3 * f32(i & 1)) * k * LOOK_BLUR * look.size.zw)) * 0.1; }
  let t = floor(q.time * 18.0); let g = ink_noise(q.px / k * 0.8 + ink_hash(vec2f(t, 1.0)) * 400.0) + ink_noise(q.px / k * 0.33 + ink_hash(vec2f(t, 2.0)) * 300.0) - 1.0; let e = (q.uv - vec2f(0.5, 0.46)) * vec2f(1.1, 1.2); let v = 1.0 - smoothstep(0.24, 0.80, length(e)) * 0.85 * LOOK_FRAME;
  let s = pow(max(c, 0.0), 0.4545) * v; return mix(LOOK_INK, LOOK_LIGHT, pow(clamp(smoothstep(0.0, 1.0, s * 1.04) * 0.4 + s * 0.6 + g * 0.05 * LOOK_FILM * (0.25 + s), 0.0, 1.0), 2.2));
}
