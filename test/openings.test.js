// 0.3 openings: variants that add content, section bands, @look dark, @accent, @dir rtl, @stamp,
// and the new image placeholders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMock, lintMock, renderScreenSvg, mockTree, elementAtLine, locateElement } from '../src/index.js';

const svgOf = (body, i = 0) => {
  const r = parseMock(body);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  return renderScreenSvg(r.mock, i);
};

const BOOK = `screen demo "Book"
  card "Your details" #form
    input "Email" #email
    button "Book" primary #submit
variant done of demo "Booked"
  #submit hide
  #form tone=good
    text "You're booked." #ok
    link "Back home" -> demo
  #email
    text "We sent an invite"`;

test('a variant adds elements into a container and after a leaf', () => {
  assert.deepEqual(lintMock(BOOK), []);
  const v = parseMock(BOOK).mock.screens[1];
  assert.deepEqual(v.root.children[0].children.map((c) => c.id), ['email', 'text-we-sent-an-invite', 'ok', 'link-back-home']);
  assert.equal(v.root.children[0].attrs.tone, 'good');
  assert.ok(svgOf(BOOK, 1).includes('>You&#39;re booked.<'));
  assert.ok(!svgOf(BOOK, 0).includes('booked.'), 'the base screen is unchanged');
});

test('added elements are named in the variant and found by their line', () => {
  const at = elementAtLine(BOOK, '', 8);
  assert.equal(at.elementId, 'ok');
  assert.equal(at.screenId, 'done');
  assert.equal(locateElement(BOOK, '', 'ok').screenId, 'done');
  assert.equal(locateElement(BOOK, '', 'email', 'done').screenId, 'demo', 'copied elements still name the base');
  const els = mockTree(BOOK).screens[1].elements;
  const ok = els.find((e) => e.id === 'ok');
  assert.equal(ok.line, 8);
  assert.equal(ok.editable, false);
});

test('added elements follow the usual rules', () => {
  assert.ok(lintMock(`${BOOK}\n  #form\n    text "x" #email`).some((e) => e.code === 'duplicate_id'));
  assert.ok(lintMock(`${BOOK}\n  #form\n    link "x" -> nowhere`).some((e) => e.code === 'dangling_link'));
  assert.ok(lintMock(`${BOOK}\n  #form\n    tr "x"`).some((e) => /tr does not belong/.test(e.message)));
  assert.ok(lintMock('screen a\n  text "t" #t\nvariant b of a\n  #t hide\n    text "u"').some((e) => /hidden element/.test(e.message)));
});

test('bg paints a band: full width on a screen child, a panel when nested', () => {
  const top = svgOf('@device 400x300\nstack bg=soft pad=24\n  h1 "Hi"');
  assert.match(top, /<rect x="0.5" y="16" width="399" height="\d+" fill="currentColor" fill-opacity="\.06"\/>/);
  const nested = svgOf('@look clean\nstack\n  row bg=accent\n    text "x"');
  assert.match(nested, /<rect x="16" y="16" width="358" height="22" rx="12" fill="#3b5bdb" fill-opacity="\.12"/);
  assert.ok(lintMock('stack bg=blue').some((e) => e.code === 'bad_value'));
});

test('@look clean dark draws a dark plate with light ink, in both looks', () => {
  for (const look of ['wire', 'clean']) {
    const s = svgOf(`@look ${look} dark\nbutton "Go" primary`);
    assert.match(s, /^<svg [^>]* color="#e9ecef"/);
    assert.ok(s.includes('fill="#1a1d23"/>'));
  }
  const light = svgOf('@look clean\nbutton "Go"');
  assert.ok(!light.includes('color="#e9ecef"') && !light.includes('#1a1d23'));
  const m = parseMock('@look clean dark').mock;
  assert.equal(m.look, 'clean');
  assert.equal(m.dark, true);
  assert.ok(lintMock('@look clean night').some((e) => e.code === 'bad_header'));
});

