// Kits: element kinds a host adds, the way icon packs add icons. A kit is made and checked by
// defineKit (wiredown/kits, kits-define.js) and branded, so only kits from the same copy of
// wiredown are used. A block names the kits it needs with `@use charts`; under it a word that is
// not a core kind parses as an element of kind 'unknown' marked `kit` (ids, locate, outline and
// patch already know that kind). Layout, paint and lint then ask the loaded kits for it.
//
// A kit's size and paint are host code. Their results are checked here: sizes are clamped, and
// paint may return only plain drawing ops (no groups, no links), whose numbers, tokens and path
// data the serializer checks again like any other op. A kit that throws draws the placeholder.
import { FONT, LINE, S } from './sizes.js';
import { fit, textBlock, textWidth, inset } from './paintKit.js';
import { toneOf } from './looks.js';

const BRAND = new WeakSet();
export const KIT_ID = /^[a-z][a-z0-9-]{0,23}$/;
export const brandKit = (k) => BRAND.add(k) && k;
export const isKit = (k) => k !== null && typeof k === 'object' && BRAND.has(k);

export function kitsFrom(opts) {
  const out = [];
  try {
    const list = opts && opts.kits;
    for (let i = 0; Array.isArray(list) && i < list.length && i < 16; i++) if (isKit(list[i]) && !out.some((q) => q.id === list[i].id)) out.push(list[i]);
  } catch { /* a hostile list loads no kits */ }
  return out;
}

/** `charts@0.1.0,plant@0.1.0` (ids sorted). A host that caches rendered output adds this to its key. */
export const kitsKey = (list) => kitsFrom({ kits: list }).map((k) => `${k.id}@${k.version}`).sort().join(',');

/** The kind spec a kit element resolves to, from the kits the block uses (in @use order), or null. */
export function kitKind(n, kits, use) {
  if (!n || n.kind !== 'unknown' || !n.kit || !Array.isArray(use)) return null;
  for (const id of use) {
    const k = kits.find((q) => q.id === id);
    if (k && Object.prototype.hasOwnProperty.call(k.kinds, n.typed)) return k.kinds[n.typed];
  }
  return null;
}

/** An element of a kit kind on the `under` layer: on a screen, no space, painted beneath the rest. */
export const isUnder = (n, kit) => !!(kit && n.kit && (kitKind(n, kit.kits, kit.use) || {}).layer === 'under');

/** What a kit sees of an element: copies, so it cannot change the parsed block. */
const view = (n) => ({ kind: n.typed, id: n.id, labels: [...n.labels], attrs: { ...n.attrs }, flags: [...n.flags] });
const clamp = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : d);

export function kitHug(spec, n) {
  try { return clamp(spec.hug ? spec.hug(view(n)) : 160, 0, 4000, 160); } catch { return 160; }
}

export function kitHeight(spec, n, w) {
  try { return clamp(spec.size(view(n), w), 0, 2000, S.placeholder); } catch { return S.placeholder; }
}

const DRAW = new Set(['rect', 'circle', 'line', 'path', 'text', 'cross', 'icon']);
const MAX_OPS = 4000;

/** The kit's ops for a box, kept to plain drawing ops; null when the kit failed. */
export function kitPaint(spec, b, ctx) {
  let ops;
  try {
    ops = spec.paint(view(b.node), {
      x: b.x, y: b.y, w: b.w, h: b.h,
      look: ctx.look.name, dark: !!ctx.look.dark, rtl: !!ctx.rtl,
      fit, textWidth, tone: toneOf, FONT, LINE,
      // another element's box on this screen (for lines that join elements), or null
      boxOf: (id) => { const o = ctx.boxes && typeof id === 'string' ? ctx.boxes.get(id) : null; return o ? { x: o.x, y: o.y, w: o.w, h: o.h } : null; },
    });
  } catch { return null; }
  if (!Array.isArray(ops)) return null;
  const out = [];
  for (let i = 0; i < ops.length && out.length < MAX_OPS; i++) {
    const o = ops[i];
    if (o && typeof o === 'object' && DRAW.has(o.op)) out.push({ ...o });
  }
  return out;
}

/** A kit element whose kit is not loaded (or failed): a soft box naming the kind and its label. */
export function kitPlaceholder(b, ctx) {
  const n = b.node;
  const t = n.labels[0] ? `${n.typed}: ${n.labels[0]}` : String(n.typed || '');
  return [
    { op: 'rect', ...inset(b, 1), r: ctx.look.radius.control, fill: 'faint', stroke: 'line', dash: true },
    ...textBlock([fit(t, FONT.small, Math.max(0, b.w - 24), 'bold')], { x: b.x + 12, y: b.y + (Math.min(b.h, 44) - LINE.small) / 2, w: Math.max(0, b.w - 24), size: FONT.small, lh: LINE.small, weight: 600, tone: 'muted' }),
  ];
}
