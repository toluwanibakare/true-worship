import { useEffect, useMemo, useRef, useState } from 'react'
import type { Song } from '../../shared/lib/types'
import { buildSongIndex, matchPhrase, nextVerse } from './songMatcher'
import { parseSpoken, referenceOf, type ScriptureCall } from './scriptureParser'
import { useVoiceListener, type VoiceSensitivity } from './useVoiceListener'
import { VoiceSettingsModal } from './VoiceSettingsModal'

/**
 * Feature: voice — the listening bar.
 * Shown under the toolbar while the app is listening. It says what it
 * heard and what it understood. In Auto it acts straight away (a
 * scripture goes live, "next verse" steps on); in Manual it holds the
 * match with Go Live and Dismiss, so nothing reaches the screen until
 * the operator says so. The mode is remembered.
 *
 * It also follows singing: a phrase that matches a song in the library
 * starts that song, and as the singing goes on the slides move with it
 * (a line ahead, once the last line of a slide is heard). Pause stops the
 * slides moving; changing what is live by hand ends the following.
 */
type Mode = 'auto' | 'manual'

const MODE_KEY = 'tw-voice-mode'
const DEFAULT_VERSION_KEY = 'tw-voice-default-version'
const SENSITIVITY_KEY = 'tw-voice-sensitivity'

/** Things Whisper writes over silence or a room, never an instruction. */
const NOISE = new Set([
  'thank you', 'thanks', 'thank you for watching', 'thanks for watching',
  'bye', 'goodbye', 'you', 'amen', 'okay', 'ok', 'mm', 'hmm', 'uh', 'um',
])

function loadMode(): Mode {
  try {
    return localStorage.getItem(MODE_KEY) === 'manual' ? 'manual' : 'auto'
  } catch {
    return 'auto'
  }
}

function loadDefaultVersion(): string {
  try {
    return localStorage.getItem(DEFAULT_VERSION_KEY) || 'KJV'
  } catch {
    return 'KJV'
  }
}

function loadSensitivity(): VoiceSensitivity {
  try {
    const val = localStorage.getItem(SENSITIVITY_KEY)
    return val === 'low' || val === 'high' ? val : 'normal'
  } catch {
    return 'normal'
  }
}

