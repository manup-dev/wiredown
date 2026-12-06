// stat, tr rows in a table, and tone on card, item, tab and text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMock, lintMock, renderScreenSvg, layoutScreen, mockPatch, kindForm, canHold } from '../src/index.js';

const svg = (body, look = 'clean') => {
  const r = parseMock(`@look ${look}\n${body}`);
  assert.equal(r.ok, true);
  return renderScreenSvg(r.mock, 0);
};

test('stat draws its name, value and delta, and lints clean', () => {
  const body = 'stat "Live PUE" "1.21" delta="-0.03" tone=good #pue';
  assert.deepEqual(lintMock(body), []);
  const s = svg(body);
  for (const t of ['Live PUE', '1.21', '-0.03']) assert.ok(s.includes(`>${t}<`), t);
  assert.ok(s.includes('#2f9e44'), 'the tone colours the delta and border in clean');
  assert.ok(!svg(body, 'wire').includes('#2f9e44'), 'wire has no colour');
});

test('stat is taller with a delta', () => {
  const h = (b) => layoutScreen(parseMock(b).mock.screens[0], { w: 390, h: 844 }).root.children[0].h;
  assert.ok(h('stat "A" "1" delta="+1"') > h('stat "A" "1"'));
});

const TABLE = `table cols="System, Signal, Via" #t
  tr "Cooling" "CDU approach" "BMS via edge"
  tr "Power" "UPS load" "Modbus" tone=warn #power`;

test('a table of tr rows draws the header and every cell', () => {
  assert.deepEqual(lintMock(TABLE), []);
  const s = svg(TABLE);
  for (const t of ['System', 'Signal', 'Via', 'Cooling', 'CDU approach', 'BMS via edge', 'Power', 'Modbus']) assert.ok(s.includes(`>${t}<`), t);
  const box = layoutScreen(parseMock(TABLE).mock.screens[0], { w: 390, h: 844 }).root.children[0];
  assert.equal(box.h, 3 * 36, 'header band plus two rows');
  assert.equal(box.children[0].y - box.y, 36, 'the first row starts under the header');
});

test('tr placement and cell count are checked', () => {
  const out = lintMock('stack\n  tr "a" "b"');
  assert.ok(out.some((e) => e.code === 'bad_value' && /tr does not belong/.test(e.message)));
  const many = lintMock('table cols="A, B"\n  tr "1" "2" "3"');
  assert.ok(many.some((e) => /3 cells; the table has 2 columns/.test(e.message)));
  assert.ok(lintMock('table cols="A"\n  tr "1" "2" "3" "4" "5" "6" "7" "8" "9" "10" "11" "12" "13"').some((e) => /takes 12 labels/.test(e.message)));
  assert.equal(canHold('table', 'tr'), true);
  assert.equal(canHold('stack', 'tr'), false);
});

test('mockPatch sets a tr cell by labelIndex and kindForm names the cells', () => {
  const body = `screen s\n  ${TABLE.replace(/\n/g, '\n  ')}`;
  const r = mockPatch(body, { set: 'power', label: 'UPS-A load', labelIndex: 1 });
  assert.equal(r.ok, true, r.message);
  assert.ok(r.body.includes('tr "Power" "UPS-A load" "Modbus" tone=warn #power'));
  assert.equal(mockPatch(body, { set: 'power', label: 'x', labelIndex: 12 }).ok, false);
  const add = mockPatch(body, { add: { into: 't' }, line: 'tr "Fire" "Panel" "Dry contact"' });
  assert.equal(add.ok, true, add.message);
  const f = kindForm('tr');
  assert.equal(f.labels.length, 12);
  assert.equal(f.labels[2].name, 'cell3');
  assert.deepEqual(kindForm('item').labels.map((l) => l.name), ['label', 'detail']);
});

test('tone on card, item, tab and text paints in clean and leaves untoned output alone', () => {
  for (const line of ['card "Theatre 2" tone=bad', 'list\n  item "R07" "29.4" tone=bad', 'tabs\n  tab "Alarms" tone=bad', 'text "Over limit" tone=bad']) {
    assert.deepEqual(lintMock(line), [], line);
    assert.ok(svg(line).includes('#e03131'), line);
    assert.ok(!svg(line.replace(' tone=bad', '')).includes('#e03131'), line);
  }
});

test('a card tone gives a full-ink border in wire', () => {
  const plain = svg('card "A"', 'wire');
  const toned = svg('card "A" tone=warn', 'wire');
  assert.notEqual(plain, toned);
  assert.ok(toned.includes('stroke="currentColor" stroke-opacity=".9"'));
});
