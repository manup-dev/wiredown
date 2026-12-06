// The `chart` kind: a line, area, bar, sparkline or heat grid drawn from the block's own numbers.
// Plain data, no imports, so it can be checked by any copy of wiredown's defineKit.
//
//   chart "R07 inlet" type=line data="24.1, 25.6, 27.3, 29.4" band=18-27 unit="°C"
//   chart "Data hall" type=heat cols=4 data="R01:22, R02:23, R03:28, R04:24" band=18-27
//   chart "Load" type=bar data="Mon:12, Tue:14, Wed:9"
//   chart type=spark data="3,4,6,5,8"
//
// Colours come from the look's tokens only. A value outside `band` is marked (a ringed dot on a line,
// a bar or cell in the bad or cold tone) and its number is printed, so colour never carries it alone.

const MAX_POINTS = 400;
const TITLE = 22;

/** data="a:1, 2, b:3" -> [{ name, v }], numbers only, at most MAX_POINTS. */
function points(s) {
  const out = [];
  for (const part of String(s || '').split(',')) {
    if (out.length >= MAX_POINTS) break;
    const p = part.trim();
    if (!p) continue;
    const at = p.lastIndexOf(':');
    const v = Number(at >= 0 ? p.slice(at + 1) : p);
    if (Number.isFinite(v)) out.push({ name: at >= 0 ? p.slice(0, at).trim() : '', v });
  }
  return out;
}

/** band="18-27" -> [18, 27], or null. A leading minus is allowed: "-5--1". */
function bandOf(s) {
  const m = /^(-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)$/.exec(String(s || '').trim());
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return a < b ? [a, b] : null;
}

const type = (el) => el.attrs.type || 'line';
const cols = (el) => Math.max(1, Math.min(24, Math.round(Number(el.attrs.cols) || 6)));
const num = (v) => (Math.round(v * 10) / 10).toString();
const f = (v) => Math.round(v * 2) / 2;

// A round step (1, 2 or 5 times a power of ten) that cuts the span into at most 5 parts. A loop, not
// Math.log10, so every engine gets the same numbers.
function niceStep(span) {
  let p = 1;
  while (p * 10 <= span) p *= 10;
  while (p > span && p > 1e-6) p /= 10;
  for (const m of [0.1, 0.2, 0.5, 1, 2, 5, 10]) if (span / (p * m) <= 5) return p * m;
  return p * 10;
}

function cellH(el, w) {
  return Math.max(28, Math.min(56, Math.round((w / cols(el)) * 0.6)));
}

export const chart = {
  labels: 1,
  attrs: {
    type: 'enum:line|area|bar|heat|spark',
    data: 'string',
    band: 'string',
    cols: 'number:1-24',
    unit: 'string',
  },
  flags: [],
  contract: 'type=line|area|bar|heat|spark, data="24, 25.5, 27" or "R07:29.4, R06:27.8" (name:value), band=18-27 marks values outside a range, cols=N for heat, unit="°C". Numbers are illustrative.',
  hug(el) {
    const t = type(el);
    if (t === 'spark') return 120;
    if (t === 'heat') return cols(el) * 48;
    return 240;
  },
  size(el, w) {
    const t = type(el);
    if (t === 'spark') return 32;
    if (t === 'heat') return (el.labels[0] ? TITLE : 0) + Math.ceil(Math.max(1, points(el.attrs.data).length) / cols(el)) * cellH(el, w);
    return 180;
  },
  paint(el, api) {
    const t = type(el);
    const pts = points(el.attrs.data);
    const band = bandOf(el.attrs.band);
    const unit = el.attrs.unit ? ` ${el.attrs.unit}` : '';
    const clean = api.look === 'clean';
    const ops = [];
    let top = api.y;
    if (el.labels[0] && t !== 'spark') {
      const last = pts.length && t !== 'heat' ? `${num(pts[pts.length - 1].v)}${unit}` : '';
      const lw = last ? api.textWidth(last, 13, 'bold') + 8 : 0;
      ops.push({ op: 'text', x: api.x, y: top + 15, text: api.fit(el.labels[0], 13, api.w - lw, 'bold'), size: 13, weight: 600, tone: 'strong' });
      if (last) ops.push({ op: 'text', x: api.x + api.w, y: top + 15, text: last, size: 13, weight: 700, anchor: 'end', tone: 'ink' });
      top += TITLE;
    }
    if (!pts.length) {
      ops.push({ op: 'rect', x: api.x, y: top, w: api.w, h: api.y + api.h - top, r: 8, fill: 'faint', stroke: 'hair', dash: true });
      return ops;
    }
    if (t === 'heat') return ops.concat(heat(el, api, pts, band, top, clean));
    return ops.concat(plot(el, api, pts, band, top, clean, t));
  },
};

