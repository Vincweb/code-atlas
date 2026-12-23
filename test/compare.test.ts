import assert from 'node:assert/strict'
import { test } from 'node:test'
import { commonFamilies, comparable, compareScores, isPartial, meanOn } from '../src/shared/compare'

test('the same families compare like the two overall scores', () => {
  const compared = compareScores(
    { architecture: 90, 'clean-code': 71 },
    { architecture: 100, 'clean-code': 80 },
  )
  assert.deepEqual(compared, {
    diff: Math.round((90 + 71) / 2) - Math.round((100 + 80) / 2),
    common: ['architecture', 'clean-code'],
    added: [],
    dropped: [],
  })
  assert.equal(compared && isPartial(compared), false)
})

test('a family only one side scored is left out, and named', () => {
  // code-atlas on itself: a baseline of 99 without the AI audits, an analysis of 87 with them.
  const compared = compareScores(
    { architecture: 100, 'clean-code': 98, tooling: 100, ai: 50 },
    { architecture: 100, 'clean-code': 98, tooling: 100 },
  )
  assert.equal(compared?.diff, 0)
  assert.deepEqual(compared?.added, ['ai'])
  assert.deepEqual(compared?.dropped, [])
  assert.equal(compared && isPartial(compared), true)
})

test('a family without a result on one side counts as not scored there', () => {
  const compared = compareScores(
    { architecture: 80, tooling: null },
    { architecture: 90, tooling: 100 },
  )
  assert.equal(compared?.diff, -10)
  assert.deepEqual(compared?.common, ['architecture'])
  assert.deepEqual(compared?.dropped, ['tooling'])
})

test('nothing compares when no family was scored on both sides', () => {
  assert.equal(compareScores({ ai: 50 }, { architecture: 100 }), null)
  assert.equal(compareScores({ architecture: 100 }, {}), null)
})

test('a family in beta stays out of a comparison', () => {
  assert.deepEqual(
    comparable([
      { family: 'architecture', score: 100, beta: false },
      { family: 'database', score: 40, beta: true },
      { family: 'ai', score: null },
    ]),
    { architecture: 100, ai: null },
  )
})

test('a series compares on the families every analysis scored', () => {
  const check = { architecture: 100, 'clean-code': 98, tooling: null }
  const page = { architecture: 100, 'clean-code': 96, tooling: 100, ai: 50 }
  assert.deepEqual(commonFamilies([check, page, page]), ['architecture', 'clean-code'])
  assert.equal(meanOn(page, ['architecture', 'clean-code']), 98)
  // A line written before the families were recorded shares none: nothing compares.
  assert.deepEqual(commonFamilies([check, {}]), [])
  assert.deepEqual(commonFamilies([]), [])
})
