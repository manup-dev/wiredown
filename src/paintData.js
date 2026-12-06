// Paint for media and data/navigation kinds: image, icon, avatar, badge, list, item, tabs, tab,
// navbar, tabbar, stat. Tables and their rows are in paintTable.js.
import { FONT, LINE, S } from './sizes.js';
import { resolveImage } from './images.js';
import { wrapText } from './measure.js';
import { label, fit, textBlock, textWidth, initials, roundRect, inset, xywh, toneFrame } from './paintKit.js';
import { toneOf } from './looks.js';
import { STAT } from './leaf.js';
import { pathFromD } from './icons.js';

const clean = (ctx) => ctx.look.name === 'clean';

const GLYPH = { illustration: 'star', avatar: 'user' };
// Placeholder glyphs on the 24 grid, drawn as plain paths (not icons, so no pack can replace them).
const SHAPES = {
  '3d': 'M12 2l9 5v10l-9 5l-9-5V7zM3 7l9 5l9-5M12 12v10',
  plan: 'M3 3h18v18H3zM3 12h8M11 3v5M15 12v9M15 12h6',
  diagram: 'M3 3h7v5H3zM14 3h7v5h-7zM8.5 16h7v5h-7zM6.5 8v4h11V8M12 12v4',
};
const HEAT = ['soft', 'mid', 'muted', 'mid', 'muted', 'solid', 'soft', 'mid', 'muted'];

function image(b, ctx) {
  const url = resolveImage(b.node.attrs.src, ctx.images);
  if (url) {
    // the picture fills the box (cropped to it), under a square hairline frame (a picture cannot be
    // clipped round without a clipPath); the label is its text alternative
    const box = inset(b, 1);
    return [
      { op: 'rect', ...box, fill: 'faint' },
      { op: 'image', href: url, ...box, alt: label(b.node) || '' },
      { op: 'rect', ...box, stroke: 'line' },
    ];
  }
  const ops = [{ op: 'rect', ...inset(b, 1), r: ctx.look.radius.control, fill: 'faint', stroke: 'line' }];
  // the classic placeholder cross in wire; clean keeps just the picture glyph and caption
  if (!clean(ctx)) ops.push({ op: 'cross', x: b.x + 1, y: b.y + 1, w: b.w - 2, h: b.h - 2, stroke: 'hair' });
  const t = label(b.node);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const ty = b.node.attrs.type;
  if (ty === 'video' && b.h >= 56 && b.w >= 48) {
    ops.push({ op: 'circle', cx, cy: cy - (t ? 9 : 0), r: 14, fill: 'soft', stroke: 'muted' });
    const px = cx - 3;
    const py = cy - (t ? 9 : 0);
    ops.push({ op: 'path', d: `M${px} ${py - 6}L${px + 9} ${py}L${px} ${py + 6}Z`, fill: 'muted' });
  } else if (b.h >= 56 && b.w >= 48 && (ty === 'chart' || ty === 'map' || ty === 'logo')) {
    const y0 = cy + 10 - (t ? 9 : 0);
    const x0 = cx - 12;
    if (ty === 'chart') ops.push(...[0, 1, 2].map((i) => ({ op: 'rect', x: x0 + i * 9, y: y0 - 8 - i * 5, w: 6, h: 8 + i * 5, r: 1, fill: 'muted' })), { op: 'path', d: `M${x0 - 2} ${y0 + 1}h28`, stroke: 'muted', sw: 2 });
    else if (ty === 'map') ops.push({ op: 'path', d: `M${x0} ${y0 - 18}l8 3l8 -3l8 3v18l-8 -3l-8 3l-8 -3zM${x0 + 8} ${y0 - 15}v18M${x0 + 16} ${y0 - 18}v18`, stroke: 'muted', sw: 2 });
    else ops.push({ op: 'rect', x: x0, y: y0 - 22, w: 24, h: 24, r: 7, fill: 'muted' });
  } else if (b.h >= 56 && b.w >= 48 && ty === 'heatmap') {
    const y0 = cy - 12 - (t ? 9 : 0);
    for (let i = 0; i < 9; i++) ops.push({ op: 'rect', x: cx - 12 + (i % 3) * 8.5, y: y0 + Math.floor(i / 3) * 8.5, w: 7, h: 7, r: 1.5, fill: HEAT[i] });
  } else if (b.h >= 56 && b.w >= 48 && Object.prototype.hasOwnProperty.call(SHAPES, ty)) {
    ops.push({ op: 'path', d: pathFromD(SHAPES[ty], cx - 12, cy - 12 - (t ? 9 : 0), 24), stroke: 'muted', sw: 2, cap: true });
  } else if (b.h >= 56 && b.w >= 48) ops.push({ op: 'icon', name: GLYPH[ty] || 'image', x: cx - 12, y: cy - 12 - (t ? 9 : 0), size: 24, tone: 'muted' });
  if (t && b.h >= 40) {
    ops.push(...textBlock([fit(t, FONT.small, b.w - 16, 'bold')], { x: b.x, y: cy + (b.h >= 56 ? 6 : -9), w: b.w, size: FONT.small, lh: LINE.small, weight: 600, tone: 'muted', align: 'center' }));
  }
  if (ty === 'video' && b.h >= (t ? 72 : 24)) ops.push({ op: 'rect', x: b.x + 8, y: b.y + b.h - 8, w: Math.max(0, b.w - 16), h: 2, r: 1, fill: 'hair' }, { op: 'rect', x: b.x + 8, y: b.y + b.h - 8, w: Math.max(0, (b.w - 16) / 3), h: 2, r: 1, fill: 'muted' });
  return ops;
}

