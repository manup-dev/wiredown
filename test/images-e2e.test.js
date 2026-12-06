// Images by URL through every path: renderers, markdown-it, animation, variants, patch, lint,
// exports, the CLI and the MCP server. The rule everywhere: no policy, no picture; under a policy,
// only the allowed address, drawn in the element's box.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseMock, lintMock, renderScreenSvg, renderMockBlock, renderMockHtml, wiredownPlugin, mockPatch, layoutScreen, locateElement,
} from '../src/index.js';
import { renderFlowAnimation, toHTML, toOpenUI } from '../src/export/index.js';
import { allowImages } from '../src/images-allow.js';

const OK = 'https://cdn.example.com/site/hero.webp';
const OTHER = 'https://cdn.example.com/site/team.jpg?w=800&q=80';
const policy = allowImages(['https://cdn.example.com/site/']);
const IMG = /<image href="([^"]*)" x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)" preserveAspectRatio="xMidYMid slice">(?:<title>([^<]*)<\/title>)?<\/image>/g;
const images = (svg) => [...svg.matchAll(IMG)].map((m) => ({ href: m[1].replace(/&amp;/g, '&'), x: +m[2], y: +m[3], w: +m[4], h: +m[5], alt: m[6] }));
const svgOf = (body, i = 0, host = { images: policy }) => renderScreenSvg(parseMock(body).mock, i, 0, host);

const PAGE = `@look clean
@device 800x600 fit
screen home "Home"
  row gap=16 pad=16
    image "Hero" type=photo src="${OK}" ratio=16:9 #hero
    card "Team" pad=12
      image "Team photo" src="${OTHER}" h=120 #team
      image "Blocked" src="https://evil.net/x.png" h=60 #bad
  button "Open" -> modal
screen modal "Modal"
  modal "Details"
    image "In a modal" src="${OK}" h=80`;

test('each allowed image is drawn exactly in its laid-out box, the blocked one is not', () => {
  const r = parseMock(PAGE);
  const lay = layoutScreen(r.mock.screens[0], r.mock.device);
  const boxes = new Map();
  const walk = (b) => { if (b.node.id) boxes.set(b.node.id, b); b.children.forEach(walk); };
  walk(lay.root);
  const got = images(svgOf(PAGE));
  assert.deepEqual(got.map((g) => g.href), [OK, OTHER]);
  for (const [g, id] of [[got[0], 'hero'], [got[1], 'team']]) {
    const b = boxes.get(id);
    assert.deepEqual([g.x, g.y, g.w, g.h], [b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1], id); // inside the hairline
  }
  assert.deepEqual(got.map((g) => g.alt), ['Hero', 'Team photo']);
  assert.ok(svgOf(PAGE).includes('>Blocked<'), 'the blocked image keeps its placeholder caption');
  assert.equal(images(svgOf(PAGE, 1)).length, 1, 'inside a modal (under the dimmed screen) too');
});

test('the same block draws no image at all without a policy, in every look, dark and rtl', () => {
  for (const head of ['@look wire', '@look clean', '@look clean dark\n@accent teal', '@look wire\n@dir rtl']) {
    const body = PAGE.replace('@look clean', head);
    for (let i = 0; i < 2; i++) {
      assert.ok(!svgOf(body, i, {}).includes('<image'), head);
      assert.ok(!svgOf(body, i, [] /* the 0.2 icons form */).includes('<image'), head);
      assert.equal(images(svgOf(body, i)).length, i ? 1 : 2, head);
    }
  }
});

test('rtl mirrors the image box with the layout', () => {
  const ltr = images(svgOf(PAGE))[0];
  const rtl = images(svgOf(PAGE.replace('@look clean', '@look clean\n@dir rtl')))[0];
  assert.equal(rtl.w, ltr.w);
  assert.equal(rtl.x, 800 - ltr.x - ltr.w);
});

