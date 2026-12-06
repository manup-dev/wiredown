// Kits: defineKit, @use, lint and rendering of kit elements, and the charts kit's chart kind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMock, lintMock, renderMockBlock, renderScreenSvg, mockPatch, mockTree, isKit, kitsKey, AI_CONTRACT } from '../src/index.js';
import { defineKit, kitContract } from '../src/kits-define.js';
import { chart } from '../integrations/kit-charts/chart.js';

const charts = defineKit({ id: 'charts', name: 'Charts', version: '0.1.0', kinds: { chart } });
const KITS = { kits: [charts] };
const svg = (body, host = KITS, i = 0) => renderScreenSvg(parseMock(body).mock, i, 0, host);

const LINE = '@use charts\n@look clean\nscreen a "A"\n  chart "R07 inlet" type=line data="24, 25, 27, 29.4, 26" band=18-27 unit="°C" #r07';

test('defineKit brands a kit and refuses a malformed one', () => {
  assert.ok(isKit(charts));
  assert.equal(kitsKey([charts, charts, {}]), 'charts@0.1.0');
  const k = (kinds) => () => defineKit({ id: 'x', name: 'X', version: '1', kinds });
  assert.throws(k({ button: chart }), /not a core kind/);
  assert.throws(k({ cc: { ...chart, attrs: { w: 'number' } } }), /box attribute/);
  assert.throws(k({ cc: { ...chart, attrs: { a: 'colour' } } }), /bad type/);
  assert.throws(k({ cc: { ...chart, paint: 1 } }), /functions/);
  assert.throws(() => defineKit({ id: 'wiredown', name: 'X', version: '1', kinds: { cc: chart } }), /kit id/);
  assert.equal(isKit({ ...charts }), false, 'a copy is not branded');
});

test('under @use an unknown word is a kit element, without a parse warning', () => {
  const r = parseMock(LINE);
  assert.deepEqual(r.warnings, []);
  const n = r.mock.screens[0].root.children[0];
  assert.equal(n.kind, 'unknown');
  assert.equal(n.typed, 'chart');
  assert.equal(n.kit, true);
  assert.deepEqual(r.mock.use, ['charts']);
  assert.ok(parseMock('screen a\n  chart "x"').warnings.some((w) => w.code === 'unknown_kind'), 'without @use it is still unknown');
  assert.ok(lintMock('@use Charts!').some((e) => e.code === 'bad_header'));
});

test('lint checks kit elements against the loaded kit', () => {
  assert.deepEqual(lintMock(LINE, '', KITS), []);
  const missing = lintMock(LINE);
  assert.deepEqual(missing.map((e) => [e.code, e.severity, e.line]), [['kit_missing', 'warning', 1]]);
  const bad = lintMock('@use charts\nchrat "x"\nchart "a" "b" type=pie colour=red fancy\n  text "child"', '', KITS);
  const codes = bad.map((e) => `${e.code}:${e.line}`);
  for (const c of ['unknown_kind:2', 'bad_value:3', 'unknown_attr:3']) assert.ok(codes.includes(c), `${c} in ${codes}`);
  assert.ok(bad.some((e) => /takes 1 label/.test(e.message)));
  assert.ok(bad.some((e) => /cannot have children/.test(e.message)));
  assert.deepEqual(lintMock('@use charts\nchart "x" w=200 h=120 note="why"', '', KITS), [], 'box attributes and notes are fine');
});

test('a loaded kit draws the element; a missing one draws a labelled placeholder', () => {
  const drawn = svg(LINE);
  assert.ok(drawn.includes('>R07 inlet<') && drawn.includes('>26 °C<') && drawn.includes('>29.4<'), 'title, latest value, out-of-band peak');
  assert.ok(drawn.includes('#e03131'), 'the out-of-band dot is in the bad tone');
  const bare = svg(LINE, {});
  assert.ok(bare.includes('>chart: R07 inlet<'));
  assert.ok(!bare.includes('>29.4<'));
  assert.ok(renderMockBlock(LINE, '', KITS).includes('>29.4<'), 'renderMockBlock passes kits through');
  assert.ok(svg(LINE, [/* the 0.2 icons list form */]).includes('>chart: R07 inlet<'));
});

