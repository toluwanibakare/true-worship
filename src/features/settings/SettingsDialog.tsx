import { useState, type ReactNode } from 'react'
import { Modal } from '../../shared/components/Modal'

type Tab = 'general' | 'output' | 'ndi'

export function SettingsDialog({
  onClose,
  transitionMs,
  onTransitionMs,
  themeMode,
  onThemeMode,
  outputPanel,
  ndiPanel,
}: {
  onClose: () => void
  transitionMs: number
  onTransitionMs: (ms: number) => void
  themeMode: 'light' | 'dark' | 'system'
  onThemeMode: (mode: 'light' | 'dark' | 'system') => void
  outputPanel: ReactNode
  ndiPanel: ReactNode
}) {
  const [tab, setTab] = useState<Tab>('general')
  const tabs: { id: Tab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'output', label: 'Output' },
    { id: 'ndi', label: 'NDI' },
  ]

  return (
    <Modal title="Settings" onClose={onClose} widthClass="max-w-3xl">
      <div className="flex min-h-[320px] gap-4">
        <nav className="w-40 shrink-0 border-r border-slate-200 pr-3 dark:border-slate-700">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`mb-1 block w-full rounded-md px-3 py-2 text-left text-sm ${
                tab === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="min-w-0 flex-1">
          {tab === 'general' && (
            <div className="space-y-6">
              <section>
                <h3 className="mb-2 text-sm font-semibold">Appearance</h3>
                <label className="flex items-center gap-3 text-sm">
                  Interface
                  <select
                    value={themeMode}
                    onChange={(event) => onThemeMode(event.target.value as 'light' | 'dark' | 'system')}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System</option>
                  </select>
                </label>
              </section>
              <section>
                <h3 className="mb-2 text-sm font-semibold">Transitions</h3>
                <label className="flex items-center gap-3 text-sm">
                  Fade between slides and when clearing
                  <select
                    value={transitionMs}
                    onChange={(event) => onTransitionMs(Number(event.target.value))}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value={0}>Off (cut)</option>
                    <option value={150}>Fast</option>
                    <option value={300}>Normal</option>
                    <option value={600}>Slow</option>
                  </select>
                </label>
              </section>
            </div>
          )}
          {tab === 'output' && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Main output</h3>
              {outputPanel}
            </div>
          )}
          {tab === 'ndi' && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Alternate output (NDI)</h3>
              {ndiPanel}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
