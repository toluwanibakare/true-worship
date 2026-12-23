import { useEffect } from 'react'
import logo from '../../assets/logo/logo.png'

export function AboutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="About True Worship"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg bg-white p-6 text-center text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100"
        onClick={(event) => event.stopPropagation()}
      >
        <img src={logo} alt="True Worship" className="mx-auto max-h-24 w-auto" />
        <h2 className="mt-4 text-xl font-semibold">About True Worship</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Version {__APP_VERSION__}
        </p>
        <p className="mt-4 text-sm leading-6">
          True Worship is a free worship presentation app for churches. It brings
          schedules, songs, Bible verses, media, themes and live output together
          in one place, so the operator can prepare a service and send it to the
          projector screen.
        </p>
        <p className="mt-3 text-sm">powered by Zyntract Solutions</p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Publisher: Zyntract Solutions
        </p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Free software under the GNU General Public License v3.0.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 rounded bg-sky-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-sky-800"
        >
          Close
        </button>
      </div>
    </div>
  )
}
