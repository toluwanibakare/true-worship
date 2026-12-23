const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  ipcMain,
  net,
  protocol,
  screen,
  shell,
  webContents,
} = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const ndi = require('./ndi.cjs')
const updater = require('./update.cjs')
const voice = require('./voice.cjs')

const isDev = process.env.TW_DEV === '1'
let operatorWindow = null
let liveWindow = null

// One session at a time. A second launch tells the user, brings the open
// session to the front, and exits instead of opening a rival copy that
// could fight over the same library and projector.
const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.whenReady().then(async () => {
    await dialog.showMessageBox({
      type: 'info',
      title: 'True Worship',
      message: 'True Worship is already running. Close the open session first, then try again.',
      buttons: ['OK'],
      defaultId: 0,
    })
    app.quit()
  })
} else {
  app.on('second-instance', () => {
    if (operatorWindow && !operatorWindow.isDestroyed()) {
      if (operatorWindow.isMinimized()) operatorWindow.restore()
      operatorWindow.show()
      operatorWindow.focus()
    }
  })
}

/** The display settings the live window was last given, re-applied when screens change. */
let liveSettings = { displayId: 'auto', fullscreen: true, alwaysOnTop: false }
/** True while the live window is a normal window because no projector is connected. */
let liveWindowed = false
/** True once the live window has loaded and been placed. */
let liveReady = false
/** Set when the app is quitting, so closing the live window really closes it. */
let quitting = false

// The built-in web browser is a <webview> in the operator window. Pages
// get a locked-down web preferences set: no Node, no preload, http(s)
// only, and links that want a new window load in the same view.
app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (event, webPreferences, params) => {
    delete webPreferences.preload
    webPreferences.nodeIntegration = false
    webPreferences.contextIsolation = true
    webPreferences.sandbox = true
    if (!/^https?:\/\//i.test(params.src)) event.preventDefault()
  })
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//i.test(url)) contents.loadURL(url)
      return { action: 'deny' }
    })
  }
})

// What the web browser shows is streamed to the live window as JPEG
// frames, so it mirrors the page as it moves (video, animation, scrolling)
// without the projector loading the page itself.
let webLiveContents = null

function stopWebLive(notifyOperator) {
  if (webLiveContents && !webLiveContents.isDestroyed()) {
    try {
      webLiveContents.endFrameSubscription()
    } catch {
      // Already stopped.
    }
  }
  webLiveContents = null
  if (liveWindow && !liveWindow.isDestroyed()) liveWindow.webContents.send('web-frame-end')
  if (notifyOperator && operatorWindow && !operatorWindow.isDestroyed()) {
    operatorWindow.webContents.send('web-live-ended')
  }
}

ipcMain.on('web-live-start', (_event, id) => {
  const contents = webContents.fromId(Number(id))
  if (!contents || contents.getType() !== 'webview') return
  stopWebLive(false)
  webLiveContents = contents
  let last = 0
  contents.beginFrameSubscription(false, (image) => {
    const now = Date.now()
    if (now - last < 50) return // about 20 frames a second
    last = now
    if (liveWindow && !liveWindow.isDestroyed()) {
      liveWindow.webContents.send('web-frame', image.toJPEG(78))
    }
  })
  contents.once('destroyed', () => {
    if (webLiveContents === contents) stopWebLive(true)
  })
  contents.invalidate()
})

ipcMain.on('web-live-stop', () => stopWebLive(false))

// Backgrounds the user adds live in userData and are served to both
// windows through this scheme, so a path never has to leave the folder.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'tw-media',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
  },
])

function loadOperator(window) {
  if (isDev) {
    window.loadURL('http://localhost:5173')
  } else {
    window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
}

function loadLive(window) {
  if (isDev) {
    window.loadURL('http://localhost:5173/?live=1')
  } else {
    window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
      query: { live: '1' },
    })
  }
}

function listDisplays() {
  return screen.getAllDisplays().map((display) => ({
    id: display.id,
    label: display.label || `Display ${display.id}`,
    x: display.bounds.x,
    y: display.bounds.y,
    width: display.bounds.width,
    height: display.bounds.height,
    scaleFactor: display.scaleFactor,
    primary: display.id === screen.getPrimaryDisplay().id,
  }))
}

