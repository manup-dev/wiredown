// The plant kinds: equipment symbols, and pipes and wires that join elements by id.
// Plain data, no imports, so any copy of wiredown's defineKit can check them.
//
//   symbol "CHW pump 1" type=pump state=run value="42 Hz" #p1
//   pipe from=chiller1 to=p1 tone=info flow "CHW supply"
//   wire from=ats-a to=ups-1
//
// Pipes and wires are on the `under` layer: written directly on a screen, they take no space and
// are drawn beneath the symbols, routed with right-angle bends between the two elements' boxes.

const TYPES = ['pump', 'valve', 'tank', 'chiller', 'fan', 'generator', 'ups', 'battery', 'breaker', 'rack', 'cdu', 'drycooler'];
const STATES = { run: ['good', 'Running'], standby: ['info', 'Standby'], alarm: ['bad', 'Alarm'], off: ['hint', 'Off'] };
const f = (v) => Math.round(v * 2) / 2;
const GLYPH = 40;

// The glyph of one equipment type in a 40x40 square at (x, y): stroke ops in `ink`.
function glyph(type, x, y, ink) {
  const s = { stroke: ink, sw: 2, cap: true };
  const cx = x + 20;
  const cy = y + 20;
  const P = (pts) => pts.map(([px, py], i) => `${i ? 'L' : 'M'}${f(x + px)} ${f(y + py)}`).join('');
  const box = (bx, by, bw, bh, r = 4) => ({ op: 'rect', x: x + bx, y: y + by, w: bw, h: bh, r, ...s });
  const label = (t) => ({ op: 'text', x: cx, y: cy + 4, text: t, size: 11, weight: 700, anchor: 'middle', tone: ink === 'hint' ? 'hint' : 'ink' });
  switch (type) {
    case 'pump': return [{ op: 'circle', cx, cy, r: 18, ...s }, { op: 'path', d: `${P([[14, 11], [30, 20], [14, 29]])}Z`, ...s }];
    case 'valve': return [{ op: 'path', d: `${P([[4, 12], [36, 32], [36, 12], [4, 32]])}Z`, ...s }, { op: 'path', d: P([[20, 22], [20, 6]]) + P([[13, 6], [27, 6]]), ...s }];
    case 'tank': return [box(9, 2, 22, 36, 7), { op: 'rect', x: x + 10, y: y + 21, w: 20, h: 16, r: 5, fill: 'soft' }];
    case 'chiller': return [box(2, 6, 36, 28), { op: 'path', d: P([[20, 11], [20, 29]]) + P([[12, 15.5], [28, 24.5]]) + P([[12, 24.5], [28, 15.5]]), ...s }];
    case 'fan': return [{ op: 'circle', cx, cy, r: 18, ...s }, { op: 'path', d: `M${cx} ${cy}Q${f(cx + 3)} ${f(cy - 13)} ${f(cx + 10)} ${f(cy - 9)}M${cx} ${cy}Q${f(cx + 9)} ${f(cy + 9)} ${f(cx + 2)} ${f(cy + 13)}M${cx} ${cy}Q${f(cx - 12)} ${f(cy + 4)} ${f(cx - 12)} ${f(cy - 4)}`, ...s }];
    case 'generator': return [{ op: 'circle', cx, cy, r: 18, ...s }, { ...label('G'), size: 16 }];
    case 'ups': return [box(2, 8, 36, 24), label('UPS')];
    case 'battery': return [box(3, 11, 30, 18, 3), { op: 'rect', x: x + 34, y: y + 16, w: 4, h: 8, r: 1, fill: ink }, ...[0, 1, 2].map((i) => ({ op: 'rect', x: x + 7 + i * 8, y: y + 15, w: 6, h: 10, r: 1, fill: ink }))];
    case 'breaker': return [box(4, 4, 32, 32), { op: 'path', d: P([[12, 29], [28, 13]]), ...s }, { op: 'circle', cx: x + 12, cy: y + 29, r: 2.5, fill: ink }, { op: 'circle', cx: x + 28, cy: y + 11, r: 2.5, ...s }];
    case 'rack': return [box(9, 0, 22, 40, 3), { op: 'path', d: [8, 16, 24, 32].map((v) => P([[13, v], [27, v]])).join(''), ...s }];
    case 'cdu': return [box(2, 6, 36, 28), label('CDU')];
    case 'drycooler': return [box(2, 10, 36, 20, 3), { op: 'circle', cx: x + 12, cy, r: 6.5, ...s }, { op: 'circle', cx: x + 28, cy, r: 6.5, ...s }];
    default: return [box(4, 4, 32, 32)];
  }
}