function avatar(b) {
  const d = Math.min(b.w, b.h);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const ops = [{ op: 'circle', cx, cy, r: d / 2 - 0.5, fill: 'soft', stroke: 'hair' }];
  const ini = initials(label(b.node));
  if (ini) {
    const size = Math.max(9, Math.round(d * 0.38));
    ops.push({ op: 'text', x: cx, y: cy + size * 0.35, text: ini, size, weight: 600, anchor: 'middle', tone: 'strong' });
  } else {
    const s = Math.round(d * 0.55);
    ops.push({ op: 'icon', name: 'user', x: cx - s / 2, y: cy - s / 2, size: s, tone: 'muted' });
  }
  return ops;
}

function icon(b) {
  const n = b.node;
  const s = Math.max(8, Math.min(b.w, b.h));
  return [{ op: 'icon', name: n.attrs.icon || label(n), x: b.x + (b.w - s) / 2, y: b.y + (b.h - s) / 2, size: s, tone: 'strong' }];
}

function badge(b, ctx) {
  const n = b.node;
  const tone = toneOf(n.attrs.tone);
  const muted = n.flags.includes('muted');
  const ops = [];
  if (muted) ops.push({ op: 'rect', ...inset(b, 1), r: (b.h - 1) / 2, stroke: 'line' });
  else ops.push({ op: 'rect', ...xywh(b), r: b.h / 2, fill: tone && clean(ctx) ? `${tone}Soft` : 'soft' });
  const ink = tone && clean(ctx) && !muted ? tone : muted ? 'muted' : 'strong';
  const t = label(n);
  const ic = n.attrs.icon ? 16 : 0;
  const tw = textWidth(t, FONT.small, 'bold');
  const sx = b.x + Math.max(0, (b.w - tw - ic) / 2);
  if (ic) ops.push({ op: 'icon', name: n.attrs.icon, x: sx - 2, y: b.y + b.h / 2 - 6, size: 12, tone: ink });
  ops.push(...textBlock([t], { x: sx + ic, y: b.y + (b.h - LINE.small) / 2, w: tw, size: FONT.small, lh: LINE.small, weight: 600, tone: ink, align: 'center' }));
  return ops;
}

function list(b, ctx) {
  const ops = [{ op: 'rect', ...inset(b, 1), r: ctx.look.radius.card, stroke: 'line' }];
  const kids = b.children;
  for (let i = 0; i + 1 < kids.length; i++) {
    const y = kids[i].y + kids[i].h;
    ops.push({ op: 'line', x1: b.x + 16, y1: y, x2: b.x + b.w, y2: y, stroke: 'hair' });
  }
  return ops;
}

