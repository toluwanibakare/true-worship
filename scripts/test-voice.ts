/**
 * Voice parser smoke tests, run in plain Node (no browser, no test runner).
 *
 *   npx tsc scripts/test-voice.ts src/features/voice/scriptureParser.ts \
 *     --module commonjs --target es2020 --lib es2020,dom \
 *     --esModuleInterop --skipLibCheck --moduleResolution node \
 *     --outDir /tmp/tw-voice-test
 *   node /tmp/tw-voice-test/scripts/test-voice.js
 */
import * as assert from 'node:assert'
import { parseSpoken, referenceOf } from '../src/features/voice/scriptureParser'

function reference(text: string): string {
  const call = parseSpoken(text)
  assert.ok(call && call.kind === 'scripture', `expected a scripture for: ${text}`)
  return referenceOf(call)
}

function command(text: string): string {
  const call = parseSpoken(text)
  assert.ok(call && call.kind === 'command', `expected a command for: ${text}`)
  return call.action
}

assert.equal(reference('John chapter three verse sixteen'), 'John 3:16')
assert.equal(reference('First Corinthians thirteen'), '1 Corinthians 13')
assert.equal(reference('Psalm twenty three'), 'Psalms 23')
assert.equal(reference('Romans 8 28'), 'Romans 8:28')
assert.equal(reference('John 3 16 to 18'), 'John 3:16-18')
assert.equal(reference('John 3 16 and 17'), 'John 3:16-17')
assert.equal(reference('John 11 25 in the NIV'), 'John 11:25')
assert.equal(reference('matching 3 1'), 'Matthew 3:1')

assert.equal(command('next verse'), 'next')
assert.equal(command('go to previous slide'), 'previous')
assert.equal(command('go live'), 'go-live')
assert.equal(command('dismiss'), 'dismiss')
assert.equal(command('pause'), 'pause')
assert.equal(command('resume'), 'resume')

assert.equal(parseSpoken("I'll be back"), null)
assert.equal(parseSpoken('thank you'), null)

console.log('voice parser: ok')
