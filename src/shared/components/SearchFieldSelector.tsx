import type { ReactNode } from 'react'

function iconForField(field: string): ReactNode {
  const lower = field.toLowerCase()
  if (lower.includes('book')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    )
  }
  if (lower.includes('scripture') || lower.includes('lyric')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M4 6h16M4 12h16M4 18h10" />
      </svg>
    )
  }
  if (lower.includes('title')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M4 7V4h16v3M12 4v16M9 20h6" />
      </svg>
    )
  }
  if (lower.includes('author')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
      </svg>
    )
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  )
}

export function SearchFieldSelector({
  fields,
  active,
  onSelect,
}: {
  fields: string[]
  active: string
  onSelect: (field: string) => void
}) {
  const index = fields.indexOf(active)
  const current = index >= 0 ? fields[index] : fields[0]
  const next = fields[(index >= 0 ? index + 1 : 1) % fields.length]

  return (
    <button
      type="button"
      title={`Search mode: ${current} (click to switch to ${next})`}
      aria-label={`Search mode: ${current}. Switch to ${next}`}
      onClick={() => onSelect(next)}
      className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-600 transition-colors hover:bg-slate-300/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
    >
      {iconForField(current)}
    </button>
  )
}
