// For the page of a look that draws lines, by `//@with folds.wgsl` behind `//@page`; its light then says `bones_line = 0.9` where skin is.
/// The inner line, on skin only where the surface truly turns a corner: the nose, the jaw, an ear. Else every plane of a face would be outlined, and slivers between them would be beads.
fn look_fold(q: Page) -> f32 {
  if (q.inner <= 0.0 || abs(page_lined(q.uv) - 0.9) > 0.03) { return q.inner; } let e = 4.0 * look.size.y / 1080.0 * look.size.zw;
  return q.inner * smoothstep(0.42, 0.65, max(1.0 - dot(page_normal(q.uv + vec2f(e.x, 0.0)), page_normal(q.uv - vec2f(e.x, 0.0))), 1.0 - dot(page_normal(q.uv + vec2f(0.0, e.y)), page_normal(q.uv - vec2f(0.0, e.y)))));
}