/**
 * Resolve the target display: 'auto' prefers an external display and
 * falls back to the primary; a numeric id picks that display, falling
 * back to primary when it is unplugged.
 */
function resolveDisplay(displayId) {
  const displays = screen.getAllDisplays()
  const primary = screen.getPrimaryDisplay()
  if (displayId !== 'auto') {
    return displays.find((display) => display.id === displayId) ?? primary
  }
  return displays.find((display) => display.id !== primary.id) ?? primary
}

/**
 * With no projector connected the only screen is the operator's own,
 * and filling it would cover the app. So unless the user picked this
 * exact display on purpose, a live output that would land on the
 * primary screen opens as a normal window instead.
 */
function shouldBeWindowed(settings) {
  const primary = screen.getPrimaryDisplay()
  const display = resolveDisplay(settings.displayId)
  return display.id === primary.id && settings.displayId !== primary.id
}

function applyToLiveWindow(settings) {
  if (!liveWindow || liveWindow.isDestroyed()) return
  liveSettings = { ...liveSettings, ...settings }
  const display = resolveDisplay(liveSettings.displayId)

  if (shouldBeWindowed(liveSettings)) {
    liveWindow.setAlwaysOnTop(false)
    liveWindow.setFullScreen(false)
    // Place it once; after that the operator can move and resize it.
    if (!liveWindowed) {
      const area = display.workArea
      const width = 960
      const height = 540
      liveWindow.setBounds({
        x: Math.round(area.x + (area.width - width) / 2),
        y: Math.round(area.y + (area.height - height) / 2),
        width,
        height,
      })
    }
    liveWindowed = true
    return
  }

  liveWindowed = false
  liveWindow.setBounds({
    x: display.bounds.x,
    y: display.bounds.y,
    width: display.bounds.width,
    height: display.bounds.height,
  })
  liveWindow.setFullScreen(Boolean(liveSettings.fullscreen))
  liveWindow.setAlwaysOnTop(Boolean(liveSettings.alwaysOnTop), 'screen-saver')
  // A projector is there to be seen: show the output on it (without taking focus).
  if (!liveWindow.isVisible()) liveWindow.showInactive()
}

const appIcon = path.join(__dirname, '..', 'assets', 'logo', 'object-logo.png')

/** Shortest time the splash stays up, so it reads instead of flashing. */
const SPLASH_MIN_MS = 2500
/** If the operator window never reports ready, show it anyway after this. */
const SPLASH_MAX_MS = 15000

/** The version in package.json: the one place the version lives, read when the app starts. */
function appVersion() {
  try {
    return require('../package.json').version
  } catch {
    return app.getVersion()
  }
}

function createSplashWindow() {
  const splash = new BrowserWindow({
    width: 640,
    height: 360,
    frame: false,
    resizable: false,
    movable: true,
    center: true,
    show: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    title: 'True Worship',
    icon: appIcon,
    webPreferences: { contextIsolation: true },
  })
  splash.loadFile(path.join(__dirname, 'splash.html'), {
    query: { version: appVersion() },
  })
  splash.once('ready-to-show', () => splash.show())
  return splash
}

/**
 * Show the splash, load the operator window hidden behind it, then swap:
 * close the splash and open the operator window maximized.
 */
function createOperatorWindow() {
  const splash = createSplashWindow()
  const splashShownAt = Date.now()

  operatorWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false,
    // The React title bar draws the window controls, menus and title.
    frame: false,
    title: 'True Worship',
    icon: appIcon,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      webviewTag: true,
    },
  })
  // Links in the operator window (the GitHub repo) open in the browser,
  // never in a new Electron window.
  operatorWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://github.com/toluwanibakare/')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })
  loadOperator(operatorWindow)

  let revealed = false
  const reveal = () => {
    if (revealed) return
    revealed = true
    if (!splash.isDestroyed()) splash.close()
    if (operatorWindow && !operatorWindow.isDestroyed()) {
      operatorWindow.maximize()
      operatorWindow.show()
    }
  }
  operatorWindow.once('ready-to-show', () => {
    const wait = Math.max(0, SPLASH_MIN_MS - (Date.now() - splashShownAt))
    setTimeout(reveal, wait)
  })
  setTimeout(reveal, SPLASH_MAX_MS)

  operatorWindow.on('closed', () => {
    operatorWindow = null
  })
}

