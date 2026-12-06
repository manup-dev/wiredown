// Differential fuzz of the image URL checks against the WHATWG URL parser (what a browser loads).
// Every URL the checks accept must be, to the browser, exactly the text they accepted: same href,
// https, no user, no fragment, and under an allowed origin and path. Seeded, so failures repeat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { safeImageUrl, allowImages } from '../src/images-allow.js';
import { resolveImage } from '../src/images.js';
import { serializeScreen } from '../src/index.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];

const SCHEMES = ['https://', 'https://', 'https://', 'HTTPS://', 'HtTpS://', 'http://', 'https:/', 'https:\\\\', ' https://', 'https:// ', '//', 'javascript:', 'data:', 'https:', 'ftp://', 'https\t://', 'https://\n'];
const USERS = ['', '', '', '', 'user@', 'user:pw@', '@', 'cdn.example.com@', '%40@'];
const HOSTS = [
  'cdn.example.com', 'cdn.example.com', 'CDN.Example.COM', 'img.example.com', 'cdn.example.com.evil.net', 'evil.net', 'example.com',
  'cdn.example.com.', '.cdn.example.com', 'cdn..example.com', '127.0.0.1', '0x7f.1', '2130706433', '[::1]', 'localhost',
  'cdn.exämple.com', 'xn--mnchen-3ya.example', 'cdn.example.com\\', 'cdn.example.com%2f', 'a-.example.com', '-a.example.com',
  'cdn.example.com\u0000', 'cdn.example.com\t', 'c dn.example.com', 'cdn.example.co1', 'x.y', `${'a'.repeat(64)}.example.com`,
];
const PORTS = ['', '', '', '', ':8443', ':443', ':0443', ':0', ':65535', ':65536', ':99999', ':', ':80', ':-1', ':8443:1'];
const SEGS = [
  'site', 'site', 'img', 'a.png', 'hero.webp', 'sites', 'site-old', '.', '..', '%2e', '%2E%2e', '.%2e', '%252e%252e', '%2f', '%5c',
  '\\', ' ', '"', "'", '<', '>', '`', '{', '}', '|', '^', '@', '%00', '%zz', '~x', 'a;b=c', 'a,b', 'x!$&+=', '\t', '\n', '\u2028', 'é', '%e9',
];
const TAILS = ['', '', '', '?v=1', '?v=1&w=2', '?a/b?c', '#frag', '?x#y', '?"', "?'", '? ', '?<', '/', '//', '?%2e%2e/'];

// Each part is the first (plain) entry of its list 80% of the time and any entry otherwise, so most
// URLs are near-valid with one or two hostile parts: the cases a checker gets wrong.
const part = (r, list, plain) => (r() < 0.8 ? pick(r, plain) : pick(r, list));
function fuzzUrl(r) {
  const segs = Array.from({ length: Math.floor(r() * 5) }, () => part(r, SEGS, ['site', 'a', 'img', 'hero.webp', 'x-1']));
  return part(r, SCHEMES, ['https://']) + part(r, USERS, ['']) + part(r, HOSTS, ['cdn.example.com', 'img.example.com', 'example.com', 'CDN.Example.COM'])
    + part(r, PORTS, ['', ':8443']) + (segs.length || r() < 0.5 ? '/' : '') + segs.join('/') + part(r, TAILS, ['', '?v=1&w=2']);
}

const PREFIXES = ['https://cdn.example.com/site/', 'https://img.example.com:8443/a/', 'https://example.com/'];
const policy = allowImages(PREFIXES);
const URLS = PREFIXES.map((p) => new URL(p));
const PLAIN = /^[A-Za-z0-9\-._~!$&+,;=:%/?]+$/;

test('every URL the check accepts is, to the browser, exactly that URL', () => {
  const r = rng(20261206);
  let accepted = 0;
  for (let i = 0; i < 40000; i++) {
    const raw = fuzzUrl(r);
    const u = safeImageUrl(raw);
    if (u === null) continue;
    accepted++;
    const why = JSON.stringify(raw);
    let url;
    assert.doesNotThrow(() => { url = new URL(u); }, why);
    assert.equal(url.href, u, `${why}: the browser normalizes it to something else`);
    assert.equal(url.protocol, 'https:', why);
    assert.equal(url.username + url.password + url.hash, '', why);
    assert.ok(PLAIN.test(u.slice(8)), why);
    assert.ok(!/(^|\/)\.\.?(\/|$)|%2e|%2f|%5c/i.test(url.pathname), why);
    assert.ok(/[a-z]/.test(url.hostname.split('.').pop()[0]), `${why}: an IP address`);
  }
  assert.ok(accepted > 8000, `the generator reaches accepted URLs (${accepted})`);
});

test('every URL the prefix policy accepts is under an allowed origin and path, to the browser', () => {
  const r = rng(7);
  let accepted = 0;
  for (let i = 0; i < 40000; i++) {
    const raw = fuzzUrl(r);
    const u = policy(raw);
    assert.equal(resolveImage(raw, policy), u, 'resolveImage agrees with the policy');
    if (u === null) continue;
    accepted++;
    const url = new URL(u);
    assert.equal(url.href, u);
    assert.ok(URLS.some((p) => url.origin === p.origin && url.pathname.startsWith(p.pathname)), `${JSON.stringify(raw)} escaped the allowlist`);
  }
  assert.ok(accepted > 2000, `the generator reaches allowed URLs (${accepted})`);
});

test('a host function returning fuzz is always re-checked, and the serializer writes only the checked URL', () => {
  const r = rng(99);
  const base = { width: 100, height: 100, title: 't', blockIndex: 0, screenId: 'a', look: 'wire', images: true };
  for (let i = 0; i < 5000; i++) {
    const raw = fuzzUrl(r);
    const loose = () => raw; // a careless host: returns whatever it is given
    const u = resolveImage('anything', loose);
    assert.equal(u, safeImageUrl(raw));
    const svg = serializeScreen([{ op: 'image', href: raw, x: 0, y: 0, w: 10, h: 10, alt: raw }], base);
    const tags = svg.match(/<image [^>]*>/g) || [];
    if (u === null) { assert.equal(tags.length, 0, JSON.stringify(raw)); continue; }
    assert.equal(tags.length, 1);
    assert.equal(tags[0].match(/href="([^"]*)"/)[1].replace(/&amp;/g, '&'), u);
    assert.ok(!/[<>"'\\\s]/.test(u));
  }
});

test('data URIs: only small base64 png, jpeg, webp or gif', () => {
  const ok = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  assert.equal(safeImageUrl(ok), ok);
  for (const t of ['jpeg', 'webp', 'gif']) assert.ok(safeImageUrl(`data:image/${t};base64,AAAA`));
  for (const bad of [
    'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/svg+xml,<svg onload=x>', 'data:image/png,rawbytes', 'data:image/png;base64,AA AA',
    'data:image/png;base64,AA"', 'data:image/png;base64,AA==AA', 'data:image/PNG;base64,AAAA', 'DATA:image/png;base64,AAAA',
    'data:image/png;charset=utf-8;base64,AAAA', 'data:text/html;base64,AAAA', 'data:image/png;base64,', `data:image/png;base64,${'A'.repeat(200000)}`,
  ]) assert.equal(safeImageUrl(bad), null, bad.slice(0, 50));
  assert.equal(allowImages(PREFIXES)(ok), null, 'data URIs need { data: true }');
});
