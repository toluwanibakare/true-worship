import { useState } from 'react'

/**
 * App shell: the menu bar.
 * File, Edit, Live, View and Help menus, every item wired to a real
 * action. Menus are deliberately small: an item that does nothing is
 * worse than no item at all.
 */

export type ThemeMode = 'light' | 'dark' | 'system'
export type ViewMode = 'split' | 'combined' | 'live-resource'

type MenuProps = {
  label: string
  open: boolean
  onToggle: () => void
  onClose: () => void
  children: React.ReactNode
}

function Menu({ label, open, onToggle, onClose, children }: MenuProps) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={`rounded px-2 py-1 text-sm ${
          open
            ? 'bg-white/25'
            : 'hover:bg-white/15'
        }`}
      >
        {label}
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={onClose}
          />
          <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-md border border-slate-300 bg-white py-1 text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            {children}
          </div>
        </>
      )}
    </div>
  )
}

function Item({
  label,
  checked,
  shortcut,
  onClick,
}: {
  label: string
  checked?: boolean
  shortcut?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-sm hover:bg-slate-200 dark:hover:bg-slate-800"
    >
      <span>{checked ? `✓ ${label}` : label}</span>
      {shortcut && <span className="text-xs opacity-60">{shortcut}</span>}
    </button>
  )
}

export function MenuBar(props: {
  theme: ThemeMode
  onThemeChange: (mode: ThemeMode) => void
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  onNewSchedule: () => void
  onOpenService: () => void
  onSaveService: () => void
  onExportLibrary: () => void
  onImport: () => void
  onLiveSettings: () => void
  onAddItem: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onRemoveSelected: () => void
  onGoLive: () => void
  onLogo: () => void
  onBlack: () => void
  onClear: () => void
  onShowShortcuts: () => void
  onSearchForUpdates: () => void
  onAbout: () => void
}) {
  const [open, setOpen] = useState<string | null>(null)
  const [colorOpen, setColorOpen] = useState(false)
  const close = () => {
    setOpen(null)
    setColorOpen(false)
  }
  const toggle = (name: string) => {
    setColorOpen(false)
    setOpen((current) => (current === name ? null : name))
  }
  const run = (action: () => void) => () => {
    close()
    action()
  }

  return (
    <nav className="flex items-center gap-1">
      <Menu label="File" open={open === 'file'} onToggle={() => toggle('file')} onClose={close}>
        <Item label="New Schedule" onClick={run(props.onNewSchedule)} />
        <Item label="Open Service…" shortcut="Ctrl + O" onClick={run(props.onOpenService)} />
        <Item label="Save Service" shortcut="Ctrl + S" onClick={run(props.onSaveService)} />
        <Item label="Import…" onClick={run(props.onImport)} />
        <Item label="Export Song Library" onClick={run(props.onExportLibrary)} />
      </Menu>
      <Menu label="Edit" open={open === 'edit'} onToggle={() => toggle('edit')} onClose={close}>
        <Item label="Add Item" onClick={run(props.onAddItem)} />
        <Item label="Move Selected Up" onClick={run(props.onMoveUp)} />
        <Item label="Move Selected Down" onClick={run(props.onMoveDown)} />
        <Item label="Remove Selected" shortcut="Ctrl + Del" onClick={run(props.onRemoveSelected)} />
      </Menu>
      <Menu label="Live" open={open === 'live'} onToggle={() => toggle('live')} onClose={close}>
        <Item label="Go Live" shortcut="Page Down" onClick={run(props.onGoLive)} />
        <Item label="Logo" shortcut="Ctrl + L" onClick={run(props.onLogo)} />
        <Item label="Black" shortcut="Ctrl + B" onClick={run(props.onBlack)} />
        <Item label="Clear" shortcut="Ctrl + C" onClick={run(props.onClear)} />
        <Item label="Settings…" onClick={run(props.onLiveSettings)} />
      </Menu>
      <Menu label="View" open={open === 'view'} onToggle={() => toggle('view')} onClose={close}>
        <Item
          label="Preview and Live"
          checked={props.viewMode === 'split'}
          onClick={run(() => props.onViewModeChange('split'))}
        />
        <Item
          label="Preview and Live Combined"
          checked={props.viewMode === 'combined'}
          onClick={run(() => props.onViewModeChange('combined'))}
        />
        <Item
          label="Live with Resource Preview"
          checked={props.viewMode === 'live-resource'}
          onClick={run(() => props.onViewModeChange('live-resource'))}
        />
        <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
        <div
          className="relative"
          onMouseEnter={() => setColorOpen(true)}
          onMouseLeave={() => setColorOpen(false)}
        >
          <button
            type="button"
            onClick={() => setColorOpen((value) => !value)}
            className="flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-sm hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <span>Interface Color</span>
            <span className="text-xs opacity-70">›</span>
          </button>
          {colorOpen && (
            <div className="absolute left-full top-0 z-50 ml-0.5 w-44 rounded-md border border-slate-300 bg-white py-1 text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
              <Item
                label="Light"
                checked={props.theme === 'light'}
                onClick={run(() => props.onThemeChange('light'))}
              />
              <Item
                label="Dark"
                checked={props.theme === 'dark'}
                onClick={run(() => props.onThemeChange('dark'))}
              />
              <Item
                label="System"
                checked={props.theme === 'system'}
                onClick={run(() => props.onThemeChange('system'))}
              />
            </div>
          )}
        </div>
      </Menu>
      <Menu label="Help" open={open === 'help'} onToggle={() => toggle('help')} onClose={close}>
        <Item label="Keyboard Shortcuts…" shortcut="?" onClick={run(props.onShowShortcuts)} />
        <Item label="Search for updates…" onClick={run(props.onSearchForUpdates)} />
        <Item label="About True Worship" onClick={run(props.onAbout)} />
      </Menu>
    </nav>
  )
}
