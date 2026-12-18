# True Worship

![True Worship logo](assets/logo/object-logo.png)

Free worship presentation software for churches, on Windows, Linux
and macOS. Own code, own design, with the familiar workflow churches
already know. Installers (free to download) are the final release phase.

## Download

Windows installers are published on the
[GitHub Releases page](https://github.com/toluwanibakare/true-worship/releases).
The current installer is unsigned, so Windows SmartScreen may warn on
first download. Choose More info, then Run anyway, only for an
installer downloaded from that page.

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io),
certificate by [SignPath Foundation](https://signpath.org), once
signing is approved and enabled. Team roles, privacy position, and
bundled components disclosure are in
[docs/code-signing.md](docs/code-signing.md).

## Features

- **Schedule** - the ordered service list:
  thumbnail, title and notes line per item, songs expand to show
  their slides, double-click a row to send it live.
- **Songs** - searchable song library with verse structure, plus
  online lyrics search (community results, clearly marked) and a
  downloadable archive of 25,716 public domain hymns that is kept
  on the computer and searches offline.
- **Bible** - scripture lookup by reference and by words, with live
  versions and passages from bible-api.com (public-domain
  translations), one slide per verse, and a + button to add a
  scripture by hand. Public-domain translations can also be downloaded
  whole from "More Available..." and kept offline, and partial editions are
  labelled with what they actually contain. Copyrighted favourites (NLT,
  NKJV, NIV and friends) can be looked up live through API.Bible with
  your own free account key; they are never downloaded. See
  `docs/content-api.md`.
- **Media** - your own images, videos and audio, filtered by kind;
  preview, go live, or play. See `docs/media.md`.
- **Themes** - backgrounds, text colour and size for the output.
- **Live** - preview, Go Live, Logo, Black, Clear, arranged in
  the conventional way: schedule down the left, preview and live
  side by side with their output monitors, resources as a strip
  across the bottom, with a title bar and toolbar on top.
  Light, dark and system themes.
- **Shortcuts** - the keyboard shortcuts operators already know: Page
  Down goes live, Ctrl + B black, Ctrl + L logo, Ctrl + C toggles
  the live text, arrows move slides and schedule items, V/C/number
  + Enter jumps to a verse, chorus or slide. Press ? for the list.
  See `docs/keyboard-shortcuts.md`.
- **Backgrounds** - photos, looping motion backgrounds and your own
  photos and videos, with text kept readable over all of them. Run
  `npm run backgrounds` once after cloning to generate the built-in set.
- **Web** - a built-in browser whose page can be shown live on the
  screen, video and all. See `docs/web-browser.md`.
- **Alerts** - short messages over the live output.
- **Community Songbook** - shared lyrics churches improve together,
  with version history, review and sync (sync service arrives in Phase 3).
- **Import** - move churches off EasyWorship (.ews schedules, Songs.db
  library), OpenSong and OpenLP, plus True Worship's own `.twp`
  format for moving services between computers. See
  `docs/file-formats.md`.
- **Backgrounds** - pre-installed still looks built into the app, plus
  looping motion backgrounds. See `docs/backgrounds.md`.
- **Layouts** - pre-installed slide layouts: Full Screen, Lower Third,
  Upper Third, Left Panel, Centre Card. The preview and the projector
  always match.
- **Alerts** - a scrolling marquee across the top of the live output,
  with speed control, until you hide it.
- **Display** - pick the output monitor (auto picks the projector when
  connected), fullscreen and always-on-top. If the projector is
  unplugged mid-service, the live window moves back to the main display.
- **NDI** - publish the live output as a named NDI source for OBS,
  vMix or Studio Monitor. See `docs/ndi-setup.md`.

See `PROJECT_BRIEF.md` for the full plan, including the content and
licensing approach for Bibles and songs.

## Structure

Folders are arranged by feature, not by generic component type. Each
feature owns its UI and logic under `src/features/<name>/`, and only UI
or types used by two or more features live in `src/shared/`. The rules
are written down in `AGENTS.md`.

```
src/
  app/            App shell: layout and wiring
  features/       schedule, songs, bible, media, themes, live,
                  alerts, songbook, importer
  shared/         components and lib used by 2+ features
```

## Run it

```sh
npm install
npm run electron:dev   # full desktop app, operator + projector windows
npm run dev            # frontend in a browser, for UI work only
npm run build          # typecheck + production build
npm run electron       # run the built desktop app
```

This machine has no display, so the Electron GUI itself is launched and
tested on a machine with a screen; the build and the main process files
are verified here.

## Packaging

```sh
npm run pack      # unpacked app directory
npm run dist:win  # Windows NSIS installer
```

Windows installer builds are wired in `.github/workflows/windows-installer.yml`.
The speech engine is bundled via `extraResources`; the Whisper model downloads
on first use into the app data folder.

## Website

`web/` holds a static site that presents True Worship: features,
screenshots of the real app, how a service runs, moving over from
other tools, the Community Songbook, content licensing, and how to run
it. Open `web/index.html` in a browser, or serve the folder.

## Status

Version 0.19.0. The UI flow works with demo content (public domain:
Amazing Grace, John 3:16 KJV). The main window uses
the conventional worship-software layout: one title bar with the menus, a toolbar under it, the schedule down the
left, the preview's slide list and the live slide grid side by side, the
preview and live output monitors beneath them, and the resources as a
tab strip along the bottom. Every divider can be dragged. Light, dark
and system themes are in. What still needs a real file to finish is full-fidelity
.ews schedule parsing and non-SQLite Songs.db reading (see
`docs/file-formats.md`). Next milestones: SQLite storage, then the
songbook sync service.