// Status of a value against the band: -1 below, 0 inside, 1 above (0 without a band).
const status = (v, band) => (!band ? 0 : v < band[0] ? -1 : v > band[1] ? 1 : 0);

function plot(el, api, pts, band, top, clean, t) {
  const spark = t === 'spark';
  const named = pts.some((p) => p.name);
  const left = spark ? 0 : 34;
  const x0 = api.x + left;
  const w = Math.max(1, api.w - left);
  const y0 = top + (spark ? 2 : 6);
  const h = Math.max(1, api.y + api.h - y0 - (spark ? 2 : named ? 22 : 8));
  let lo = Math.min(...pts.map((p) => p.v));
  let hi = Math.max(...pts.map((p) => p.v));
  if (band) { lo = Math.min(lo, band[0]); hi = Math.max(hi, band[1]); }
  if (t === 'bar') lo = Math.min(lo, 0);
  if (hi === lo) hi = lo + 1;
  const step = niceStep(hi - lo);
  hi = Math.ceil(hi / step - 1e-9) * step;
  lo = Math.floor(lo / step + 1e-9) * step;
  const Y = (v) => f(y0 + h - ((v - lo) / (hi - lo)) * h);
  const ops = [];
  if (!spark) {
    for (const v of [lo, (lo + hi) / 2, hi]) ops.push({ op: 'line', x1: x0, y1: Y(v), x2: x0 + w, y2: Y(v), stroke: 'hair' });
    ops.push({ op: 'text', x: x0 - 6, y: Y(hi) + 4, text: num(hi), size: 11, anchor: 'end', tone: 'muted' });
    ops.push({ op: 'text', x: x0 - 6, y: Y(lo) + 4, text: num(lo), size: 11, anchor: 'end', tone: 'muted' });
  }
  if (band) {
    ops.push({ op: 'rect', x: x0, y: Y(band[1]), w, h: Math.max(0, Y(band[0]) - Y(band[1])), fill: clean ? 'goodSoft' : 'wash' });
    for (const v of band) ops.push({ op: 'line', x1: x0, y1: Y(v), x2: x0 + w, y2: Y(v), stroke: clean ? 'good' : 'hint', dash: true });
  }
  const n = pts.length;
  if (t === 'bar') {
    const slot = w / n;
    const bw = Math.max(2, slot - 2); // a 2px gap between bars
    pts.forEach((p, i) => {
      const x = f(x0 + i * slot + (slot - bw) / 2);
      const yv = Y(p.v);
      const yb = Y(Math.max(lo, 0));
      const r = Math.min(4, bw / 2, Math.abs(yb - yv));
      const out = status(p.v, band) !== 0;
      const d = `M${x} ${yb}V${f(yv + r)}Q${x} ${yv} ${f(x + r)} ${yv}H${f(x + bw - r)}Q${f(x + bw)} ${yv} ${f(x + bw)} ${f(yv + r)}V${yb}Z`;
      ops.push({ op: 'path', d, fill: out ? (clean ? 'bad' : 'ink') : clean ? 'accent' : 'mid' });
      if (out) ops.push({ op: 'text', x: f(x + bw / 2), y: yv - 4, text: num(p.v), size: 11, weight: 600, anchor: 'middle', tone: 'ink' });
    });
  } else {
    const X = (i) => f(x0 + (n === 1 ? w / 2 : (i / (n - 1)) * w));
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(p.v)}`).join('');
    if (t === 'area') ops.push({ op: 'path', d: `${line}L${X(n - 1)} ${f(y0 + h)}L${X(0)} ${f(y0 + h)}Z`, fill: clean ? 'accentSoft' : 'soft' });
    ops.push({ op: 'path', d: line, stroke: clean ? 'accent' : 'ink', sw: 2, cap: true });
    if (!spark) {
      pts.forEach((p, i) => {
        if (status(p.v, band) === 0) return;
        ops.push({ op: 'circle', cx: X(i), cy: Y(p.v), r: 6, fill: 'surface' });
        ops.push({ op: 'circle', cx: X(i), cy: Y(p.v), r: 4, fill: clean ? (status(p.v, band) > 0 ? 'bad' : 'info') : 'ink' });
      });
      const peak = pts.reduce((m, p, i) => (status(p.v, band) !== 0 && (m < 0 || Math.abs(p.v) > Math.abs(pts[m].v)) ? i : m), -1);
      if (peak >= 0) ops.push({ op: 'text', x: X(peak), y: Y(pts[peak].v) - 10, text: num(pts[peak].v), size: 11, weight: 600, anchor: 'middle', tone: 'ink' });
    }
  }
  if (named && !spark) {
    const names = t === 'bar' && w / n >= 36 ? pts.map((p, i) => [i, p.name]) : [[0, pts[0].name], [n - 1, pts[n - 1].name]];
    for (const [i, name] of names) {
      if (!name) continue;
      const cx = t === 'bar' ? x0 + (i + 0.5) * (w / n) : x0 + (n === 1 ? w / 2 : (i / (n - 1)) * w);
      const anchor = t === 'bar' ? 'middle' : i === 0 ? 'start' : 'end';
      ops.push({ op: 'text', x: f(cx), y: f(y0 + h + 16), text: api.fit(name, 11, t === 'bar' ? w / n - 2 : w / 2), size: 11, anchor, tone: 'muted' });
    }
  }
  return ops;
}

// Heat grid: cells in reading order. With a band, status fills (cold, in range, hot); without one,
// a one-ink ramp from light to dark by value. Each cell prints its value (and name when it fits).
const RAMP = ['faint', 'soft', 'mid', 'muted', 'solid'];

function heat(el, api, pts, band, top, clean) {
  const c = cols(el);
  const cw = api.w / c;
  const ch = cellH(el, api.w);
  const lo = Math.min(...pts.map((p) => p.v));
  const hi = Math.max(...pts.map((p) => p.v));
  const ops = [];
  pts.forEach((p, i) => {
    const x = f(api.x + (i % c) * cw + 1);
    const y = f(top + Math.floor(i / c) * ch + 1);
    const w = Math.max(0, cw - 2); // a 2px surface gap between cells
    const h = Math.max(0, ch - 2);
    let fill;
    let ink = 'ink';
    const s = status(p.v, band);
    if (band && clean) {
      fill = s > 0 ? 'bad' : s < 0 ? 'info' : 'goodSoft';
      if (s !== 0) ink = 'onAccent';
    } else {
      const k = hi === lo ? 1 : Math.min(4, Math.floor(((p.v - lo) / (hi - lo)) * 4.999));
      fill = band ? (s > 0 ? 'solid' : s < 0 ? 'mid' : 'faint') : RAMP[k];
      if (fill === 'solid' || fill === 'muted') ink = 'surface';
    }
    ops.push({ op: 'rect', x, y, w, h, r: 4, fill });
    const value = num(p.v);
    if (p.name && h >= 40) {
      ops.push({ op: 'text', x: f(x + w / 2), y: f(y + h / 2 - 3), text: api.fit(p.name, 11, w - 6), size: 11, anchor: 'middle', tone: ink });
      ops.push({ op: 'text', x: f(x + w / 2), y: f(y + h / 2 + 12), text: api.fit(value, 12, w - 6, 'bold'), size: 12, weight: 700, anchor: 'middle', tone: ink });
    } else {
      ops.push({ op: 'text', x: f(x + w / 2), y: f(y + h / 2 + 4), text: api.fit(p.name && w > 64 ? `${p.name} ${value}` : value, 11, w - 6, 'bold'), size: 11, weight: 600, anchor: 'middle', tone: ink });
    }
  });
  return ops;
}
