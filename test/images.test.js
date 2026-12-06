// Images by URL: off by default, drawn only under the host's policy, every URL checked twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMock, lintMock, renderScreenSvg, renderMockBlock, serializeScreen } from '../src/index.js';
import { allowImages, safeImageUrl } from '../src/images-allow.js';

const OK = 'https://cdn.example.com/site/hero.webp';
const body = (src) => `screen a "A"\n  image "Hero" type=photo src="${src}" h=200`;
const svg = (src, images) => renderScreenSvg(parseMock(body(src)).mock, 0, 0, images === undefined ? {} : { images });
const policy = allowImages(['https://cdn.example.com/site/']);

test('safeImageUrl keeps plain https and small data images, and lowercases the host', () => {
  assert.equal(safeImageUrl(OK), OK);
  assert.equal(safeImageUrl('HTTPS://CDN.Example.com/site/A.png?v=2'), 'https://cdn.example.com/site/A.png?v=2');
  assert.equal(safeImageUrl('https://cdn.example.com:8443/a.png'), 'https://cdn.example.com:8443/a.png');
  assert.equal(safeImageUrl('https://cdn.example.com?v=1'), 'https://cdn.example.com/?v=1', 'the path starts with /, as a browser writes it');
  assert.equal(safeImageUrl('https://xn--mnchen-3ya.example/a.png'), 'https://xn--mnchen-3ya.example/a.png', 'punycode hosts are plain ascii');
  assert.ok(safeImageUrl('data:image/png;base64,iVBORw0KGgo='));
});

test('safeImageUrl refuses other schemes and anything malformed', () => {
  for (const u of [
    'http://cdn.example.com/a.png', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'file:///etc/passwd', 'blob:https://x.com/1',
    '//cdn.example.com/a.png', 'ftp://cdn.example.com/a.png', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:text/html;base64,PGI+',
    'https://user:pw@cdn.example.com/a.png', 'https://user@cdn.example.com/a.png', 'https://cdn.example.com\\@evil.net/a.png',
    'https://cdn.example.com/site/../private/a.png', 'https://cdn.example.com/site/%2e%2e/a.png', 'https://cdn.example.com/site%2fa.png',
    'https://cdn.example.com/a b.png', 'https://cdn.example.com/a.png"onload="x', "https://cdn.example.com/a.png'", 'https://cdn.example.com/a\n.png',
    'https://cdn.example.com/<script>', 'https://localhost/a.png', 'https://127.0.0.1/a.png', 'https://0x7f.1/a.png',
    'https://cdn.example.com:443/a.png', 'https://cdn.example.com:0443/a.png', 'https://cdn.example.com:99999/a.png', 'https://cdn.example.com:0/a',
    'https://cdn.example.com./a.png', 'https://cdn.example.com/a.png#frag', 'https://cdn.exämple.com/a.png', '\thttps://cdn.example.com/a.png', 'https://-bad.com/a.png', `https://cdn.example.com/${'a'.repeat(1100)}`,
    `data:image/png;base64,${'A'.repeat(200001)}`, 42, null, undefined, {},
  ]) assert.equal(safeImageUrl(u), null, String(u).slice(0, 60));
});

test('allowImages matches whole origins and path prefixes only', () => {
  assert.equal(policy(OK), OK);
  assert.equal(policy('https://CDN.EXAMPLE.COM/site/a.png'), 'https://cdn.example.com/site/a.png');
  for (const u of [
    'https://cdn.example.com.evil.net/site/a.png', 'https://cdn.example.com/sites/a.png', 'https://cdn.example.com/other/a.png',
    'https://cdn.example.com:444/site/a.png', 'https://evil.net/https://cdn.example.com/site/a.png', 'https://cdn.example.com/site/../x.png',
    'data:image/png;base64,iVBORw0KGgo=',
  ]) assert.equal(policy(u), null, u);
  assert.ok(allowImages([], { data: true })('data:image/png;base64,iVBORw0KGgo='));
  // an origin alone means its root, still matched whole
  const root = allowImages(['https://cdn.example.com']);
  assert.equal(root('https://cdn.example.com/a.png'), 'https://cdn.example.com/a.png');
  assert.equal(root('https://cdn.example.com.evil.net/a.png'), null);
  for (const bad of [['https://cdn.example.com:443/'], ['https://127.0.0.1/'], ['http://cdn.example.com/'], ['https://cdn.example.com/a?x/'], ['data:image/png;base64,AA=/'], [7], 'x'])
    assert.throws(() => allowImages(bad), TypeError);
});

test('without a policy, an image with src draws the placeholder exactly as before, and lint says why', () => {
  const plain = renderScreenSvg(parseMock('screen a "A"\n  image "Hero" type=photo h=200').mock, 0, 0);
  assert.equal(svg(OK), plain);
  assert.ok(!svg(OK).includes('<image'));
  assert.deepEqual(lintMock(body(OK)).map((p) => [p.code, p.severity]), [['image_blocked', 'warning']]);
});

test('under the policy the image is drawn, cropped to its box, with its label as the text alternative', () => {
  const s = svg(OK, policy);
  const m = [...s.matchAll(/<image href="([^"]*)" x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" preserveAspectRatio="xMidYMid slice"><title>Hero<\/title><\/image>/g)];
  assert.equal(m.length, 1);
  assert.equal(m[0][1], OK);
  assert.deepEqual(lintMock(body(OK), '', { images: policy }), []);
  assert.ok(renderMockBlock(body(OK), '', { images: policy }).includes(`href="${OK}"`));
  assert.ok(!svg('https://evil.net/a.png', policy).includes('<image'));
  assert.equal(lintMock(body('https://evil.net/a.png'), '', { images: policy })[0].code, 'image_blocked');
});

test('a host function that returns something unsafe, or throws, draws no image', () => {
  for (const f of [() => 'javascript:alert(1)', () => 'http://x.com/a.png', () => ({ toString: () => OK }), () => { throw new Error('x'); }, 'not a function']) {
    const s = svg(OK, f);
    assert.ok(s.startsWith('<svg') && !s.includes('<image'), String(f));
  }
});

test('the serializer draws image ops only when told the host allows images, and checks the URL again', () => {
  const op = { op: 'image', href: OK, x: 0, y: 0, w: 10, h: 10, alt: 'x' };
  const base = { width: 100, height: 100, title: 't', blockIndex: 0, screenId: 'a', look: 'wire' };
  assert.ok(!serializeScreen([op], base).includes('<image'));
  assert.ok(serializeScreen([op], { ...base, images: true }).includes('<image'));
  assert.ok(!serializeScreen([{ ...op, href: 'javascript:alert(1)' }], { ...base, images: true }).includes('<image'));
});