function createLiveWindow(settings = {}) {
  const wanted = {
    displayId: settings.displayId ?? 'auto',
    fullscreen: settings.fullscreen ?? true,
    alwaysOnTop: settings.alwaysOnTop ?? false,
  }
  if (liveWindow && !liveWindow.isDestroyed()) {
    // Every Go Live calls this. Moving, resizing and fullscreen are slow
    // on some systems, so only redo them when the settings really changed.
    if (JSON.stringify(wanted) !== JSON.stringify(liveSettings)) applyToLiveWindow(wanted)
    // With a projector the output is shown on it. With none it stays out of
    // sight, running in the background, until the operator asks to see it.
    if (!liveWindowed && !liveWindow.isVisible()) liveWindow.showInactive()
    return liveWindow
  }
  liveSettings = wanted
  liveWindowed = false
  liveWindow = new BrowserWindow({
    width: 960,
    height: 540,
    show: false,
    backgroundColor: '#000000',
    title: 'True Worship — Live Output',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      // The output runs in the background while hidden: keep it fully live
      // so slides and video are current the moment it is shown.
      backgroundThrottling: false,
    },
  })
  loadLive(liveWindow)
  liveReady = false
  liveWindow.once('ready-to-show', () => {
    liveReady = true
    // applyToLiveWindow shows it on a projector; with none it stays hidden.
    applyToLiveWindow(wanted)
  })
  // Closing the window while it is only a window hides it: the output keeps
  // running in the background, ready to be shown again.
  liveWindow.on('close', (event) => {
    if (!quitting && liveWindowed) {
      event.preventDefault()
      liveWindow.hide()
    }
  })
  liveWindow.on('closed', () => {
    liveWindow = null
    liveWindowed = false
    liveReady = false
  })
  return liveWindow
}

/**
 * The toolbar's Live button: show the live output window, or hide it again.
 * Only a window with no projector can be hidden this way; a projector's
 * fullscreen output is simply brought up. Returns whether it is now visible.
 */
function toggleLiveWindow(settings) {
  const window = createLiveWindow(settings)
  if (!liveWindowed) {
    if (!window.isVisible()) window.showInactive()
    return true
  }
  if (window.isVisible()) {
    window.hide()
    return false
  }
  const reveal = () => {
    if (window.isDestroyed()) return
    if (window.isMinimized()) window.restore()
    window.show()
  }
  if (liveReady) reveal()
  else window.once('ready-to-show', () => setImmediate(reveal))
  return true
}

ipcMain.handle('toggle-live-window', (_event, settings) => toggleLiveWindow(settings ?? {}))

ipcMain.on('open-live-window', (_event, settings) => {
  createLiveWindow(settings ?? {})
})

ipcMain.on('apply-display-settings', (_event, settings) => {
  applyToLiveWindow(settings)
})

// The last slide sent to the live window. The operator often sends it just
// as the window is being created, before the page has loaded to hear it, so
// the live window asks for it when it starts.
let lastLivePayload = null
ipcMain.handle('live-last', () => lastLivePayload)

ipcMain.on('live-update', (_event, payload) => {
  lastLivePayload = payload
  // Words, Black or Logo replace whatever the web browser was showing.
  if (webLiveContents) stopWebLive(true)
  if (liveWindow && !liveWindow.isDestroyed()) {
    liveWindow.webContents.send('live-update', payload)
  }
})

ipcMain.on('window-minimize', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize()
})

ipcMain.on('window-toggle-maximize', (event) => {
  const window = BrowserWindow.fromWebContents(event.sender)
  if (!window) return
  if (window.isMaximized()) window.unmaximize()
  else window.maximize()
})

ipcMain.on('window-close', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.close()
})

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp']
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'm4v', 'mov']
const AUDIO_EXTENSIONS = ['mp3', 'wav', 'ogg', 'm4a', 'flac']

