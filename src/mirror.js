// @dir rtl: lay a screen out as usual, then flip every box across the screen's width, so rows
// read right to left and a sidebar swaps sides. Text alignment is the painter's (paint.js); the
// inside of a control is not mirrored.
import { layoutScreen } from './layout.js';

function flip(b, W, depth) {
  if (depth > 64) return;
  b.x = Math.max(0, Math.round((W - b.x - b.w) * 2) / 2);
  for (const c of b.children) flip(c, W, depth + 1);
}

/** layoutScreen (kit elements sized by `kits`), mirrored when the block says @dir rtl. */
export function screenLayout(mock, screen, kits = []) {
  const layout = layoutScreen(screen, mock.device, mock.use ? { kits, use: mock.use } : null);
  if (mock.dir === 'rtl') flip(layout.root, layout.width, 0);
  return layout;
}
