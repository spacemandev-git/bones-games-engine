// One bit: the light half hands on brightness (red), the threshold that lies on the thing (green) and a number for its colour (blue; from 0.8 on somebody who lives); the page decides for every big pixel.
fn look_bayer(p: vec2f) -> f32 { let q = vec2u(vec2i(floor(p)) & vec2i(7)); let x = q.x ^ q.y; let y = q.y; return (f32(((x & 1u) << 5u) | ((y & 1u) << 4u) | ((x & 2u) << 2u) | ((y & 2u) << 1u) | ((x & 4u) >> 1u) | ((y & 4u) >> 2u)) + 0.5) / 64.0; }
//@light
//@with strokes.wgsl
fn look_screen_bit() -> f32 { return look_bayer(bones_pixel / max(round(LOOK_CELL * bones.screen.y / 1080.0), 1.0)); }
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let cell = LOOK_CELL * bones.screen.y / 1080.0; let p0 = look_mark_face(q); let foot = clamp(length(fwidth(p0)) * 0.6, q.foot, q.foot * 10.0); let lod = log2(max(foot * cell, 1e-6)) + 20.0; let p = p0 / exp2(floor(lod) - 20.0); let t = mix(look_bayer(p), look_bayer(p * 0.5), smoothstep(0.3, 0.7, fract(lod)));
  let own = look_mark_grey(look_mark_own(q)); let l0 = look_mark_light(q); var l = smoothstep(0.14, 0.86, l0) * (0.28 + 1.0 * own) * LOOK_BRIGHT; if (l < 0.10) { l = 0.0; } if (l > 0.80) { l = 1.0; } // Who lives is read first: flat light or dark parts, by their colour where a figure has one material for all, and half a tone in the shade.
  if (q.living) { l = step(0.50, own) * select(1.0, 0.7, l0 < 0.30); if (q.what == BONES_HAIR) { l = select(select(0.0, 0.25, l0 > 0.75), 0.5, own > 0.75); } if (look_mark_body(q)) { l = select(1.0, 0.80, l0 < 0.18) * select(select(1.0, 0.75, own < 0.52), 0.5, own < 0.32) * (1.0 - look_mark_lips(q)) * (1.0 - 0.6 * look_mark_under(q)); } } if (q.what == BONES_EYE) { l = step(0.4, own); }
  let skin = q.what == BONES_SKIN; // Its dots stay on the screen, or every plane of a face would have a grain of its own, and its number is one, or tints of the cheek would get outlines.
  if (look_mark_small(q)) { // Blades are smaller than a big pixel: tones on them would be new specks in every frame.
    l = smoothstep(0.26, 0.40, l0) * select(1.0, 0.6, own < 0.25); }
  if (q.what == BONES_GROUND) { l = smoothstep(0.26, 0.40, l0); } return vec3f(saturate(l + ink_grey(q.glow)), select(t, look_screen_bit(), look_mark_small(q) || skin), select(fract(own * 7.3 + q.mark * 0.137) * 0.75, select(0.82 + 0.18 * floor(own * 4.0 + 0.5) / 4.0, 1.05 + 0.05 * look_mark_lips(q), skin), q.living));
}
fn look_sky(c: vec3f, d: vec3f) -> vec3f { let blue = saturate((c.b - c.r) / max(max(c.r, max(c.g, c.b)), 1e-4)); let day = ink_day(); var l = mix(0.22 + 0.34 * (1.0 - smoothstep(0.0, 0.5, d.y)), 1.0, 1.0 - smoothstep(0.25, 0.42, blue)); l = mix(smoothstep(0.10, 0.5, ink_grey(c)), l, smoothstep(0.3, 0.6, day)); return vec3f(l, look_bayer(vec2f(0)) * 0.0 + look_screen_bit(), 0.0); }
fn look_water(q: InkWater) -> vec3f { let w = look_mark_wave(q); return vec3f(0.12 + 0.75 * smoothstep(0.56, 0.72, w) * (0.4 + 0.6 * q.shadow) + step(0.12, q.foam), look_screen_bit(), 0.5); }
fn look_other(c: vec3f) -> vec3f { return vec3f(ink_srgb(vec3f(ink_grey(c))).r, 0.5, 0.0); }
fn look_air(c: vec3f, w: vec3f, haze: vec4f) -> vec3f { return vec3f(mix(c.r, 0.62, 0.7 * smoothstep(60.0, 500.0, distance(w, bones.eye.xyz)) * step(0.02, ink_day())), c.gb); }
//@page
fn look_page(q: Page) -> vec3f {
  let b = max(round(LOOK_CELL * look.size.y / 1080.0), 1.0); let k = clamp(floor(q.px / b), vec2f(1), floor(look.size.xy / b) - 2.0); let e = b / look.size.xy; let uv = (k + 0.5) * e; let c = page_c(uv); let m = page_near(uv); let r = uv + vec2f(e.x, 0); let d = uv + vec2f(0, e.y);
  let bend = max(abs(page_near(uv - vec2f(e.x, 0)) + page_near(r) - 2.0 * m), abs(page_near(uv - vec2f(0, e.y)) + page_near(d) - 2.0 * m)) / max(m, 1e-5); let far = 1.0 / max(m, 1e-5); var on = c.r > c.g; let lined = min(page_lined(uv), min(page_lined(r), page_lined(d))) > 0.5;
  if (lined && far < LOOK_REACH) { let n = page_normal(uv); let fold = max(1.0 - dot(n, page_normal(r)), 1.0 - dot(n, page_normal(d))); if ((LOOK_LINE > 0.0 && bend > 0.04) || (LOOK_INNER > 0.0 && far < 14.0 && ((fold > 0.35 && c.b < 0.8) || max(abs(c.b - page_c(r).b), abs(c.b - page_c(d).b)) > select(0.06, 0.03, c.b >= 0.8)))) { on = c.r < 0.42; } }
  return select(LOOK_INK, LOOK_PAPER, on);
}
