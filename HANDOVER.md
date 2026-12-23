# True Worship Handover

Written 2026-11-09 from a read-only audit; updated 2026-12-18 after packaging work. Build and a Linux `--dir` pack were run and verified. Anything marked "unknown" was not found in the files.

## 1. What this is
Free worship presentation software for churches (songs, scripture, media on a projector, Sunday service schedule), for Windows, Linux and macOS. It follows conventions familiar from other worship software, with its own code and design. Version 0.19.0, desktop installers not yet built. A static marketing site lives in `web/`. Live domain: unknown, not in the files. Repo: https://github.com/toluwanibakare/true-worship.

## 2. Stack and repo map
Electron 32 + React 19 + TypeScript + Vite 6 + Tailwind 4. SQLite via sql.js, NDI output via grandi, jszip for imports. The UI also runs in a plain browser.
- `src/app/` shell only (App.tsx wires everything). `src/features/<name>/` one folder per feature: schedule, songs, bible, media, themes, backgrounds, layouts, preview, live, alerts, display, ndi, songbook, voice, importer, shortcuts, web. `src/shared/{components,lib}` for anything used by two or more features.
- `electron/`: `main.cjs`, `preload.cjs` (typed bridge, declared in `src/electron.d.ts`), `ndi.cjs`, `voice.cjs` (offline Whisper), `splash.html`.
- `packs/` 9 hymn archive JSON files (25,716 public domain hymns) plus `packs/WEB.json` (World English Bible), `samples/`, `assets/` (logo, background generator), `web/` marketing site (static, no build), `docs/` (roadmap, speech-engine, content-api, ndi-setup, file-formats, media, keyboard-shortcuts, web-browser, backgrounds), `PROJECT_BRIEF.md`, `CHANGELOG.md` (616 lines, read the Unreleased section first), `CONTRIBUTING.md`, `NOTICE.md`.
- `.github/workflows/whisper-engine.yml` manual workflow that builds the whisper.cpp speech engine per platform; `.github/workflows/windows-installer.yml` builds the NSIS Windows installer; `electron-builder.yml` packaging config.

## 3. Commands
`npm install`; `npm run dev` (browser UI); `npm run electron:dev` (full desktop app); `npm run build` (`tsc -b && vite build`, this is the typecheck); `npm run electron` (run built app); `npm run pack` (dir pack); `npm run dist:win` (build + Windows NSIS installer); `npm run backgrounds` (python3, generates `public/backgrounds/`, run once after cloning). Website: `python3 -m http.server 8000` inside `web/`. Parser smoke test: `scripts/test-voice.ts` (compile with tsc, run plain Node).

## 4. Git state and release flow
Branch `main`, origin https://github.com/toluwanibakare/true-worship. Uncommitted: `src/features/voice/VoiceBar.tsx`, `src/features/voice/scriptureParser.ts` (fuzzy book name matching, "other books it might have been" suggestions after an unclear scripture, tap to switch) and `AGENTS.md` (84 added lines, owner standing rules). The voice change is unfinished or unreviewed; do not discard it. Only `main` exists, no `staging`. Last commit 2026-11-02.
Flow: push to `staging` (create from current branch if missing), PR staging into main with `gh pr create`, never push main directly, merge only when the owner says so, no AI attribution.

## 5. Current state
Recent: Voice (offline Whisper Listen button, spoken scriptures go live in Auto or wait for Go Live in Manual, song following), speech model downloads on first use with checksum, engine CI workflow, licensed Bibles via API.Bible with the user's own key, 114 public domain Bible packs, hymn archive (parts 1 to 10), songs sidebar, song and slide editors, website walkthrough video.
Unfinished (from `docs/roadmap.md`, in order): Settings dialog, theme editor, full song editor, schedule editing, collections, presentations (PowerPoint/PDF), profiles, output polish, media extras, phone remote, store and online sources (CCLI SongSelect).
Verified problems:
- Installers are wired now (`electron-builder.yml`, `windows-installer.yml`, `npm run dist:win`), with whisper engine bundled via `extraResources` and Grandi unpacked from ASAR. A Linux `--dir` pack was verified; the Windows workflow still needs a run on GitHub Actions and code signing secrets (`WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`) for a signed installer.
- `public/bible/` now bundles only public-domain KJV; the copyrighted/uncopyrighted local thiagobodruk packs are removed from PACKS and WEB is downloadable from `packs/WEB.json`.
- AGENTS.md has two rules numbered 7 and says installers are later; README still says "scaffold stage".
- `easyworship-7-screenshots/` and its zip sit in the folder (git ignored on purpose; never commit). `dist/`, `/release/`, and `/whisper/` are ignored.

## 6. Env vars and services
Env: TW_DEV, TW_WHISPER_SERVER, TW_WHISPER_MODEL (dev and testing only). Features use config in the app: the user's own API.Bible key (kept on their computer, never in the repo). External services: bible-api.com, API.Bible, Hymnary.org and Open Hymnal data, Hugging Face (Whisper `ggml-base.bin` download), GitHub Actions. Songbook sync service (Postgres API) is planned, not built. Hosting for `web/`: unknown.