export const symbol = {
  labels: 1,
  attrs: { type: `enum:${TYPES.join('|')}`, state: 'enum:run|standby|alarm|off', value: 'string' },
  flags: [],
  contract: `type=${TYPES.join('|')}, state=run|standby|alarm|off, value="42 Hz". Give it an #id so a pipe or wire can join it.`,
  hug: (el) => Math.max(96, Math.min(180, 16 + 7 * Math.max((el.labels[0] || '').length, 6))),
  size: (el) => 16 + GLYPH + 8 + 18 + (el.attrs.state || el.attrs.value ? 16 : 0) + 12,
  paint(el, api) {
    const clean = api.look === 'clean';
    const st = STATES[el.attrs.state] || null;
    const alarm = el.attrs.state === 'alarm';
    const ink = !st ? 'strong' : el.attrs.state === 'off' ? 'hint' : clean ? st[0] : 'ink';
    const ops = [{
      op: 'rect', x: api.x + 0.5, y: api.y + 0.5, w: Math.max(0, api.w - 1), h: Math.max(0, api.h - 1), r: 10,
      fill: alarm && clean ? 'badSoft' : 'surface', stroke: alarm ? (clean ? 'bad' : 'ink') : clean ? 'hair' : 'line', sw: alarm ? 2 : 1,
    }];
    const gx = f(api.x + (api.w - GLYPH) / 2);
    ops.push(...glyph(el.attrs.type, gx, api.y + 16, ink));
    const ty = api.y + 16 + GLYPH + 8;
    if (el.labels[0]) ops.push({ op: 'text', x: f(api.x + api.w / 2), y: ty + 13, text: api.fit(el.labels[0], 13, api.w - 12, 'bold'), size: 13, weight: 600, anchor: 'middle', tone: 'ink' });
    const sub = [st && st[1], el.attrs.value].filter(Boolean).join(' · ');
    if (sub) ops.push({ op: 'text', x: f(api.x + api.w / 2), y: ty + 30, text: api.fit(sub, 11, api.w - 12), size: 11, weight: alarm ? 700 : 500, anchor: 'middle', tone: alarm && clean ? 'bad' : 'muted' });
    return ops;
  },
};

// The route from box a to box b: out of the side facing b, one or two right-angle bends.
function route(a, b) {
  const acx = a.x + a.w / 2, acy = a.y + a.h / 2, bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
  if (b.x >= a.x + a.w || b.x + b.w <= a.x) {
    const right = b.x >= a.x + a.w;
    const sx = right ? a.x + a.w : a.x;
    const ex = right ? b.x : b.x + b.w;
    // bend close to the target, so the upright run tends to fall in the gap just before it
    const mx = f(ex + (right ? -1 : 1) * Math.min(24, Math.abs(ex - sx) / 2));
    return [[sx, acy], [mx, acy], [mx, bcy], [ex, bcy]];
  }
  const down = b.y >= a.y + a.h;
  const sy = down ? a.y + a.h : a.y;
  const ey = down ? b.y : b.y + b.h;
  const my = f(ey + (down ? -1 : 1) * Math.min(24, Math.abs(ey - sy) / 2));
  return [[acx, sy], [acx, my], [bcx, my], [bcx, ey]];
}

function joiner(width, fallback) {
  return {
    labels: 1,
    attrs: { from: 'ref', to: 'ref', tone: 'enum:good|bad|warn|info' },
    flags: ['flow', 'dashed'],
    layer: 'under',
    contract: `from=id to=id joins two elements on the same screen (write it directly on the screen); tone=info|bad|good|warn, flow draws arrows from from to to, dashed for a return or standby path, an optional label.`,
    size: () => 0,
    paint(el, api) {
      const a = api.boxOf(el.attrs.from);
      const b = api.boxOf(el.attrs.to);
      if (!a || !b) return [];
      const pts = route(a, b).map(([x, y]) => [f(x), f(y)]);
      const tone = api.tone(el.attrs.tone);
      const ink = tone && api.look === 'clean' ? tone : fallback;
      const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
      const ops = [{ op: 'path', d, stroke: ink, sw: width, cap: true, dash: el.flags.includes('dashed') }];
      if (el.flags.includes('flow')) ops.push(...arrows(pts, ink, width));
      if (el.labels[0]) {
        // beside the longest segment (above a level run, right of an upright one), never over the line
        let k = 0;
        for (let i = 1; i + 1 < pts.length; i++) if (seg(pts, i) > seg(pts, k)) k = i;
        const [p, q] = [pts[k], pts[k + 1]];
        const level = p[1] === q[1];
        const x = level ? (p[0] + q[0]) / 2 : p[0] + 6 + width / 2;
        const y = level ? p[1] - 6 - width / 2 : (p[1] + q[1]) / 2 + 4;
        ops.push({ op: 'text', x: f(x), y: f(y), text: api.fit(el.labels[0], 11, level ? Math.max(24, seg(pts, k) - 8) : 160, 'bold'), size: 11, weight: 600, anchor: level ? 'middle' : 'start', tone: 'strong' });
      }
      return ops;
    },
  };
}

const seg = (pts, i) => Math.abs(pts[i + 1][0] - pts[i][0]) + Math.abs(pts[i + 1][1] - pts[i][1]);

// A filled arrowhead in the middle of each segment longer than 24 px, pointing along the route.
function arrows(pts, ink, width) {
  const out = [];
  const s = 4 + width;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const len = Math.abs(x2 - x1) + Math.abs(y2 - y1);
    if (len < 24) continue;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
    const tip = [mx + dx * s / 2, my + dy * s / 2];
    const b1 = [mx - dx * s / 2 - dy * s / 2, my - dy * s / 2 + dx * s / 2];
    const b2 = [mx - dx * s / 2 + dy * s / 2, my - dy * s / 2 - dx * s / 2];
    out.push({ op: 'path', d: `M${f(tip[0])} ${f(tip[1])}L${f(b1[0])} ${f(b1[1])}L${f(b2[0])} ${f(b2[1])}Z`, fill: ink === 'hint' ? 'muted' : ink });
  }
  return out;
}

export const pipe = joiner(4, 'muted');
export const wire = joiner(2, 'strong');
