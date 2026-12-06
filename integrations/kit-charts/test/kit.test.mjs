import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { renderMockBlock, lintMock, isKit, kitsKey } from 'wiredown'
import charts from '../index.js'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

test('charts is a wiredown kit at the package version', () => {
  assert.ok(isKit(charts))
  assert.equal(charts.version, pkg.version)
  assert.equal(kitsKey([charts]), `charts@${pkg.version}`)
})

test('a chart block lints clean and draws through the kit', () => {
  const body = '@use charts\nscreen a "A"\n  chart "T" type=line data="1, 2, 30" band=0-10\n'
  assert.deepEqual(lintMock(body, '', { kits: [charts] }), [])
  const html = renderMockBlock(body, '', { kits: [charts] })
  assert.ok(html.includes('>30<'))
})
