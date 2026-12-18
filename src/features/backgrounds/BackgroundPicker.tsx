import { useEffect, useState } from 'react'
import {
  CLASSIC_BACKGROUNDS,
  MOTION_BACKGROUNDS,
  PHOTO_BACKGROUNDS,
  userBackground,
  type BackgroundPreset,
} from './backgrounds'
import { Button } from '../../shared/components/ui'
import { ResourceView } from '../../shared/components/ResourceView'
import { BACKGROUND_MIME, RESOURCE_MIME, encodeResource } from '../../shared/lib/resourceDrag'

/**
 * Feature: backgrounds.
 * Pick a look for slides from a small thumbnail grid. The side panel
 * filters it: All, Photos (generated stills), Motion (looping videos),
 * Classic (built-in CSS looks) and Added (the photos and videos the
 * user adds). A search box narrows the grid by name. Added files are copied into the desktop app's
 * data folder and served to the projector window from there; in a
 * plain browser they last until the page is closed.
 */
function Tile({
  preset,
  active,
  onPick,
  onRemove,
  onContextMenu,
}: {
  preset: BackgroundPreset
  active: boolean
  onPick: () => void
  onRemove?: () => void
  onContextMenu: (event: React.MouseEvent) => void
}) {
  return (
    <div className="group relative">
      <button
        type="button"
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData(
            RESOURCE_MIME,
            encodeResource({ kind: 'background', css: preset.css, video: preset.video }),
          )
          event.dataTransfer.setData(BACKGROUND_MIME, '1')
          event.dataTransfer.effectAllowed = 'copy'
        }}
        onClick={onPick}
        onContextMenu={(event) => {
          event.preventDefault()
          onContextMenu(event)
        }}
        title={`${preset.name} - click to apply, right-click for options, or drag onto a schedule item`}
        className={`relative block aspect-video w-full overflow-hidden rounded border-2 ${
          active ? 'border-blue-500' : 'border-transparent hover:border-slate-400'
        }`}
        style={{ background: preset.css }}
      >
        {preset.kind === 'video' && preset.css === '#000000' && preset.video && (
          <video
            src={preset.video}
            muted
            preload="metadata"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {preset.kind === 'video' && (
          <span className="absolute right-0.5 top-0.5 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
            ▶
          </span>
        )}
      </button>
      <span className="mt-0.5 block truncate text-[11px] leading-tight text-slate-600 dark:text-slate-300">
        {preset.name}
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${preset.name}`}
          onClick={onRemove}
          className="absolute left-0.5 top-0.5 hidden h-4 w-4 items-center justify-center rounded-full bg-black/70 text-[10px] leading-none text-white group-hover:flex"
        >
          ×
        </button>
      )}
    </div>
  )
}

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-x-2 gap-y-1.5'

export function BackgroundPicker({
  activeId,
  songDefaultId,
  scriptureDefaultId,
  onPick,
  onSetSongDefault,
  onSetScriptureDefault,
}: {
  activeId: string | null
  songDefaultId?: string | null
  scriptureDefaultId?: string | null
  onPick: (preset: BackgroundPreset | null) => void
  onSetSongDefault?: (preset: BackgroundPreset) => void
  onSetScriptureDefault?: (preset: BackgroundPreset) => void
}) {
  const [mine, setMine] = useState<BackgroundPreset[]>([])
  const [context, setContext] = useState<{ x: number; y: number; preset: BackgroundPreset } | null>(null)
  const api = window.electronAPI

  useEffect(() => {
    if (!context) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setContext(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [context])

  useEffect(() => {
    api?.listBackgrounds().then((files) => setMine(files.map(userBackground)))
  }, [api])

  const add = async () => {
    if (!api) return
    const added = await api.importBackgrounds()
    if (added.length > 0) setMine((current) => [...current, ...added.map(userBackground)])
  }

  // Plain browser: no data folder, so keep the picked files for this session.
  const addInBrowser = (files: FileList | null) => {
    if (!files) return
    const added = [...files].map((file) =>
      userBackground({
        file: `${file.name}-${file.size}`,
        name: file.name.replace(/\.[^.]+$/, ''),
        kind: file.type.startsWith('video/') ? 'video' : 'still',
        url: URL.createObjectURL(file),
      }),
    )
    setMine((current) => [...current, ...added])
  }

  const remove = (preset: BackgroundPreset) => {
    if (api) void api.removeBackground(preset.id.replace(/^mine:/, ''))
    if (activeId === preset.id) onPick(null)
    setMine((current) => current.filter((entry) => entry.id !== preset.id))
  }

  const [source, setSource] = useState('All')
  const [query, setQuery] = useState('')

  const groups: Record<string, BackgroundPreset[]> = {
    Photos: PHOTO_BACKGROUNDS,
    Motion: MOTION_BACKGROUNDS,
    Classic: CLASSIC_BACKGROUNDS,
    Added: mine,
  }
  const everything = [...mine, ...PHOTO_BACKGROUNDS, ...MOTION_BACKGROUNDS, ...CLASSIC_BACKGROUNDS]
  const inSource = source === 'All' ? everything : (groups[source] ?? [])
  const lower = query.trim().toLowerCase()
  const visible = lower
    ? inSource.filter((preset) => preset.name.toLowerCase().includes(lower))
    : inSource

  return (
    <ResourceView
      query={query}
      onQuery={setQuery}
      placeholder="Search backgrounds"
      sourcesTitle="Backgrounds"
      sources={['All', 'Photos', 'Motion', 'Classic', 'Added']}
      activeSource={source}
      onSelectSource={setSource}
      footer={`${visible.length} of ${everything.length} backgrounds`}
    >
      <div className="p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {api ? (
            <Button onClick={() => void add()}>Add photos or videos…</Button>
          ) : (
            <label className="cursor-pointer rounded-md bg-slate-200 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              Add photos or videos…
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                className="hidden"
                onChange={(event) => addInBrowser(event.target.files)}
              />
            </label>
          )}
          <Button onClick={() => onPick(null)} active={activeId === null}>
            Plain theme colour
          </Button>
        </div>
        <div className={GRID}>
          {visible.map((preset) => (
            <Tile
              key={preset.id}
              preset={preset}
              active={activeId === preset.id}
              onPick={() => onPick(preset)}
              onRemove={preset.id.startsWith('mine:') ? () => remove(preset) : undefined}
              onContextMenu={(event) => setContext({ x: event.clientX, y: event.clientY, preset })}
            />
          ))}
        </div>
        {visible.length === 0 && (
          <p className="py-4 text-sm text-slate-500">
            {source === 'Added' && !lower
              ? 'Nothing added yet. Use "Add photos or videos…" to bring in your own.'
              : 'No backgrounds match.'}
          </p>
        )}
      </div>
      {context && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setContext(null)}
            onContextMenu={(event) => {
              event.preventDefault()
              setContext(null)
            }}
          />
          <div
            className="fixed z-50 w-56 rounded-md border border-slate-300 bg-white py-1 text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            style={{
              left: Math.min(context.x, window.innerWidth - 240),
              top: Math.min(context.y, window.innerHeight - 180),
            }}
          >
            <button
              type="button"
              onClick={() => {
                onPick(context.preset)
                setContext(null)
              }}
              className="block w-full px-3 py-1.5 text-left text-sm hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              {activeId === context.preset.id ? '✓ Make Default' : 'Make Default'}
            </button>
            <button
              type="button"
              onClick={() => {
                onSetSongDefault?.(context.preset)
                setContext(null)
              }}
              className="block w-full px-3 py-1.5 text-left text-sm hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              {songDefaultId === context.preset.id ? '✓ Make Song Default' : 'Make Song Default'}
            </button>
            <button
              type="button"
              onClick={() => {
                onSetScriptureDefault?.(context.preset)
                setContext(null)
              }}
              className="block w-full px-3 py-1.5 text-left text-sm hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              {scriptureDefaultId === context.preset.id ? '✓ Make Scripture Default' : 'Make Scripture Default'}
            </button>
            <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
            <button
              type="button"
              disabled={!context.preset.id.startsWith('mine:')}
              onClick={() => {
                remove(context.preset)
                setContext(null)
              }}
              className="block w-full px-3 py-1.5 text-left text-sm text-red-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:text-red-400 dark:hover:bg-slate-800"
            >
              Delete
            </button>
          </div>
        </>
      )}
    </ResourceView>
  )
}