function tabbarItem(b, ctx) {
  const n = b.node;
  const on = n.flags.includes('selected');
  const tone = on ? (clean(ctx) ? 'accent' : 'ink') : 'muted';
  const cx = b.x + b.w / 2;
  const top = b.y + Math.max(0, (b.h - 40) / 2);
  const ops = [];
  if (n.attrs.icon) ops.push({ op: 'icon', name: n.attrs.icon, x: cx - 11, y: top, size: 22, tone });
  else ops.push({ op: 'circle', cx, cy: top + 11, r: 9, stroke: tone === 'muted' ? 'line' : clean(ctx) ? 'accent' : 'ink', sw: 1.5 });
  ops.push({ op: 'text', x: cx, y: top + 37, text: fit(label(n), 11, b.w - 4), size: 11, weight: on ? 600 : 500, anchor: 'middle', tone });
  return ops;
}

function item(b, ctx, parent) {
  if (parent && parent.kind === 'tabbar') return tabbarItem(b, ctx);
  const n = b.node;
  const ops = [];
  const inList = parent && parent.kind === 'list';
  const fill = clean(ctx) ? 'accentSoft' : 'soft';
  if (n.flags.includes('selected')) {
    if (inList) {
      // stay inside the list's rounded outline: round only the corners the item shares with it
      const kids = parent.children;
      const first = kids[0] === n;
      const last = kids[kids.length - 1] === n;
      const R = ctx.look.radius.card - 1;
      ops.push({ op: 'path', d: roundRect(b.x + 1, b.y + (first ? 1 : 0), b.w - 2, b.h - (first ? 1 : 0) - (last ? 1 : 0), R, { tl: first, tr: first, br: last, bl: last }), fill });
    } else ops.push({ op: 'rect', ...xywh(b), r: ctx.look.radius.control, fill });
  }
  const tone = toneOf(n.attrs.tone);
  if (tone && clean(ctx) && !n.flags.includes('selected')) ops.push({ op: 'rect', x: b.x + 1, y: b.y, w: Math.max(0, b.w - 2), h: b.h, fill: `${tone}Soft` });
  if (tone) ops.push({ op: 'rect', x: b.x + 1, y: b.y + 8, w: 3, h: Math.max(0, b.h - 16), r: 1.5, fill: tone });
  if (b.children.length) return ops;
  const ic = n.attrs.icon ? 32 : 0;
  if (ic) ops.push({ op: 'icon', name: n.attrs.icon, x: b.x + 12, y: b.y + b.h / 2 - 10, size: 20, tone: 'strong' });
  const linked = !!n.link;
  const room = b.w - 24 - ic - (linked ? 24 : 0);
  const mainN = wrapText(label(n), FONT.text, b.w - 24).length;
  const all = b.lines || [];
  const main = all.slice(0, mainN).map((l) => fit(l, FONT.text, room));
  const sub = all.slice(mainN).map((l) => fit(l, FONT.small, room));
  const block = main.length * LINE.text + sub.length * LINE.small;
  const top = b.y + (b.h - block) / 2;
  const muted = n.flags.includes('muted');
  ops.push(...textBlock(main, { x: b.x + 12 + ic, y: top, w: room, size: FONT.text, lh: LINE.text, weight: 500, tone: muted ? 'muted' : 'ink' }));
  ops.push(...textBlock(sub, { x: b.x + 12 + ic, y: top + main.length * LINE.text, w: room, size: FONT.small, lh: LINE.small, tone: 'muted' }));
  if (linked) ops.push({ op: 'icon', name: 'chevron-right', x: b.x + b.w - 28, y: b.y + b.h / 2 - 8, size: 16, tone: 'muted' });
  return ops;
}

function tabs(b) {
  return [{ op: 'line', x1: b.x, y1: b.y + b.h - 0.5, x2: b.x + b.w, y2: b.y + b.h - 0.5, stroke: 'hair' }];
}

