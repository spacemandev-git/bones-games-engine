// For the page of a look that draws lines, by `//@with folds.wgsl` behind `//@page`; its light then says `bones_line = 0.9` where skin is.
/// How sharply the surface turns within four pixels, 0 at `low` and 1 at `high`: 0 is flat, 1 a right angle.
fn look_turn(q: Page, low: f32, high: f32) -> f32 {
  let e = 4.0 * look.size.y / 1080.0 * look.size.zw;
  return smoothstep(low, high, max(1.0 - dot(page_normal(q.uv + vec2f(e.x, 0.0)), page_normal(q.uv - vec2f(e.x, 0.0))), 1.0 - dot(page_normal(q.uv + vec2f(0.0, e.y)), page_normal(q.uv - vec2f(0.0, e.y)))));
}
/// Skin near by. Far things fade through 0.9 when their lines end, and are none.
fn look_fold_skin(q: Page) -> bool { return q.far < 30.0 && abs(page_lined(q.uv) - 0.9) <= 0.03; }
/// The inner line, on skin only where the surface truly turns a corner: the nose, the jaw, an ear. Else every plane of a face would be outlined, and slivers between them would be beads.
fn look_fold(q: Page) -> f32 { if (q.inner <= 0.0 || !look_fold_skin(q)) { return q.inner; } return q.inner * look_turn(q, 0.42, 0.65); }
