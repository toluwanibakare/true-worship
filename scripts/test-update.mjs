import assert from 'node:assert'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { compareVersions, summariseRelease, checkForUpdate } = require('../electron/update.cjs')

assert.equal(compareVersions('0.19.2', '0.19.1'), 1, 'newer')
assert.equal(compareVersions('v0.19.1', '0.19.1'), 0, 'equal')
assert.equal(compareVersions('0.19.0', '0.19.1'), -1, 'older')
assert.equal(compareVersions('0.20', '0.19.9'), 1, 'minor wins')
assert.equal(compareVersions('not-a-version', '0.19.1'), null, 'unreadable')
assert.equal(compareVersions('0.19.1', ''), null, 'empty current')

const release = { tag_name: 'v0.20.0', html_url: 'https://example.invalid/r', assets: [
  { name: 'notes.txt', size: 1, browser_download_url: 'https://example.invalid/n' },
  { name: 'True-Worship-0.20.0-Setup.exe', size: 123, browser_download_url: 'https://example.invalid/s', digest: 'sha256:abc' },
] }
const summary = summariseRelease(release, '0.19.1', true)
assert.equal(summary.updateAvailable, true)
assert.equal(summary.asset.name, 'True-Worship-0.20.0-Setup.exe')
assert.equal(summary.inhouseTest, true)
assert.equal(summariseRelease(release, '0.20.0', false).updateAvailable, false)

const offline = await checkForUpdate({ currentVersion: '0.19.1', inhouseTest: false,
  fetchImpl: async () => { throw new Error('offline') } })
assert.equal(offline.ok, false)
assert.match(offline.error, /Could not reach GitHub/)
const refused = await checkForUpdate({ currentVersion: '0.19.1', inhouseTest: false,
  fetchImpl: async () => ({ ok: false, status: 403 }) })
assert.equal(refused.ok, false)
assert.match(refused.error, /not known whether an update exists/)
console.log('update logic tests passed: newer, equal, older, unreadable, asset pick, offline, refused')