/** A folder of user-added files inside the app's data folder. */
function libraryDir(folder) {
  const dir = path.join(app.getPath('userData'), folder)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function describeFile(file, host) {
  const extension = path.extname(file).slice(1).toLowerCase()
  return {
    file,
    // Stored as <time>-<n>-<original name>; show the original name.
    name: path.basename(file, path.extname(file)).replace(/^\d+-\d+-/, ''),
    kind: VIDEO_EXTENSIONS.includes(extension)
      ? 'video'
      : AUDIO_EXTENSIONS.includes(extension)
        ? 'audio'
        : 'still',
    url: `tw-media://${host}/${encodeURIComponent(file)}`,
  }
}

/**
 * List, add (through a file dialog) and remove the files in one library
 * folder. Backgrounds take images and videos; Media also takes audio.
 */
function registerLibrary({ channel, folder, host, extensions, title }) {
  ipcMain.handle(`${channel}-list`, () =>
    fs
      .readdirSync(libraryDir(folder))
      .filter((file) => extensions.includes(path.extname(file).slice(1).toLowerCase()))
      .sort()
      .map((file) => describeFile(file, host)),
  )

  ipcMain.handle(`${channel}-import`, async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    const result = await dialog.showOpenDialog(window, {
      title,
      properties: ['openFile', 'multiSelect'],
      filters: [{ name: 'Supported files', extensions }],
    })
    if (result.canceled) return []
    const stamp = Date.now()
    return result.filePaths.map((source, index) => {
      const safeName = path.basename(source).replace(/[^\w.\- ]+/g, '_')
      const file = `${stamp}-${index}-${safeName}`
      fs.copyFileSync(source, path.join(libraryDir(folder), file))
      return describeFile(file, host)
    })
  })

  ipcMain.handle(`${channel}-remove`, (_event, file) => {
    const target = path.join(libraryDir(folder), path.basename(String(file)))
    if (fs.existsSync(target)) fs.unlinkSync(target)
  })
}

registerLibrary({
  channel: 'backgrounds',
  folder: 'backgrounds',
  host: 'bg',
  extensions: [...IMAGE_EXTENSIONS, ...VIDEO_EXTENSIONS],
  title: 'Add backgrounds',
})
registerLibrary({
  channel: 'media',
  folder: 'media',
  host: 'media',
  extensions: [...IMAGE_EXTENSIONS, ...VIDEO_EXTENSIONS, ...AUDIO_EXTENSIONS],
  title: 'Add media',
})

// Translation packs bundled in the installer (extraResources bible-packs/).
// The renderer cannot fetch them itself: the packaged app loads from
// file://, where a relative fetch fails. Only a plain pack file name is
// accepted, so this can never read outside the packs folder.
ipcMain.handle('bible-pack-read', async (_event, file) => {
  if (typeof file !== 'string' || !/^[A-Za-z0-9_-]+$/.test(file)) return null
  const dir = app.isPackaged
    ? path.join(process.resourcesPath, 'bible-packs')
    : path.join(__dirname, '..', 'packs', 'bundled')
  try {
    return await fs.promises.readFile(path.join(dir, `${file}.json`), 'utf8')
  } catch {
    return null
  }
})

function bundledPacksDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'bible-packs')
    : path.join(__dirname, '..', 'packs', 'bundled')
}

// The inhouse test build bundles every locally held translation, far more
// than the public KJV and WEB. That is how the update flow knows to warn
// that updating replaces it with the public build.
async function isInhouseTestBuild() {
  try {
    const names = await fs.promises.readdir(bundledPacksDir())
    return names.filter((name) => name.endsWith('.json')).length > 2
  } catch {
    return false
  }
}

let lastUpdateCheck = null
ipcMain.handle('update-search', async () => {
  lastUpdateCheck = await updater.checkForUpdate({
    currentVersion: app.getVersion(),
    inhouseTest: await isInhouseTestBuild(),
    fetchImpl: (url, options) => net.fetch(url, options),
  })
  return lastUpdateCheck
})