test('every chart type draws in both looks, dark and rtl', () => {
  const rows = [
    'chart "L" type=area data="1,3,2,5" band=2-4',
    'chart "B" type=bar data="Mon:12, Tue:14, Wed:30" band=0-20',
    'chart type=spark data="3,4,6,5,8"',
    'chart "H" type=heat cols=3 data="R01:22, R02:28, R03:15, R04:24" band=18-27',
    'chart "H2" type=heat cols=2 data="1,2,3,4"',
    'chart "Empty" data=""',
  ];
  for (const head of ['@look wire', '@look clean', '@look clean dark\n@dir rtl']) {
    for (const row of rows) {
      const body = `@use charts\n${head}\n${row}`;
      assert.deepEqual(lintMock(body, '', KITS), [], body);
      const s = svg(body);
      assert.ok(s.startsWith('<svg') && !s.includes('NaN'), body);
    }
  }
  const heat = svg('@use charts\n@look clean\nchart "H" type=heat cols=3 data="R01:22, R02:28, R03:15" band=18-27');
  assert.ok(heat.includes('>R02<') && heat.includes('>28<'), 'cells print their name and value');
});

test('a hostile kit is contained: throws, strays and markup draw safely', () => {
  const evil = defineKit({
    id: 'evil', name: 'Evil', version: '1',
    kinds: {
      boom: { labels: 1, size() { throw new Error('x'); }, paint() { throw new Error('x'); } },
      stray: {
        labels: 1, size: () => 1e9, hug: () => -5,
        paint: (el, a) => [
          { op: 'link', target: 'a', ops: [] }, { op: 'group', el: 'x', ops: [{ op: 'rect', x: 0, y: 0, w: 9, h: 9 }] },
          { op: 'text', x: a.x, y: a.y, text: '<script>alert(1)</script>' }, { op: 'path', d: 'M0 0 url(x)' }, { op: 'rect', x: a.x, y: a.y, w: 'NaN', h: 4, fill: 'red' },
        ],
      },
    },
  });
  const s = svg('@use evil\nscreen a\n  boom "Bang"\n  stray "Odd"', { kits: [evil] });
  assert.ok(s.includes('>boom: Bang<'), 'a throwing kit draws the placeholder');
  assert.ok(!s.includes('<script') && s.includes('&lt;script&gt;'));
  assert.ok(!s.includes('<a ') && !s.includes('data-wm-el="x"') && !s.includes('url('));
  assert.ok(!/fill="red"/.test(s));
  const h = parseMock('@use evil\nscreen a\n  stray "Odd"');
  assert.ok(renderScreenSvg(h.mock, 0, 0, { kits: [evil] }).length < 20000, 'the height is clamped');
});

test('variants patch kit elements and mockPatch moves them', () => {
  const body = `${LINE}\n  text "after"\nvariant hot of a "Hot"\n  #r07 data="30, 31, 32"`;
  assert.deepEqual(lintMock(body, '', KITS), []);
  assert.ok(svg(body, KITS, 1).includes('>32 °C<'));
  const moved = mockPatch(body, { move: 'r07', after: 'text-after' });
  assert.equal(moved.ok, true, moved.message);
  const el = mockTree(body).screens[0].elements.find((e) => e.id === 'r07');
  assert.equal(el.typed, 'chart');
});

test('kitContract describes the kinds for an agent; the core contract is unchanged by kits', () => {
  const text = kitContract([charts]);
  assert.match(text, /@use charts/);
  assert.match(text, /chart \(1 label; no children; attrs type data band cols unit\): type=line/);
  assert.equal(kitContract([]), '');
  assert.ok(!AI_CONTRACT.includes('KITS'));
});

test('the MCP server lints, draws and describes with its kits', async () => {
  const { createHandler } = await import('../bin/mcp.js');
  const call = (h, name, args) => h({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }).result.content[0].text;
  const withKit = createHandler({ kits: [charts], log: () => {} });
  const without = createHandler({ log: () => {} });
  assert.match(call(withKit, 'get_wiredown_grammar', {}), /KITS \(write @use charts/);
  assert.doesNotMatch(call(without, 'get_wiredown_grammar', {}), /KITS/);
  assert.match(call(withKit, 'render_wiredown', { source: LINE }), />29\.4</);
  assert.match(call(without, 'lint_wiredown', { source: LINE }), /kit_missing/);
});