## 7. Conventions (summary of AGENTS.md and CONTRIBUTING.md)
Feature-first folders; shared only when a second feature uses it; features never import each other (wiring happens in `app/App.tsx` via props); one panel per feature; types live with the feature; features reach Electron only through the preload bridge. Demo data in `shared/lib/demo.ts` is public domain only. Content licensing is part of the code: songs and Bibles carry a source field, never bundle copyrighted lyrics or translations without a licence. Nothing from any other worship program's code, assets or text may be copied. Shortcuts live in `features/shortcuts/shortcuts.ts`. Update README feature list and AGENTS.md when a rule changes.

## 8. Next steps
1. Push `staging`, open the PR into `main`, and run the Windows installer workflow; sign with the Windows certificate secrets.
2. Do a real Windows smoke test (installer, projector window, NDI, Whisper download/listen) with a church machine.
3. Finish the other roadmap blockers before a full pilot: settings, themes, full song editor, schedule editing.
4. AGENTS.md numbering and README scaffold wording still to tidy.

## 9. Open questions for the owner
- Live domain and host for `web/`?
- Is there a release target or first church pilot date?
- Who owns the API.Bible and Hugging Face usage, and code signing certificates?
- Licence choice: wording moved away from "open source" but the LICENSE file is present, confirm intent.


## 2026-12-18 update: bundled translations and update check (v0.19.1)

Root cause of the Windows "failed to fetch" on translation download:
KJV pointed at `/bible/en_kjv.json` from a local working copy that was
never packaged, and the installed app loads from `file://`, where a
relative fetch fails. Fix: packs are staged by
`scripts/bundle-packs.mjs` into `packs/bundled/` (gitignored),
electron-builder copies them to `bible-packs/` in the installer
resources, and the main process serves them over IPC
(`readBundledPack`). `downloadPack` tries bundled first for every
pack, then HTTPS with three attempts. Public CI bundles only
public-domain KJV and WEB (12.7 MB). A private test build stages the
whole local catalogue with `--all --source <folder>` (109 packs,
about 852 MB) and must never be committed or published as a public
release. Update flow: bump version, merge, push a `v*` tag, the
Windows workflow publishes the installer to GitHub Releases, the app
checks the latest release at startup and offers the download page,
and installing over the old copy preserves user data. No silent
auto-install yet. Detail in `docs/updates.md`.

## 2026-12-23 update: inhouse test, Help menu, publisher, splash logo

Help menu now has Search for updates and About True Worship. Search for
updates checks the real GitHub latest release (API first, releases page
redirect fallback when the API rate-limits), compares versions, shows
current and latest, and on a newer release downloads the Setup exe to
the app data updates folder, verifies size and SHA-256 when GitHub
provides a digest, then opens the installer for the user to confirm.
Logic lives in `electron/update.cjs`, tests in `scripts/test-update.mjs`.
When the bundled pack count is over 2 the build is treated as the
inhouse test build and the update dialog and startup check warn that
updating installs the public KJV and WEB only build.

Publisher metadata is Zyntract Solutions: package author, copyright,
and `win.signtoolOptions.publisherName` in `electron-builder.yml`.
In-app credit is the exact wording "powered by Zyntract Solutions" in
the footer, splash, About modal and website footer. Metadata does not
sign anything: SmartScreen and UAC still say Unknown publisher until a
code signing certificate issued to Zyntract Solutions signs the
installer. SignPath declined on 2026-12-19.

Splash logo root cause: `electron/splash.html` loads
`../assets/logo/logo.png`, but electron-builder only packaged
`assets/logo/object-logo.png`, so the splash image was missing in the
installed app. `assets/logo/logo.png` is now in `files`, verified in
the packaged asar and by rendering the splash.

Inhouse test build: `VITE_INHOUSE_TEST=1` adds the locally held
en_* catalogue entries (NLT, NIV, ESV, NKJV and friends) to the pack
list, and `scripts/bundle-packs.mjs --all --source <folder>` stages
every catalogue pack plus any en_*.json present in that folder, with a
MANIFEST.json. On 2026-12-23 the local raw-scrollmapper folder held
the 109 catalogue packs (851.6 MB) and no en_*.json files, so NLT and
the other en_* texts were not inside that build. They stage
automatically once the en_*.json files are in the source folder.
Never commit staged packs or publish an inhouse installer.

Update 2026-12-23: the inhouse pack list now covers every locally held
version, not only the first 19 en_* entries. Extra English versions and
other-language versions from the local index are listed behind
VITE_INHOUSE_TEST=1, and bundle-packs --all stages any extra pack JSON
in the source folder (book_names.json, index.json and MANIFEST.json are
metadata and are skipped). Staged packs stay gitignored, never committed
and never published.