ipcMain.handle('update-download-install', async (event) => {
  // Re-check so a stale dialog can never install the wrong release.
  const check = await updater.checkForUpdate({
    currentVersion: app.getVersion(),
    inhouseTest: await isInhouseTestBuild(),
    fetchImpl: (url, options) => net.fetch(url, options),
  })
  lastUpdateCheck = check
  if (!check.ok) return { ok: false, error: check.error }
  if (!check.updateAvailable) {
    return { ok: false, error: `Version ${check.current} is already the latest release. Nothing was downloaded.` }
  }
  const outcome = await updater.downloadUpdate({
    asset: check.asset,
    folder: path.join(app.getPath('userData'), 'updates'),
    fetchImpl: (url, options) => net.fetch(url, options),
    onProgress: (fraction) => event.sender.send('update-progress', fraction),
  })
  if (!outcome.ok) return outcome
  const openError = await shell.openPath(outcome.path)
  if (openError) {
    return { ok: false, error: `The update downloaded and verified, but Windows would not open it: ${openError}. It is saved at ${outcome.path}.` }
  }
  return {
    ok: true,
    message: `The version ${check.latest} installer is open. Follow its steps to finish. Your songs, schedules, settings and added Bibles are kept.${outcome.hashVerified ? ' The download matched the SHA-256 hash from GitHub.' : ''}`,
  }
})

ipcMain.handle('get-displays', () => listDisplays())
ipcMain.handle('voice-start', (_event, model) => voice.start(app.getPath('userData'), model, app.isPackaged))
ipcMain.handle('voice-model-status', (_event, model) => voice.modelStatus(app.getPath('userData'), model))
ipcMain.handle('voice-model-download', (event, model) =>
  voice.downloadModel(app.getPath('userData'), model ?? 'base', (fraction) =>
    event.sender.send('voice-model-progress', fraction),
  ),
)
ipcMain.handle('voice-stop', () => voice.stop())
ipcMain.handle('voice-transcribe', (_event, wav) => voice.transcribe(Buffer.from(wav)))
ipcMain.handle('ndi-status', () => ndi.getStatus())
ipcMain.handle('ndi-set', (_event, options) =>
  ndi.setNdi(options, () => liveWindow),
)

if (gotSingleInstanceLock) app.whenReady().then(() => {
  // The in-app title bar carries the menus, so drop the default native
  // menu (File Edit View Window Help). macOS keeps its own, which it
  // needs for the Edit shortcuts.
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null)

  // Re-place the live window when a screen is plugged in or removed: a
  // projector that appears takes the output, and one that disappears
  // drops it back to a window instead of covering the operator. The
  // screen module can only be used once the app is ready.
  screen.on('display-added', () => applyToLiveWindow(liveSettings))
  screen.on('display-removed', () => applyToLiveWindow(liveSettings))

  // Serve user-added backgrounds and media from userData (see libraryDir).
  // The host says which folder: tw-media://bg/<file> or tw-media://media/<file>.
  protocol.handle('tw-media', (request) => {
    const url = new URL(request.url)
    const folder = url.host === 'media' ? 'media' : 'backgrounds'
    const file = path.basename(decodeURIComponent(url.pathname))
    return net.fetch(pathToFileURL(path.join(libraryDir(folder), file)).toString(), {
      headers: request.headers,
    })
  })

  createOperatorWindow()
  void checkForUpdate()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createOperatorWindow()
  })
})

app.on('before-quit', () => {
  quitting = true
  voice.stop()
  void ndi.destroyAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Update check: ask GitHub for the latest release once at startup and
// offer the download page when it is newer than this build. Installing
// the new Setup over the old one keeps user data, which lives in
// userData and IndexedDB, not in the install folder. Silent on any
// failure, and never in development. Help > Search for updates runs the
// same check on demand and can download and open the installer.
async function checkForUpdate() {
  if (!app.isPackaged) return
  const check = await updater.checkForUpdate({
    currentVersion: app.getVersion(),
    inhouseTest: await isInhouseTestBuild(),
    fetchImpl: (url, options) => net.fetch(url, options),
  })
  if (!check.ok || !check.updateAvailable || !check.releaseUrl) return
  const detail = check.inhouseTest
    ? 'This is the inhouse test build with every bundled translation. Updating installs the public build, which bundles only KJV and WEB. Your songs, schedules and added Bibles stay where they are.'
    : 'Download the new installer and run it over this version. Your songs, schedules and downloaded Bibles stay where they are.'
  const { response: choice } = await dialog.showMessageBox({
    type: 'info',
    message: `True Worship ${check.latest} is available.`,
    detail,
    buttons: ['Open download page', 'Later'],
    defaultId: 0,
    cancelId: 1,
  })
  if (choice === 0) await shell.openExternal(check.releaseUrl)
}