test('@accent recolours the accent in clean and is ignored in wire', () => {
  const s = svgOf('@look clean\n@accent cyan\nbutton "Go" primary\nlink "More"');
  assert.ok(s.includes('fill="#0c8599"'));
  assert.ok(!s.includes('3b5bdb'), 'no default accent left, not even as a fallback');
  assert.ok(!svgOf('@look wire\n@accent cyan\nbutton "Go" primary').includes('#0c8599'));
  assert.ok(lintMock('@accent chartreuse').some((e) => e.code === 'bad_header' && /cyan/.test(e.message)));
});

test('@dir rtl mirrors boxes and aligns text to the end', () => {
  const body = '@device 400x300\nrow gap=8\n  button "A" #a\n  button "B" #b\nh1 "Title"';
  const ltr = svgOf(body);
  const rtl = svgOf(`@dir rtl\n${body}`);
  const xOf = (s, id) => Number(new RegExp(`data-wm-el="${id}"><rect x="([\\d.]+)"`).exec(s)[1]);
  assert.ok(xOf(ltr, 'a') < xOf(ltr, 'b'));
  assert.ok(xOf(rtl, 'a') > xOf(rtl, 'b'), 'A sits right of B');
  assert.match(rtl, /font-size="28" font-weight="700" text-anchor="end"[^>]*>Title</);
  assert.equal(parseMock('@dir ltr').mock.dir, undefined);
  assert.ok(lintMock('@dir up').some((e) => e.code === 'bad_header'));
});

test('@stamp draws a tag above every screen', () => {
  const body = '@stamp "Concept"\nscreen a\n  text "x"\nscreen b\n  text "y"';
  assert.deepEqual(lintMock(body), []);
  for (const i of [0, 1]) assert.ok(svgOf(body, i).includes('>CONCEPT<'));
  assert.ok(lintMock('@stamp "Far too long for a stamp"').some((e) => e.code === 'bad_header'));
});

test('new image types draw their own glyph', () => {
  const plain = svgOf('image "X"');
  for (const ty of ['3d', 'heatmap', 'plan', 'diagram']) {
    const body = `image "X" type=${ty}`;
    assert.deepEqual(lintMock(body), [], ty);
    assert.notEqual(svgOf(body), plain, ty);
  }
});

test('mockPatch sets the new headers in header order and checks their values', async () => {
  const { mockPatch } = await import('../src/index.js');
  let body = 'screen a\n  text "x"';
  for (const op of [{ header: 'stamp', value: 'Concept' }, { header: 'look', value: 'clean dark' }, { header: 'dir', value: 'rtl' }, { header: 'accent', value: 'cyan' }]) {
    const r = mockPatch(body, op);
    assert.equal(r.ok, true, r.message);
    body = r.body;
  }
  assert.equal(body, '@look clean dark\n@accent cyan\n@dir rtl\n@stamp "Concept"\nscreen a\n  text "x"');
  assert.deepEqual(lintMock(body), []);
  for (const op of [{ header: 'accent', value: 'mauve' }, { header: 'dir', value: 'up' }, { header: 'look', value: 'clean night' }, { header: 'stamp', value: 'x'.repeat(17) }]) {
    assert.equal(mockPatch(body, op).ok, false, JSON.stringify(op));
  }
});

test('@dir rtl puts a table\'s first column on the right', () => {
  const body = '@device 400x300\ntable cols="First, Second"\n  tr "a" "b"';
  const x = (s, t) => Number(new RegExp(`<text x="([\\d.]+)"[^>]*>${t}<`).exec(s)[1]);
  const ltr = svgOf(body);
  const rtl = svgOf(`@dir rtl\n${body}`);
  assert.ok(x(ltr, 'First') < x(ltr, 'Second') && x(ltr, 'a') < x(ltr, 'b'));
  assert.ok(x(rtl, 'First') > x(rtl, 'Second') && x(rtl, 'a') > x(rtl, 'b'));
  assert.equal(svgOf('@dir rtl\ntable cols="A, B" rows=2').includes('<rect'), true);
});
