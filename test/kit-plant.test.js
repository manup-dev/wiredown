// The plant kit, and the kit features it needs: the under layer and ref attributes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMock, lintMock, renderScreenSvg, layoutScreen } from '../src/index.js';
import { defineKit } from '../src/kits-define.js';
import { symbol, pipe, wire } from '../integrations/kit-plant/plant.js';

const plant = defineKit({ id: 'plant', name: 'Plant', version: '0.1.0', kinds: { symbol, pipe, wire } });
const KITS = { kits: [plant] };
const svg = (body, host = KITS) => renderScreenSvg(parseMock(body).mock, 0, 0, host);

const BODY = `@use plant
@look clean
@device 600x400 fit
screen a "A"
  pipe from=p1 to=v1 tone=info flow "CHW"
  h2 "Plant"
  row gap=64
    symbol "Pump 1" type=pump state=run value="42 Hz" #p1
    symbol "Valve" type=valve state=alarm #v1`;

test('a plant block lints clean and draws symbols with their state written out', () => {
  assert.deepEqual(lintMock(BODY, '', KITS), []);
  const s = svg(BODY);
  assert.ok(s.includes('>Running · 42 Hz<') && s.includes('>Alarm<'));
  assert.ok(s.includes('#e03131'), 'the alarm is in the bad tone');
});

test('a pipe takes no space, paints first, and joins the two boxes', () => {
  const r = parseMock(BODY);
  const kit = { kits: [plant], use: r.mock.use };
  const lay = layoutScreen(r.mock.screens[0], r.mock.device, kit);
  const [under, h2] = lay.root.children;
  assert.equal(under.node.typed, 'pipe');
  assert.equal(under.w, 600, 'the whole screen');
  assert.equal(h2.y, 16, 'the heading starts at the top: the pipe took no space');
  const s = svg(BODY);
  const pipeAt = s.indexOf('data-wm-el="pipe-chw"');
  assert.ok(pipeAt > 0 && pipeAt < s.indexOf('data-wm-el="p1"'), 'drawn beneath the symbols');
  const p1 = lay.root.children[2].children[0];
  const d = /data-wm-el="pipe-chw"><path d="M([\d.]+) ([\d.]+)L/.exec(s);
  assert.equal(Number(d[1]), p1.x + p1.w, 'leaves from the right edge of the pump');
  assert.ok(s.includes('>CHW<'));
});

test('refs and the layer are checked by lint', () => {
  const dangling = lintMock(BODY.replace('to=v1', 'to=nowhere'), '', KITS);
  assert.deepEqual(dangling.map((e) => [e.code, e.severity]), [['dangling_ref', 'warning']]);
  assert.ok(svg(BODY.replace('to=v1', 'to=nowhere')).startsWith('<svg'), 'a dangling pipe draws nothing, safely');
  const nested = lintMock(BODY.replace('  pipe from=p1', '  stack\n    pipe from=p1'), '', KITS);
  assert.ok(nested.some((e) => /goes directly on a screen/.test(e.message)));
});

test('without the kit, pipes and symbols draw as placeholders in the flow', () => {
  const s = svg(BODY, {});
  assert.ok(s.includes('>pipe: CHW<') && s.includes('>symbol: Pump 1<'));
  assert.deepEqual(lintMock(BODY).map((e) => e.code), ['kit_missing']);
});

test('every symbol type and state draws in both looks, dark and rtl', () => {
  const types = ['pump', 'valve', 'tank', 'chiller', 'fan', 'generator', 'ups', 'battery', 'breaker', 'rack', 'cdu', 'drycooler'];
  for (const head of ['@look wire', '@look clean', '@look clean dark\n@dir rtl']) {
    const rows = types.map((t, i) => `    symbol "${t}" type=${t} state=${['run', 'standby', 'alarm', 'off'][i % 4]} #s${i}`).join('\n');
    const body = `@use plant\n${head}\n@device 1400x400 fit\nscreen a\n  wire from=s0 to=s5 flow dashed "Feed"\n  pipe from=s1 to=s7 tone=bad\n  grid cols=6 gap=24\n${rows}`;
    assert.deepEqual(lintMock(body, '', KITS), [], head);
    const s = svg(body);
    assert.ok(s.startsWith('<svg') && !s.includes('NaN'), head);
  }
});
