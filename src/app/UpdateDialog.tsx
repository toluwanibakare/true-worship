import { useEffect, useState } from 'react'
import type { UpdateCheckResult } from '../electron.d'

type State =
  | { kind: 'checking' }
  | { kind: 'done'; result: UpdateCheckResult }
  | { kind: 'downloading'; result: UpdateCheckResult; fraction: number }
  | { kind: 'failed'; message: string }
  | { kind: 'launched'; message: string }

async function browserCheck(): Promise<UpdateCheckResult> {
  // Plain browser (no Electron bridge): read the same GitHub release.
  try {
    const response = await fetch(
      'https://api.github.com/repos/toluwanibakare/true-worship/releases/latest',
      { headers: { Accept: 'application/vnd.github+json' } },
    )
    if (!response.ok) {
      return { ok: false, current: 'browser', latest: null, inhouseTest: false,
        error: `GitHub answered ${response.status} while searching for updates, so it is not known whether an update exists.` }
    }
    const release = await response.json()
    const latest = String(release.tag_name ?? '').replace(/^v/i, '')
    const asset = (release.assets ?? []).find((a: { name: string }) =>
      /True-Worship-.*-Setup\.exe$/i.test(a.name))
    return { ok: true, current: 'browser', latest, updateAvailable: Boolean(asset),
      inhouseTest: false, releaseUrl: release.html_url ?? null,
      asset: asset ? { name: asset.name, size: asset.size, url: asset.browser_download_url, digest: asset.digest ?? null } : null }
  } catch {
    return { ok: false, current: 'browser', latest: null, inhouseTest: false,
      error: 'Could not reach GitHub to search for updates. Check your internet connection and try again.' }
  }
}

export function UpdateDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [state, setState] = useState<State>({ kind: 'checking' })

  useEffect(() => {
    if (!open) return
    let live = true
    setState({ kind: 'checking' })
    const run = window.electronAPI?.searchForUpdates
      ? window.electronAPI.searchForUpdates()
      : browserCheck()
    run.then((result) => { if (live) setState({ kind: 'done', result }) })
      .catch(() => { if (live) setState({ kind: 'failed', message: 'Searching for updates failed unexpectedly. Nothing was changed.' }) })
    return () => { live = false }
  }, [open ])

  if (!open) return null

  const install = async (result: UpdateCheckResult) => {
    if (!window.electronAPI?.downloadAndInstallUpdate) {
      if (result.asset) window.open(result.asset.url, '_blank')
      return
    }
    setState({ kind: 'downloading', result, fraction: 0 })
    const off = window.electronAPI.onUpdateProgress((fraction) =>
      setState((s) => (s.kind === 'downloading' ? { ...s, fraction } : s)))
    try {
      const outcome = await window.electronAPI.downloadAndInstallUpdate()
      if (outcome.ok) {
        setState({ kind: 'launched', message: outcome.message ?? 'The installer is open. Follow its steps to finish updating.' })
      } else {
        setState({ kind: 'failed', message: outcome.error ?? 'The update could not be downloaded.' })
      }
    } finally {
      off()
    }
  }

  const result = state.kind === 'done' || state.kind === 'downloading' ? state.result : null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Search for updates">
      <div className="w-full max-w-md rounded-lg bg-white p-5 text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100">
        <h2 className="text-lg font-semibold">Search for updates</h2>
        <div className="mt-3 space-y-3 text-sm">
          {state.kind === 'checking' && <p>Searching GitHub for the latest True Worship release...</p>}
          {state.kind === 'failed' && <p>{state.message}</p>}
          {state.kind === 'launched' && <p>{state.message}</p>}
          {result && !result.ok && <p>{result.error}</p>}
          {result?.ok && (
            <>
              <p>This copy: version {result.current}. Latest release: version {result.latest}.</p>
              {result.inhouseTest && (
                <p className="rounded border border-amber-500 bg-amber-50 p-2 text-amber-900 dark:bg-amber-950 dark:text-amber-100">
                  This is the inhouse test build with every bundled translation.
                  Updating installs the public build, which bundles only KJV and WEB,
                  so the other bundled translations will no longer be inside the app.
                  Bibles you already added stay on this computer. Only update if you
                  are ready to leave the inhouse test build.
                </p>
              )}
              {result.updateAvailable ? (
                <p>
                  Version {result.latest} is available
                  {result.asset ? ` (${result.asset.name}, ${(result.asset.size / 1048576).toFixed(1)} MB)` : ''}.
                  Downloading runs the Setup installer over this copy. Your songs,
                  schedules, settings and added Bibles are kept. The installer is
                  unsigned, so Windows may ask you to confirm before it runs.
                </p>
              ) : (
                <p>You are on the latest release. Nothing to download.</p>
              )}
              {state.kind === 'downloading' && (
                <div>
                  <div className="h-2 overflow-hidden rounded bg-slate-200 dark:bg-slate-700">
                    <div className="h-full bg-sky-600" style={{ width: `${Math.round(state.fraction * 100)}%` }} />
                  </div>
                  <p className="mt-1">Downloading the update... {Math.round(state.fraction * 100)}%</p>
                </div>
              )}
            </>
          )}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800">
            Close
          </button>
          {result?.ok && result.updateAvailable && state.kind === 'done' && (
            <button type="button" onClick={() => void install(result)} className="rounded bg-sky-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-800">
              Download and install update
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
