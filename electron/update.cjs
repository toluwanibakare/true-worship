// Update logic shared by the startup check and Help > Search for updates.
// Pure helpers are exported for scripts/test-update.mjs.
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const RELEASES_URL =
  'https://api.github.com/repos/toluwanibakare/true-worship/releases/latest'

function parseVersion(value) {
  const clean = String(value ?? '').trim().replace(/^v/i, '')
  if (!/^\d+(\.\d+){0,3}([-.+].*)?$/.test(clean)) return null
  return clean.split(/[-+]/)[0].split('.').map(Number)
}

// Returns 1 when a is newer than b, -1 when older, 0 when equal, null
// when either version cannot be read. Never guesses.
function compareVersions(a, b) {
  const left = parseVersion(a)
  const right = parseVersion(b)
  if (!left || !right) return null
  const length = Math.max(left.length, right.length)
  for (let i = 0; i < length; i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0)
    if (diff !== 0) return diff > 0 ? 1 : -1
  }
  return 0
}

function pickSetupAsset(release) {
  const assets = Array.isArray(release?.assets) ? release.assets : []
  return (
    assets.find((asset) => /True-Worship-.*-Setup\.exe$/i.test(asset?.name ?? '')) ??
    assets.find((asset) => /setup.*\.exe$/i.test(asset?.name ?? '')) ??
    null
  )
}

function summariseRelease(release, currentVersion, inhouseTest) {
  const latest = String(release?.tag_name ?? '').replace(/^v/i, '')
  const comparison = compareVersions(latest, currentVersion)
  if (comparison === null) {
    return { ok: false, current: currentVersion, latest: latest || null, inhouseTest,
      error: 'The latest release version could not be read, so no update decision was made.' }
  }
  const asset = pickSetupAsset(release)
  return {
    ok: true,
    current: currentVersion,
    latest,
    updateAvailable: comparison > 0,
    inhouseTest,
    releaseUrl: release?.html_url ?? null,
    asset: asset
      ? { name: asset.name, size: Number(asset.size) || 0,
          url: asset.browser_download_url, digest: asset.digest ?? null }
      : null,
  }
}

async function checkForUpdate({ currentVersion, inhouseTest, fetchImpl }) {
  let response
  try {
    response = await fetchImpl(RELEASES_URL, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'True-Worship' },
    })
  } catch (error) {
    return { ok: false, current: currentVersion, latest: null, inhouseTest,
      error: `Could not reach GitHub to search for updates. Check your internet connection and try again. (${error instanceof Error ? error.message : 'network error'})` }
  }
  if (!response.ok) {
    // The unauthenticated API rate-limits shared addresses. Fall back to
    // the releases page redirect, which names the latest tag directly.
    try {
      const page = await fetchImpl(
        'https://github.com/toluwanibakare/true-worship/releases/latest',
        { headers: { 'User-Agent': 'True-Worship' } },
      )
      const tag = /\/releases\/tag\/v?([^/?#]+)/.exec(page.url ?? '')?.[1]
      if (page.ok && tag) {
        const version = decodeURIComponent(tag)
        return summariseRelease({
          tag_name: version,
          html_url: `https://github.com/toluwanibakare/true-worship/releases/tag/v${version}`,
          assets: [{
            name: `True-Worship-${version}-Setup.exe`,
            size: 0,
            browser_download_url: `https://github.com/toluwanibakare/true-worship/releases/download/v${version}/True-Worship-${version}-Setup.exe`,
          }],
        }, currentVersion, inhouseTest)
      }
    } catch {
      // Fall through to the honest error below.
    }
    return { ok: false, current: currentVersion, latest: null, inhouseTest,
      error: `GitHub answered ${response.status} while searching for updates, so it is not known whether an update exists.` }
  }
  return summariseRelease(await response.json(), currentVersion, inhouseTest)
}

// Downloads the Setup exe (the update.exe equivalent), verifies size and
// SHA-256 when GitHub provides a digest, then returns its path. The caller
// launches it; the installer is unsigned, so Windows may warn and the user
// confirms. Installing over the old copy keeps user data.
async function downloadUpdate({ asset, folder, fetchImpl, onProgress }) {
  if (!asset?.url || !/\.exe$/i.test(asset.name ?? '')) {
    return { ok: false, error: 'The latest release has no Windows Setup file to download.' }
  }
  await fs.promises.mkdir(folder, { recursive: true })
  const target = path.join(folder, path.basename(asset.name))
  const partial = `${target}.part`
  let response
  try {
    response = await fetchImpl(asset.url, { headers: { 'User-Agent': 'True-Worship' } })
  } catch (error) {
    return { ok: false, error: `The update download could not start. (${error instanceof Error ? error.message : 'network error'})` }
  }
  if (!response.ok || !response.body) {
    return { ok: false, error: `The update download failed. The server said ${response.status}.` }
  }
  const hash = crypto.createHash('sha256')
  const out = fs.createWriteStream(partial)
  let received = 0
  try {
    for await (const chunk of response.body) {
      const buffer = Buffer.from(chunk)
      hash.update(buffer)
      received += buffer.length
      if (!out.write(buffer)) await new Promise((resolve) => out.once('drain', resolve))
      onProgress?.(asset.size ? Math.min(received / asset.size, 1) : 0)
    }
  } catch (error) {
    out.destroy()
    await fs.promises.rm(partial, { force: true })
    return { ok: false, error: `The update download stopped before it finished. (${error instanceof Error ? error.message : 'network error'})` }
  }
  await new Promise((resolve, reject) => out.end((e) => (e ? reject(e) : resolve())))
  if (asset.size && received !== asset.size) {
    await fs.promises.rm(partial, { force: true })
    return { ok: false, error: `The downloaded update is ${received} bytes, but the release says ${asset.size} bytes. It was deleted and not run.` }
  }
  const expected = String(asset.digest ?? '').replace(/^sha256:/i, '')
  const actual = hash.digest('hex')
  if (expected && expected.toLowerCase() !== actual) {
    await fs.promises.rm(partial, { force: true })
    return { ok: false, error: 'The downloaded update did not match the SHA-256 hash from GitHub. It was deleted and not run.' }
  }
  await fs.promises.rename(partial, target)
  return { ok: true, path: target, bytes: received, sha256: actual, hashVerified: Boolean(expected) }
}

module.exports = { RELEASES_URL, compareVersions, pickSetupAsset, summariseRelease, checkForUpdate, downloadUpdate }