test('every renderer takes the policy: html figure, block, markdown-it, animation', () => {
  const r = parseMock(PAGE);
  assert.equal(images(renderMockHtml(r.mock, { images: policy })).length, 3);
  assert.equal(images(renderMockHtml(r.mock)).length, 0);
  assert.equal(images(renderMockBlock(PAGE, '', { images: policy })).length, 3);
  assert.equal(images(renderMockBlock(PAGE, '')).length, 0);
  const md = { renderer: { rules: { fence: () => '' } } };
  wiredownPlugin(md, { images: policy });
  const tok = [{ info: 'wiredown', content: PAGE }];
  assert.equal(images(md.renderer.rules.fence(tok, 0, {}, {}, {})).length, 3);
  const plain = { renderer: { rules: { fence: () => '' } } };
  wiredownPlugin(plain);
  assert.equal(images(plain.renderer.rules.fence(tok, 0, {}, {}, {})).length, 0);
  const anim = renderFlowAnimation(PAGE, '', { images: policy });
  assert.ok(images(anim).length >= 2 && !renderFlowAnimation(PAGE, '').includes('<image'));
});

test('variants: a patched src, added content and hidden images follow the policy', () => {
  const body = `screen a "A"\n  image "Hero" src="${OK}" h=100 #hero\nvariant b of a "B"\n  #hero src="https://evil.net/x.png"\nvariant c of a "C"\n  #hero src="${OTHER}"\nvariant d of a "D"\n  #hero hide\nvariant e of a "E"\n  #hero\n    image "Added" src="${OTHER}" h=40`;
  const r = parseMock(body);
  assert.ok(r.ok, JSON.stringify(r.errors));
  const at = (i) => images(renderScreenSvg(r.mock, i, 0, { images: policy })).map((g) => g.href);
  assert.deepEqual(at(0), [OK]);
  assert.deepEqual(at(1), [], 'a variant cannot point the image elsewhere');
  assert.deepEqual(at(2), [OTHER]);
  assert.deepEqual(at(3), []);
  assert.deepEqual(lintMock(body, '', { images: policy }).map((p) => p.code), ['image_blocked'], 'only variant b');
});

test('editing: mockPatch sets src safely and lint follows', () => {
  const body = 'screen a "A"\n  image "Hero" h=100 #hero';
  for (const v of [OK, 'https://evil.net/x.png', 'javascript:alert(1)', 'x" onload="y', 'a\nb']) {
    const p = mockPatch(body, { set: 'hero', attrs: { src: v } });
    if (!p.ok) { assert.ok(/\n/.test(v), `refused only for a line break: ${v}`); continue; }
    assert.ok(parseMock(p.body).ok);
    const got = images(svgOf(p.body)).map((g) => g.href);
    assert.deepEqual(got, v === OK ? [OK] : [], v);
    assert.equal(lintMock(p.body, '', { images: policy }).length, v === OK ? 0 : 1, v);
  }
  const p = mockPatch(`screen a "A"\n  image "Hero" src="${OK}" h=100 #hero`, { set: 'hero', attrs: { src: null } });
  assert.ok(p.ok && !p.body.includes('src='), 'src can be removed');
  assert.equal(locateElement(PAGE, '', 'hero').line, 5, 'locate is unaffected');
});

test('lint: src only on images, an empty src, and the warning names the reason', () => {
  assert.deepEqual(lintMock(`screen a\n  avatar "A" src="${OK}"`, '', { images: policy }).map((p) => p.code), ['unknown_attr']);
  assert.ok(!svgOf(`screen a\n  avatar "A" src="${OK}"`).includes('<image'));
  assert.deepEqual(lintMock('screen a\n  image "A" src=""', '', { images: policy }).map((p) => p.code), ['image_blocked']);
  const [off] = lintMock(`screen a\n  image "A" src="${OK}"`);
  assert.match(off.message, /does not allow images/);
  const [no] = lintMock('screen a\n  image "A" src="https://evil.net/a.png"', '', { images: policy });
  assert.match(no.message, /not allowed here/);
  assert.equal(no.severity, 'warning');
});

