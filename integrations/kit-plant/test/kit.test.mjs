import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { renderMockBlock, lintMock, isKit, kitsKey } from 'wiredown'
import plant from '../index.js'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

test('plant is a wiredown kit at the package version', () => {
  assert.ok(isKit(plant))
  assert.equal(plant.version, pkg.version)
  assert.equal(kitsKey([plant]), `plant@${pkg.version}`)
})

test('a plant block lints clean and draws through the kit', () => {
  const body = '@use plant\nscreen a "A"\n  pipe from=p1 to=v1 flow\n  row gap=48\n    symbol "Pump 1" type=pump state=run #p1\n    symbol "Valve" type=valve #v1\n'
  assert.deepEqual(lintMock(body, '', { kits: [plant] }), [])
  assert.ok(renderMockBlock(body, '', { kits: [plant] }).includes('>Running<'))
})