function tab(b, ctx) {
  const n = b.node;
  const on = n.flags.includes('selected');
  const ops = [];
  const t = fit(label(n), FONT.text, b.w - 16 - (n.attrs.icon ? 22 : 0), on ? 'bold' : 'normal');
  const tw = textWidth(t, FONT.text, on ? 'bold' : 'normal');
  const ic = n.attrs.icon ? 22 : 0;
  const sx = b.x + (b.w - tw - ic) / 2;
  const own = clean(ctx) && toneOf(n.attrs.tone);
  const tone = own || (on ? (clean(ctx) ? 'accent' : 'ink') : 'muted');
  if (ic) ops.push({ op: 'icon', name: n.attrs.icon, x: sx, y: b.y + b.h / 2 - 8, size: 16, tone });
  ops.push(...textBlock([t], { x: sx + ic, y: b.y + (b.h - LINE.text) / 2, w: tw, size: FONT.text, lh: LINE.text, weight: on ? 600 : 500, tone, align: 'center' }));
  if (on) ops.push({ op: 'rect', x: b.x + 8, y: b.y + b.h - 2, w: Math.max(0, b.w - 16), h: 2, r: 1, fill: clean(ctx) ? 'accent' : 'ink' });
  return ops;
}

function navbar(b) {
  const n = b.node;
  const ops = [{ op: 'line', x1: b.x, y1: b.y + b.h - 0.5, x2: b.x + b.w, y2: b.y + b.h - 0.5, stroke: 'hair' }];
  if (b.children.length) return ops;
  const back = n.flags.includes('back');
  const cy = b.y + b.h / 2;
  if (back) ops.push({ op: 'icon', name: 'chevron-left', x: b.x + 8, y: cy - 12, size: 24, tone: 'ink' });
  const t = fit(label(n), 17, b.w - (back ? 96 : 32), 'bold');
  ops.push(...textBlock([t], { x: b.x, y: cy - 13, w: b.w, size: 17, lh: 26, weight: 600, tone: 'ink', align: 'center' }));
  return ops;
}

function tabbar(b) {
  return [{ op: 'line', x1: b.x, y1: b.y + 0.5, x2: b.x + b.w, y2: b.y + 0.5, stroke: 'hair' }];
}

// A number tile: the name small and muted, the value large, the delta under it in the tone.
function stat(b, ctx) {
  const n = b.node;
  const tone = toneOf(n.attrs.tone);
  const p = toneFrame(tone, ctx, { fill: clean(ctx) ? 'wash' : 'none', stroke: clean(ctx) ? 'hair' : 'line' });
  const ops = [{ op: 'rect', ...inset(b, 1), r: ctx.look.radius.card, fill: p.fill, stroke: p.stroke }];
  const x = b.x + STAT.pad;
  const w = Math.max(0, b.w - 2 * STAT.pad);
  const ic = n.attrs.icon ? 22 : 0;
  let y = b.y + STAT.pad;
  const align = ctx.rtl ? 'end' : 'start';
  if (ic) ops.push({ op: 'icon', name: n.attrs.icon, x: ctx.rtl ? x + w - 16 : x, y: y + 1, size: 16, tone: 'muted' });
  ops.push(...textBlock([fit(label(n), FONT.small, w - ic)], { x: ctx.rtl ? x : x + ic, y, w: w - ic, size: FONT.small, lh: LINE.small, weight: 500, tone: 'muted', align }));
  y += LINE.small + STAT.gap;
  const v = n.labels[1] || '';
  if (v) ops.push(...textBlock([fit(v, STAT.value, w, 'bold')], { x, y, w, size: STAT.value, lh: STAT.valueLine, weight: 700, tone: 'ink', align }));
  y += STAT.valueLine;
  const d = n.attrs.delta;
  if (d) ops.push(...textBlock([fit(d, FONT.small, w)], { x, y, w, size: FONT.small, lh: LINE.small, weight: 600, tone: tone && clean(ctx) ? tone : 'muted', align }));
  return ops;
}

export const DATA_PAINT = { image, avatar, icon, badge, list, item, tabs, tab, navbar, tabbar, stat };