test('the policy sees the src exactly as written, once per drawn image; hostile options are ignored', () => {
  const seen = [];
  renderScreenSvg(parseMock(`screen a\n  image "A" src="${OK}"\n  image "B" src="  odd  "`).mock, 0, 0, { images: (s) => { seen.push(s); return s; } });
  assert.deepEqual(seen, [OK, '  odd  ']);
  const hostile = { get images() { throw new Error('boom'); } };
  assert.ok(renderScreenSvg(parseMock(PAGE).mock, 0, 0, hostile).startsWith('<svg'));
  assert.ok(Array.isArray(lintMock(PAGE, '', hostile)));
  assert.equal(svgOf(PAGE), svgOf(PAGE), 'deterministic');
});

test('exports never carry the address: starter code stays a placeholder', () => {
  const r = parseMock(PAGE);
  for (const out of [toHTML(PAGE), toOpenUI(PAGE)]) {
    const text = JSON.stringify(out);
    assert.ok(!text.includes('cdn.example.com') && !text.includes('evil.net'));
  }
});

const bin = fileURLToPath(new URL('../bin/wiredown.js', import.meta.url));
const run = (args, opts = {}) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', ...opts });

test('cli: --allow-images on lint, render (svg and html) and animate; a bad prefix is a usage error', () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'wm-img-')));
  const file = join(dir, 'page.wiredown');
  writeFileSync(file, PAGE);
  const allow = ['--allow-images', 'https://cdn.example.com/site/'];
  assert.equal(run(['lint', file]).status, 0, 'warnings only');
  assert.match(run(['lint', file, '--json']).stdout, /image_blocked/);
  assert.equal(JSON.parse(run(['lint', file, '--json', ...allow]).stdout).length, 1, 'only the evil.net image');
  run(['render', file, '--out', dir, ...allow]);
  assert.equal(images(readFileSync(join(dir, 'page-home.svg'), 'utf8')).length, 2);
  run(['render', file, '--out', dir]);
  assert.equal(images(readFileSync(join(dir, 'page-home.svg'), 'utf8')).length, 0);
  run(['render', file, '--out', dir, '--format', 'html', ...allow, '--allow-images', 'https://img.example.com/']);
  assert.equal(images(readFileSync(join(dir, 'page.html'), 'utf8')).length, 3);
  run(['animate', file, '--out', join(dir, 'flow.svg'), ...allow]);
  assert.ok(images(readFileSync(join(dir, 'flow.svg'), 'utf8')).length >= 2);
  for (const bad of ['http://cdn.example.com/', 'https://127.0.0.1/', 'javascript:alert(1)', 'https://cdn.example.com/a?b/']) {
    const r = run(['render', file, '--out', dir, '--allow-images', bad]);
    assert.equal(r.status, 2, bad);
    assert.match(r.stderr, /--allow-images/);
  }
});

test('mcp: the server started with --allow-images renders and lints under it', () => {
  const INIT = { jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } };
  const call = (id, name, args) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const session = (args) => {
    const input = [INIT, call(1, 'render_wiredown', { source: PAGE }), call(2, 'lint_wiredown', { source: PAGE })].map((m) => JSON.stringify(m)).join('\n') + '\n';
    const r = spawnSync(process.execPath, [bin, 'mcp', ...args], { input, encoding: 'utf8', cwd: realpathSync(mkdtempSync(join(tmpdir(), 'wm-mcp-'))) });
    const byId = new Map(r.stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((l) => [l.id, l]));
    return [1, 2].map((id) => byId.get(id).result.content.map((c) => c.text).join('\n'));
  };
  const [on, onLint] = session(['--allow-images', 'https://cdn.example.com/site/']);
  assert.equal(images(on).length, 3);
  assert.equal((onLint.match(/warning image_blocked/g) || []).length, 1);
  const [off, offLint] = session([]);
  assert.equal(images(off).length, 0);
  assert.equal((offLint.match(/warning image_blocked/g) || []).length, 4, 'all four images with src');
});
