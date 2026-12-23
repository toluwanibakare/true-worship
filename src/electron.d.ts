import type {
  DisplayInfo,
  SlideStyle,
  DisplaySettings,
  NdiOptions,
  NdiStatus,
} from './shared/lib/types'
import type { MarqueeAlert } from './shared/components/Marquee'

export type LiveUpdatePayload = {
  title: string
  lines: string[]
  background: string
  /** CSS background for the slide; falls back to background. */
  backgroundCss?: string
  /** Relative path to a looping video background, when one is picked. */
  backgroundVideo?: string
  /** Layout id from features/layouts, default fullscreen. */
  layout?: string
  /** How this slide's words are arranged, when the operator changed it. */
  style?: SlideStyle
  /** Song title, author and copyright, shown small at the bottom-left of a song's first slide. */
  credit?: string
  /** Book, chapter, verse and version shown under a scripture, e.g. "John 3:16 (KJV)". */
  reference?: string
  /** Scrolling alert at the top of the output, or null. */
  alert?: MarqueeAlert | null
  textColor: string
  fontSize: number
  /** Slide font stack (Calibri first, with open fallbacks). */
  fontFamily: string
  /** Bold slide text. */
  bold: boolean
  /** Length of the fade between slides, in milliseconds; 0 for a straight cut. */
  transitionMs?: number
}

/** A background the user added: a photo or a video kept in the app's data folder. */
export type UserBackground = {
  file: string
  name: string
  kind: 'still' | 'video'
  url: string
}

/** A file in the Media library: an image, a video or an audio track. */
export type UserMedia = {
  file: string
  name: string
  kind: 'still' | 'video' | 'audio'
  url: string
}

export type UpdateCheckResult = {
  ok: boolean
  current: string
  latest: string | null
  updateAvailable?: boolean
  inhouseTest: boolean
  releaseUrl?: string | null
  asset?: { name: string; size: number; url: string; digest?: string | null } | null
  error?: string
}

export type ElectronAPI = {
  isElectron: true
  openLiveWindow: (settings?: DisplaySettings) => void
  /** Shows the live output window, or hides it again when there is no projector. Resolves to whether it is visible. */
  toggleLiveWindow: (settings?: DisplaySettings) => Promise<boolean>
  applyDisplaySettings: (settings: DisplaySettings) => void
  minimizeWindow: () => void
  toggleMaximizeWindow: () => void
  closeWindow: () => void
  listBackgrounds: () => Promise<UserBackground[]>
  importBackgrounds: () => Promise<UserBackground[]>
  removeBackground: (file: string) => Promise<void>
  startWebLive: (webContentsId: number) => void
  stopWebLive: () => void
  onWebFrame: (callback: (jpeg: Uint8Array) => void) => void
  onWebFrameEnd: (callback: () => void) => void
  onWebLiveEnded: (callback: () => void) => void
  listMedia: () => Promise<UserMedia[]>
  importMedia: () => Promise<UserMedia[]>
  removeMedia: (file: string) => Promise<void>
  getDisplays: () => Promise<DisplayInfo[]>
  sendLiveUpdate: (payload: LiveUpdatePayload) => void
  getLastLive: () => Promise<LiveUpdatePayload | null>
  onLiveUpdate: (callback: (payload: LiveUpdatePayload) => void) => void
  /** Starts the offline speech engine; { ok: false, error } says what is missing. */
  voiceStart: (model?: string) => Promise<{ ok: boolean; model?: string; error?: string; needs?: 'engine' | 'model' }>
  voiceModelStatus: (model?: string) => Promise<{ present: boolean; model: string; bytes: number }>
  /** Downloads the speech model once; progress arrives through onVoiceModelProgress. */
  voiceModelDownload: (model?: string) => Promise<{ ok: boolean; error?: string }>
  onVoiceModelProgress: (callback: (fraction: number) => void) => () => void
  voiceStop: () => Promise<void>
  /** Turns a 16 kHz mono WAV clip into text. */
  voiceTranscribe: (wav: ArrayBuffer) => Promise<{ ok: boolean; text?: string; error?: string }>
  /** Text of a translation pack bundled in the installer, or null when this build does not carry it. */
  readBundledPack: (file: string) => Promise<string | null>
  /** Help > Search for updates: real GitHub latest release, honest on failure. */
  searchForUpdates: () => Promise<UpdateCheckResult>
  /** Downloads the Setup exe, verifies it, and opens it. User confirms in the installer. */
  downloadAndInstallUpdate: () => Promise<{ ok: boolean; message?: string; error?: string }>
  onUpdateProgress: (callback: (fraction: number) => void) => () => void
  ndiStatus: () => Promise<NdiStatus>
  setNdi: (options: NdiOptions) => Promise<NdiStatus>
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}

export {}
