// Two tones with one hard border. Skin turns warm in the shade and not blue, hair has a band of light, and lamps come in steps as the sun does.
//@light
//@with faces.wgsl
@diagnostic(off, derivative_uniformity) fn look_light(q: Ink) -> vec3f {
  let small = q.what == BONES_GRASS || q.what == BONES_LEAF; var cool = q.cool; if (q.what == BONES_SKIN || q.what == BONES_FACE) { cool = mix(q.cool, q.warm * vec3f(0.80, 0.50, 0.50), 0.6); bones_line = 0.9; }
  // Leaves and blades are too small for a border on each: they take the tone of the place.
  var facing = q.facing; if (small) { facing = 0.45 + 0.4 * q.facing; } if (q.what == BONES_EYE) { facing = 1.0; }
  let lit = ink_cut(facing, LOOK_BORDER, LOOK_SOFT) * smoothstep(0.42, 0.58, q.shadow); var c = q.albedo * mix(cool, q.warm, lit);
  if (LOOK_STEPS > 2.5) { c = mix(c, q.albedo * mix(cool, q.warm, 0.55), lit * (1.0 - ink_cut(facing, LOOK_BORDER + 0.35, LOOK_SOFT))); }
  let h = normalize(q.v + bones.sun_dir.xyz); let nh = saturate(dot(q.n, h));
  if (q.what == BONES_HAIR) { let band = abs(q.n.y - 0.45 + 0.05 * ink_noise(q.at.xz * 90.0)); c += (q.albedo * 0.6 + 0.10 * (1.0 - look_mark_lock(q))) * LOOK_HAIR * lit * (1.0 - ink_cut(band, 0.09, 0.0)); }
  else if (!small && q.rough < 0.5) { c += mix(vec3f(1), q.albedo, 0.4 + 0.5 * q.metal) * q.warm * LOOK_GLINT * lit * ink_cut(nh, 0.955, 0.0); }
  if (!small && q.what != BONES_GROUND) { let back = saturate(0.6 - dot(q.v, bones.sun_dir.xyz)); c += (q.albedo * 0.5 + 0.06) * q.warm * LOOK_RIM * ink_cut(1.0 - saturate(dot(q.n, q.v)), 0.78, 0.0) * lit * back; }
  let l = ink_grey(q.lamps); let tone = 0.35 * ink_cut(l, 0.12, 0.0) + 0.45 * ink_cut(l, 0.55, 0.0); return c + q.albedo * q.lamps / max(l, 1e-4) * tone + q.glow;
}
/// A sky in three tones: the blue, the cloud, its lit side. By night it stays the game's own.
fn look_sky(c: vec3f, d: vec3f) -> vec3f {
  let blue = saturate((c.b - c.r) / max(max(c.r, max(c.g, c.b)), 1e-4)); let cloud = 1.0 - ink_cut(blue, 0.34, 0.02); let deep = mix(vec3f(0.55, 0.80, 0.95), vec3f(0.10, 0.36, 0.76), saturate(d.y * 1.5));
  let puff = mix(vec3f(0.58, 0.68, 0.84), vec3f(1.0, 0.99, 0.95), ink_cut(ink_grey(c), 0.50, 0.02)); let day = ink_day(); return mix(c, mix(deep, puff, cloud) * day, smoothstep(0.35, 0.6, day));
}
fn look_water(q: InkWater) -> vec3f {
  let k = saturate(exp(-q.deep * 0.9)); let lit = mix(q.cool, q.warm, q.shadow); var c = mix(q.color * lit * 1.3, q.under, k * 0.7);
  let wave = ink_noise(q.w.xz * vec2f(1.1, 2.3) + q.time * vec2f(0.25, 0.4)) - 0.5 * ink_noise(q.w.xz * 3.1 - q.time * 0.5); c = mix(c, q.color * lit * 1.9 + 0.12, mix(step(0.52, wave), 0.12, smoothstep(0.12, 0.5, q.foot / max(q.v.y, 0.03)))); return mix(c, vec3f(0.95) * lit, step(0.10, q.foam));
}
//@page
//@with folds.wgsl
fn look_page(q: Page) -> vec3f { return mix(q.c, LOOK_INK, max(q.line, look_fold(q))); }
