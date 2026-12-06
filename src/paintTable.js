// Paint for tables: a table of placeholder rows (cols= and rows=), or a table of tr rows with
// their own cell text. A table with any other children draws only its outline, as before.
import { FONT, S } from './sizes.js';
import { num, fit, textBlock, topRounded, inset } from './paintKit.js';
import { colsOf } from './leaf.js';
import { toneOf } from './looks.js';

const MAX_ROWS = 200;
const BAR = [0.72, 0.46, 0.6, 0.34, 0.54, 0.4];

// Column i's left edge; under @dir rtl the first column is on the right.
const colX = (b, cw, nc, i, ctx) => b.x + (ctx.rtl ? nc - 1 - i : i) * cw;
const ALIGN = (ctx) => (ctx.rtl ? 'end' : 'start');

const ofRows = (n) => n.children.length > 0 && n.children.every((c) => c.kind === 'tr');

/** Columns of a table: its named columns, or more when a row has more cells (at most 50). */
export function columnCount(table) {
  let n = colsOf(table).length;
  for (const c of table.children) if (c.kind === 'tr') n = Math.max(n, c.labels.length);
  return Math.max(1, Math.min(50, n));
}

function head(b, cols, nc, ctx) {
  const R = ctx.look.radius.card;
  const hr = S.tableRow;
  const cw = b.w / nc;
  const ops = [{ op: 'path', d: topRounded(b.x + 0.5, b.y + 0.5, b.w - 1, hr - 0.5, R - 0.5), fill: 'faint' }];
  for (let i = 0; i < nc; i++) {
    const t = cols[i] ? fit(cols[i], FONT.small, cw - 24, 'bold') : '';
    if (t) ops.push(...textBlock([t], { x: colX(b, cw, nc, i, ctx) + 12, y: b.y, w: cw - 24, size: FONT.small, lh: hr, weight: 600, tone: 'strong', align: ALIGN(ctx) }));
  }
  return ops;
}

function table(b, ctx) {
  const n = b.node;
  const R = ctx.look.radius.card;
  const outline = { op: 'rect', ...inset(b, 1), r: R, stroke: 'line' };
  if (b.children.length) {
    if (!ofRows(n) || !colsOf(n).length) return [outline];
    return [...head(b, colsOf(n), columnCount(n), ctx), outline];
  }
  const cols = colsOf(n);
  const nc = Math.max(1, Math.min(50, cols.length));
  const cw = b.w / nc;
  const hr = S.tableRow;
  const ops = head(b, cols, nc, ctx);
  ops.push(outline);
  const rows = Math.max(0, Math.min(MAX_ROWS, Math.floor(b.h / hr) - 1, Math.round(num(n.attrs.rows, 3))));
  for (let r = 0; r < rows; r++) {
    const y = b.y + hr * (r + 1);
    ops.push({ op: 'line', x1: b.x + 1, y1: y, x2: b.x + b.w - 1, y2: y, stroke: 'hair' });
    for (let i = 0; i < nc; i++) {
      const bw = Math.max(8, (cw - 24) * BAR[(r * 3 + i * 2) % BAR.length]);
      ops.push({ op: 'rect', x: colX(b, cw, nc, i, ctx) + (ctx.rtl ? cw - 12 - bw : 12), y: y + hr / 2 - 4, w: bw, h: 8, r: 4, fill: i === 0 ? 'mid' : 'soft' });
    }
  }
  return ops;
}

// One row: a hairline above it, each cell's text fitted to its column. A tone tints the row
// (clean) and marks its first cell with a bar in the tone (both looks).
function tr(b, ctx, parent) {
  const n = b.node;
  const nc = parent && parent.kind === 'table' ? columnCount(parent) : Math.max(1, n.labels.length);
  const cw = b.w / nc;
  const tone = toneOf(n.attrs.tone);
  const ops = [];
  if (tone && ctx.look.name === 'clean') ops.push({ op: 'rect', x: b.x + 1, y: b.y, w: Math.max(0, b.w - 2), h: b.h, fill: `${tone}Soft` });
  if (tone) ops.push({ op: 'rect', x: ctx.rtl ? b.x + b.w - 4 : b.x + 1, y: b.y + 6, w: 3, h: Math.max(0, b.h - 12), r: 1.5, fill: tone });
  ops.push({ op: 'line', x1: b.x + 1, y1: b.y, x2: b.x + b.w - 1, y2: b.y, stroke: 'hair' });
  for (let i = 0; i < nc && i < n.labels.length; i++) {
    const t = fit(n.labels[i], FONT.small, cw - 24, i === 0 ? 'bold' : 'normal');
    if (t) ops.push(...textBlock([t], { x: colX(b, cw, nc, i, ctx) + 12, y: b.y, w: cw - 24, size: FONT.small, lh: b.h, weight: i === 0 ? 600 : undefined, tone: i === 0 ? 'ink' : 'strong', align: ALIGN(ctx) }));
  }
  return ops;
}

export const TABLE_PAINT = { table, tr };