export function VoiceBar({
  songs,
  liveTitle,
  onScripture,
  onTranslation,
  onSong,
  onVerse,
  onStep,
  onStop,
}: {
  /** The library, for recognising a song being sung. */
  songs: Song[]
  /** What is live now, so changing it by hand ends the following. */
  liveTitle: string | null
  /** A song was recognised: put it live at this slide. */
  onSong: (songId: string, verse: number) => void
  /** Move the live song to this slide. */
  onVerse: (songId: string, verse: number) => void
  /** A scripture was understood and is to go live. */
  onScripture: (call: ScriptureCall) => void
  /** A translation switch was requested without a new reference. */
  onTranslation?: (version: string) => void
  /** "Next verse" / "previous verse". */
  onStep: (direction: -1 | 1) => void
  onStop: () => void
}) {
  const [mode, setMode] = useState<Mode>(loadMode)
  const [defaultVersion, setDefaultVersion] = useState<string>(loadDefaultVersion)
  const [sensitivity, setSensitivity] = useState<VoiceSensitivity>(loadSensitivity)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [heard, setHeard] = useState('')
  const [pending, setPending] = useState<ScriptureCall | null>(null)
  const [pendingTranslation, setPendingTranslation] = useState<string | null>(null)
  const [last, setLast] = useState<string | null>(null)
  // Other books it might have been, after an unclear one went live (tap one to switch).
  const [alternatives, setAlternatives] = useState<ScriptureCall[]>([])
  const [pendingSong, setPendingSong] = useState<{ id: string; title: string; verse: number } | null>(null)
  // The song being followed, and the slide it is on.
  const [following, setFollowing] = useState<{ id: string; title: string; verse: number } | null>(null)
  const [paused, setPaused] = useState(false)
  const followingRef = useRef(following)
  followingRef.current = following
  // A phrase repeated twice in a row should not send the same verse again.
  const lastAction = useRef<{ key: string; at: number }>({ key: '', at: 0 })
  const index = useMemo(() => buildSongIndex(songs), [songs])
  const titleOf = (id: string) => songs.find((song) => song.id === id)?.title ?? ''
  const label = (call: ScriptureCall) => referenceOf(call) + (call.version ? ` (${call.version})` : '')

  // Changing what is live by hand (or a scripture going live) ends the following.
  useEffect(() => {
    const current = followingRef.current
    if (current && liveTitle !== current.title) setFollowing(null)
  }, [liveTitle])

  const startSong = (id: string, verse: number) => {
    setPendingSong(null)
    setPaused(false)
    const current = followingRef.current
    if (current?.id === id && current.verse === verse) return
    setFollowing({ id, title: titleOf(id), verse })
    setLast(`“${titleOf(id)}”`)
    onSong(id, verse)
  }

  useEffect(() => {
    try {
      localStorage.setItem(MODE_KEY, mode)
    } catch {
      // Remembering the mode is a convenience.
    }
  }, [mode])

  useEffect(() => {
    try {
      localStorage.setItem(DEFAULT_VERSION_KEY, defaultVersion)
    } catch {
      // Ignore storage failures.
    }
  }, [defaultVersion])

  useEffect(() => {
    try {
      localStorage.setItem(SENSITIVITY_KEY, sensitivity)
    } catch {
      // Ignore storage failures.
    }
  }, [sensitivity])

  // The latest handlers and mode, read when speech arrives.
  const handle = (text: string) => {
    const said = text.trim()
    const key = said.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
    if (!key || NOISE.has(key)) return
    // The same short phrase heard again within a second is echo, not a new instruction.
    const now = Date.now()
    if (key === lastAction.current.key && now - lastAction.current.at < 1000) return
    lastAction.current = { key, at: now }
    setHeard(said)
    const call = parseSpoken(said)
    if (!call) {
      const current = followingRef.current
      if (current && !paused) {
        const match = matchPhrase(index, said, current.id)
        const target = match ? nextVerse(index, current.verse, current.id, match) : null
        if (target !== null) {
          if (target === current.verse) return
          setFollowing({ ...current, verse: target })
          onVerse(current.id, target)
          return
        }
      }
      // A different song, or none yet: it must match clearly.
      const found = matchPhrase(index, said)
      if (!found || found.score < (current ? 0.8 : 0.6) || found.songId === current?.id) return
      if (mode === 'auto') startSong(found.songId, found.verse)
      else setPendingSong({ id: found.songId, title: titleOf(found.songId), verse: found.verse })
      return
    }
    if (call.kind === 'command') {
      if (call.action === 'pause') {
        setPaused(true)
        return
      }
      if (call.action === 'resume') {
        if (following) setPaused(false)
        return
      }
      if (call.action === 'dismiss') {
        setPending(null)
        setPendingSong(null)
        setPendingTranslation(null)
        setAlternatives([])
        return
      }
      if (call.action === 'go-live') {
        if (pending) goPending(pending)
        else if (pendingSong) startSong(pendingSong.id, pendingSong.verse)
        else if (pendingTranslation) goPendingTranslation(pendingTranslation)
        return
      }
      setFollowing(null)
      onStep(call.action === 'next' ? 1 : -1)
      return
    }
    setFollowing(null)
    if (call.kind === 'translation') {
      if (mode === 'auto') {
        setPending(null)
        setPendingTranslation(null)
        setAlternatives([])
        setLast(call.version)
        onTranslation?.(call.version)
      } else {
        setPending(null)
        setPendingTranslation(call.version)
        setAlternatives([])
      }
      return
    }
    const resolvedCall: ScriptureCall = call.version
      ? call
      : {
          ...call,
          version: defaultVersion,
          ...(call.alternatives
            ? {
                alternatives: call.alternatives.map((alt) =>
                  alt.version ? alt : { ...alt, version: defaultVersion },
                ),
              }
            : {}),
        }
    if (mode === 'auto') {
      setPending(null)
      setLast(label(resolvedCall))
      setAlternatives(resolvedCall.guessed ? (resolvedCall.alternatives ?? []) : [])
      onScripture(resolvedCall)
    } else {
      setPending(resolvedCall)
      setAlternatives([])
    }
  }
  const [attempt, setAttempt] = useState(0)
  const [download, setDownload] = useState<{ progress: number; error?: string } | null>(null)
  const { state, error, level, busy, needsModel } = useVoiceListener(true, handle, attempt, sensitivity)

  // The speech model is fetched once, on request, and kept on this computer.
  const downloadModel = async () => {
    const api = window.electronAPI
    if (!api) return
    setDownload({ progress: 0 })
    const stop = api.onVoiceModelProgress((progress) => setDownload({ progress }))
    const result = await api.voiceModelDownload('base')
    stop()
    if (result.ok) {
      setDownload(null)
      setAttempt((value) => value + 1)
    } else {
      setDownload({ progress: 0, error: result.error })
    }
  }

  const goPending = (call: ScriptureCall) => {
    setLast(label(call))
    onScripture(call)
    setPending(null)
  }
  const goPendingTranslation = (version: string) => {
    setLast(version)
    onTranslation?.(version)
    setPendingTranslation(null)
  }
  // Tapping another book puts that one live instead.
  const choose = (call: ScriptureCall) => {
    setLast(label(call))
    setPending(null)
    setAlternatives([])
    onScripture(call)
  }
  const chips = (calls: ScriptureCall[]) =>
    calls.map((call) => (
      <button
        key={label(call)}
        type="button"
        onClick={() => choose(call)}
        className="rounded-full border border-slate-300 px-3 py-0.5 text-xs hover:bg-slate-200 dark:border-slate-600 dark:hover:bg-slate-800"
      >
        {label(call)}
      </button>
    ))

  // Esc dismisses a held match.
  useEffect(() => {
    if (!pending && !pendingSong) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPending(null)
        setPendingSong(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pending, pendingSong])

  const dot =
    state === 'listening' ? 'bg-red-500' : state === 'error' ? 'bg-amber-500' : 'bg-slate-400'

  return (
    <div
      role="status"
      className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-300 bg-slate-100 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <span className="flex items-center gap-2 font-medium">
        <span className="relative flex h-3 w-3 items-center justify-center">
          <span
            className={`absolute inline-flex h-full w-full rounded-full ${dot} opacity-40`}
            style={{ transform: `scale(${1 + level * 1.4})`, transition: 'transform 80ms linear' }}
          />
          <span className={`relative h-2 w-2 rounded-full ${dot}`} />
        </span>
        {state === 'listening' ? 'Listening' : state === 'starting' ? 'Starting the speech engine…' : state === 'error' ? 'Not listening' : 'Off'}
        {busy && <span className="text-xs font-normal text-slate-500">· thinking</span>}
      </span>

      <div
        role="group"
        aria-label="Voice mode"
        className="inline-flex rounded-full border border-slate-300 p-0.5 text-xs dark:border-slate-600"
      >
        {(['auto', 'manual'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
            title={value === 'auto' ? 'Goes live as soon as it understands' : 'Waits for you to press Go Live'}
            className={`rounded-full px-3 py-0.5 capitalize ${
              mode === value
                ? 'bg-[#1e40af] text-white'
                : 'text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {needsModel ? (
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <span className="text-slate-600 dark:text-slate-300">
            Voice needs a one-time download of the speech model (148 MB). It stays on this computer and
            listening works offline after that.
          </span>
          {download && !download.error ? (
            <span className="font-medium">Downloading… {Math.round(download.progress * 100)}%</span>
          ) : (
            <button
              type="button"
              onClick={() => void downloadModel()}
              className="rounded-full bg-[#1e40af] px-3 py-0.5 text-xs font-medium text-white hover:bg-blue-800"
            >
              Download
            </button>
          )}
          {download?.error && <span className="text-red-600 dark:text-red-400">{download.error}</span>}
        </span>
      ) : (
        error && <span className="text-red-600 dark:text-red-400">{error}</span>
      )}

      {!error && !needsModel && (
        <span className="min-w-0 flex-1 truncate text-slate-500 dark:text-slate-400" title={heard}>
          {heard
            ? `Heard: “${heard}”`
            : 'Say “John 3:16”, “next verse”, “go live”, “dismiss”, or start singing a song from your library.'}
          {last && !pending ? ` · Showing ${last}${alternatives.length > 0 ? ' (best guess)' : ''}` : ''}
        </span>
      )}

      {following && (
        <span className="flex items-center gap-2">
          <span className="font-semibold">
            {paused ? 'Paused on' : 'Following'} “{following.title}”
          </span>
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            className="rounded-full border border-slate-300 px-3 py-0.5 text-xs hover:bg-slate-200 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
        </span>
      )}

      {pendingSong && (
        <span className="flex items-center gap-2">
          <span className="font-semibold">Sounds like “{pendingSong.title}”</span>
          <button
            type="button"
            onClick={() => startSong(pendingSong.id, pendingSong.verse)}
            className="rounded-full bg-[#1e40af] px-3 py-0.5 text-xs font-medium text-white hover:bg-blue-800"
          >
            Go Live
          </button>
          <button
            type="button"
            onClick={() => setPendingSong(null)}
            className="rounded-full border border-slate-300 px-3 py-0.5 text-xs hover:bg-slate-200 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            Dismiss
          </button>
        </span>
      )}

      {alternatives.length > 0 && !pending && (
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-slate-500 dark:text-slate-400">Not clear. Did you mean</span>
          {chips(alternatives)}
        </span>
      )}

      {pendingTranslation && (
        <span className="flex items-center gap-2">
          <span className="font-semibold">Switch to {pendingTranslation}</span>
          <button
            type="button"
            onClick={() => goPendingTranslation(pendingTranslation)}
            className="rounded-full bg-[#1e40af] px-3 py-0.5 text-xs font-medium text-white hover:bg-blue-800"
          >
            Go Live
          </button>
          <button
            type="button"
            onClick={() => setPendingTranslation(null)}
            className="rounded-full border border-slate-300 px-3 py-0.5 text-xs hover:bg-slate-200 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            Dismiss
          </button>
        </span>
      )}

      {pending && (
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">
            {pending.guessed ? 'Best guess: ' : ''}
            {label(pending)}
          </span>
          {pending.guessed && pending.alternatives && pending.alternatives.length > 0 && (
            <>
              <span className="text-slate-500 dark:text-slate-400">or</span>
              {chips(pending.alternatives)}
            </>
          )}
          <button
            type="button"
            onClick={() => goPending(pending)}
            className="rounded-full bg-[#1e40af] px-3 py-0.5 text-xs font-medium text-white hover:bg-blue-800"
          >
            Go Live
          </button>
          <button
            type="button"
            onClick={() => setPending(null)}
            className="rounded-full border border-slate-300 px-3 py-0.5 text-xs hover:bg-slate-200 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            Dismiss
          </button>
        </span>
      )}

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="rounded-full border border-slate-300 px-3 py-0.5 text-xs hover:bg-slate-200 dark:border-slate-600 dark:hover:bg-slate-800"
        >
          Settings
        </button>
        <button
          type="button"
          onClick={onStop}
          className="rounded-full border border-slate-300 px-3 py-0.5 text-xs hover:bg-slate-200 dark:border-slate-600 dark:hover:bg-slate-800"
        >
          Stop listening
        </button>
      </div>
      {settingsOpen && (
        <VoiceSettingsModal
          mode={mode}
          onMode={setMode}
          defaultVersion={defaultVersion}
          onDefaultVersion={setDefaultVersion}
          sensitivity={sensitivity}
          onSensitivity={setSensitivity}
          liveLevel={level}
          isListening={state === 'listening'}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  )
}
