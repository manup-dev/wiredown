// One screen of a parsed mock → its <svg> string: layout, paint, serialize. Never throws:
// an out-of-range index or a malformed mock gives ''.
import { screenLayout } from './mirror.js';
import { paintScreen } from './paint.js';
import { serializeScreen } from './svg.js';
import { iconContext, packsFrom } from './packs.js';
import { kitsFrom } from './kits.js';
import { imagesFrom } from './images.js';

/**
 * `host`: the host's icon packs as a list (the 0.2 form), or { icons, kits, images }. Branded packs and kits
 * are used, the rest ignored.
 */
export function renderScreenSvg(mock, screenIndex, blockIndex = 0, host) {
  const opts = Array.isArray(host) ? { icons: host } : host || {};
  const packs = packsFrom(opts);
  const kits = kitsFrom(opts);
  const images = imagesFrom(opts);
  try {
    const screens = mock && Array.isArray(mock.screens) ? mock.screens : [];
    if (!Number.isInteger(screenIndex) || screenIndex < 0 || screenIndex >= screens.length) return '';
    const screen = screens[screenIndex];
    const layout = screenLayout(mock, screen, kits);
    const ops = paintScreen(layout, mock, screenIndex, blockIndex, kits, images);
    return serializeScreen(ops, {
      width: layout.width, height: layout.height, title: screen.label || screen.id,
      blockIndex, screenId: screen.id, look: mock.look, dark: mock.dark, accent: mock.accent, icons: iconContext(packs, mock.icons), images: !!images,
    });
  } catch {
    return '';
  }
}
