// What a look must know of a face made of planes, whose skin and lips say the same `q.what`. strokes.wgsl takes this in; others name it by `//@with faces.wgsl`.
/// Whether this is a person of planes (`look facet`), all of whose skin, hair and eyes are of one quite matt stuff. Painted and lifelike people have soft shading and pictures of their faces: what is said below is not for them.
fn look_mark_planes(q: Ink) -> bool { return q.living && q.rough > 0.95; }
/// 1 on their hair and beards: a plane there is a whole lock, and a gleam on it would be a grey plate.
fn look_mark_lock(q: Ink) -> f32 { return select(0.0, 1.0, q.what == BONES_HAIR && look_mark_planes(q)); }
/// People of planes have no picture of a face: lips are skin whose blue comes near its green while red stands far above both. 1 on the upper lip, which looks down, 0.5 on the lower.
fn look_mark_lips(q: Ink) -> f32 {
  if (q.what != BONES_SKIN || !look_mark_planes(q)) { return 0.0; } let c = max(q.albedo, vec3f(1e-4)); let night = 1.0 - smoothstep(0.03, 0.10, dot(c, vec3f(0.3, 0.6, 0.1)));
  return smoothstep(-0.07, -0.03, c.b / c.g - 1.5 * c.g / c.r - 0.1 * night) * step(c.b, c.g) * select(0.5, 1.0, q.n.y < 0.0);
}
/// What looks to the ground on a face, 0 to 1: the wings of the nose, the brow over the eye, the jaw. A face without shade still needs these.
fn look_mark_under(q: Ink) -> f32 { return select(0.0, smoothstep(0.45, 0.70, -q.n.y), q.what == BONES_SKIN && look_mark_planes(q)); }
/// How much of the paper a skin leaves open: all of it if it is pale, less the darker it is.
fn look_mark_skin(q: Ink, own: f32, least: f32) -> f32 { return select(1.0, mix(least, 1.0, smoothstep(0.15, 0.62, own)), q.what == BONES_SKIN && look_mark_planes(q)); }
