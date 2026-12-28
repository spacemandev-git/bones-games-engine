//@light
//@with hand.wgsl
//@with faces.wgsl
fn hand_vein(p: vec3f, thin: f32) -> f32 { return pow(1.0 - abs(hand_fbm(p + hand_fbm(p * 2.1 + 4.0) * 1.1) * 2.0 - 1.0), thin); }
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let at = hand_on(q); let g = hand_grow(1.0, 26.0, at.foot); let l = ink_grey(q.albedo); let far = saturate(1.5 - at.foot * 14.0); let key = hand_key(q); var shine = 0.10; var neon = 0.0;
  // Every colour becomes one of the pale ones: pink for warm, sea green for green, lilac for cold; pale things are stone.
  let c = q.albedo / max(l, 1e-3); let warm = saturate((c.r - c.b) * 0.9) * saturate((c.r - c.g) * 2.5 + 0.35); let green = saturate((c.g - c.b) * 1.1) * saturate((c.g - c.r) * 2.2 + 0.75); let cold = saturate((c.b - c.r) * 1.2); let tone = mix(0.34, 1.0, sqrt(saturate(l * 1.7))); var own = mix(vec3f(0.86, 0.80, 0.92), LOOK_MAIN, warm); own = mix(own, LOOK_SECOND, max(green, f32(q.what == BONES_GRASS || q.what == BONES_LEAF))); own = mix(own, LOOK_ACCENT, cold); own *= tone; own = mix(own, mix(vec3f(1.0, 0.78, 0.76), vec3f(1.0, 0.36, 0.52), 0.6 * ceil(look_mark_lips(q))) * mix(0.30, 1.0, sqrt(saturate(l * 1.7))), hand_skin(q));
  if (at.wide > 1.5 && q.what != BONES_GRASS && q.what != BONES_LEAF && q.n.y > 0.9 && LOOK_TILES > 0.0) {
    // The ground is a floor of polished squares with light in the joints.
    let p = q.w.xz / LOOK_TILES; let f = at.foot / LOOK_TILES; let e = clamp((abs(fract(p * 0.5) - 0.5) - 0.25) / max(f, 1e-4) * 0.5 + 0.5, vec2f(0.0), vec2f(1.0)); let k = mix(0.5, abs(e.x - e.y), saturate(1.6 - f * 3.0)); own = mix(vec3f(0.80, 0.62, 0.84), vec3f(0.10, 0.06, 0.20), k); let v = hand_vein(vec3f(p * 0.7, 1.0), 20.0); own = mix(own, vec3f(0.50, 0.36, 0.62), v * 0.6 * far); shine = 0.35;
    let edge = min(abs(fract(p.x) - 0.5), abs(fract(p.y) - 0.5)); neon = (1.0 - smoothstep(0.010 + f, 0.022 + 2.0 * f, edge)) * saturate(1.3 - f * 5.0);
  } else if (q.what != BONES_GRASS && q.what != BONES_LEAF) { let v = hand_vein(at.p / g.x * 0.9, 14.0); own = mix(own, own * vec3f(0.62, 0.50, 0.90), v * 0.65 * LOOK_VEINS * hand_kept(q)); shine = 0.10 + 0.12 * saturate(l * 2.0); }
  let dull = max(hand_skin(q), look_mark_lock(q)); if (dull > 0.5) { shine = 0.02; }  // a plane of a head is no mirror
  let r = reflect(-q.v, q.n); let fres = shine + (1.0 - shine) * pow(1.0 - saturate(dot(q.n, q.v)), 5.0) * 0.5; let sky = ink_shown(textureSampleLevel(bones_env, bones_linear, vec3f(r.x, abs(r.y), r.z), 2.5).rgb) * vec3f(1.15, 0.80, 1.10); let up = 0.65 + 0.35 * q.n.y; let sun = smoothstep(0.02, 0.60, key.x); let h = pow(saturate(dot(q.n, normalize(q.v + bones.sun_dir.xyz))), 90.0) * q.shadow * bones.sun_dir.w;
  return q.glow * vec3f(1.1, 0.8, 1.1) + own * hand_sum(mix(hand_cool(q) * up, q.warm, sun), q.lamps * vec3f(1.0, 0.86, 1.0)) + select(sky * fres * LOOK_GLINT + q.warm * h * (0.5 - 0.44 * dull) * LOOK_GLINT, vec3f(0.0), q.what == BONES_GRASS || q.what == BONES_LEAF) + LOOK_NEON * neon * (0.25 + 0.75 * (1.0 - sun * q.day)) * 0.8;
}
fn look_sky(c: vec3f, d: vec3f) -> vec3f {
  let l = ink_grey(c); let day = clamp(ink_day() * 1.1, 0.10, 1.0); var s = mix(vec3f(1.0, 0.45, 0.58), vec3f(0.36, 0.28, 0.80), smoothstep(-0.02, 0.42, d.y)); s = mix(s, vec3f(0.12, 0.50, 0.76), smoothstep(0.35, 0.9, d.y)); let night = 1.0 - smoothstep(0.03, 0.2, ink_day()); s = mix(s, vec3f(1.0, 0.80, 0.90), smoothstep(0.22, 0.80, l) * 0.45); s = s * day + c * night;
  // The striped sun stands low where the real one is.
  let sun = bones.sun_dir.xyz; let flat_ = normalize(vec3f(sun.x, 0.0, sun.z) + vec3f(1e-5, 0.0, 0.0)); let a = vec2f(atan2(d.x * flat_.z - d.z * flat_.x, dot(d.xz, flat_.xz)), d.y - 0.19); let r = length(a); let soft = 2.0 / (bones.proj[1][1] * bones.screen.y); let gap = 0.42 * clamp((0.03 - a.y) * 7.0, 0.0, 1.0); let f = fract(a.y * 38.0); let cut = smoothstep(gap - soft * 38.0, gap + soft * 38.0, f + step(gap, 0.0));
  return mix(s, mix(vec3f(1.0, 0.10, 0.36), vec3f(1.0, 0.76, 0.18), clamp(a.y * 3.6 + 0.5, 0.0, 1.0)), cut * smoothstep(0.150 + soft, 0.150 - soft, r) * LOOK_SUN);
}
fn look_water(q: InkWater) -> vec3f { let r = reflect(-q.v, normalize(q.n + vec3f(0.0, 1.0, 0.0))); let sky = look_sky(vec3f(0.2), normalize(vec3f(r.x, abs(r.y), r.z))); let flat_ = pow(1.0 - saturate(q.v.y), 2.5); let lit = hand_lit(q); let m = ink_noise(q.w.xz * vec2f(0.5, 2.0) + q.time * vec2f(0.1, 0.4)); var c = mix(vec3f(0.08, 0.30, 0.42) * lit, sky, 0.15 + 0.7 * flat_) * (0.85 + 0.3 * m); c += LOOK_NEON * smoothstep(0.70, 0.74, m) * 0.20 * q.day; return mix(c, vec3f(1.0, 0.85, 0.95) * lit, step(0.12, q.foam)); }
fn look_other(c: vec3f) -> vec3f { return c * vec3f(1.05, 0.78, 1.05); }
fn look_air(c: vec3f, w: vec3f, haze: vec4f) -> vec3f { if (bones_what == BONES_SKY) { return c; } return mix(c, mix(vec3f(1.0, 0.45, 0.60), vec3f(0.45, 0.32, 0.80), 0.35) * max(ink_day(), 0.05) * 0.9 + haze.rgb * 0.1, saturate(haze.a * LOOK_AIR)); }
//@page
fn look_page(q: Page) -> vec3f { let k = look.size.y / 720.0; let d = vec2f(1.3 * k * LOOK_TAPE * look.size.z, 0.0); let c = vec3f(page_c(q.uv + d).r, q.c.g, page_c(q.uv - d).b); return (c * vec3f(1.01, 0.96, 1.03) + vec3f(0.006, 0.0, 0.010)) * (1.0 - 0.07 * LOOK_TAPE * step(0.5, fract(q.px.y / (3.0 * k)))); }
