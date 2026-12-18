# Updates and bundled translations

## Why downloads failed in v0.19.0

The KJV pack pointed at `/bible/en_kjv.json`, a path from a local
working copy. That folder was never packaged, and the installed app
loads from `file://`, where fetching a relative path fails anyway.
Every download button that relied on a local path therefore showed
"failed to fetch".

## How it works now

- Translation packs are staged into `packs/bundled/` by
  `scripts/bundle-packs.mjs` and copied by electron-builder into the
  installer resources as `bible-packs/`.
- The main process reads a bundled pack over IPC
  (`readBundledPack`), so bundled translations install offline with
  no network and no `file://` fetch.
- `downloadPack` tries the bundled copy first for every pack, then
  falls back to the HTTPS catalogue with three attempts and a plain
  error message.
- Public build (CI default): bundles only public-domain KJV and WEB,
  12.7 MB staged. Other catalogue packs download over HTTPS.
- Private test build: `node scripts/bundle-packs.mjs --all --source
  <local pack folder>` stages every catalogue pack present locally
  (109 packs, about 852 MB staged at the time of writing), so every
  download button works offline. Staged JSON is gitignored. Never
  commit it and never attach a test installer to a public release,
  because a local folder may hold copyrighted texts.

## Running an update

1. Bump `version` in `package.json`.
2. Merge to `main`, then tag the release, for example `v0.19.1`, and
   push the tag.
3. The Windows installer workflow builds the NSIS installer and
   publishes it to GitHub Releases for that tag.
4. Installed copies check the latest GitHub release at startup. When
   a newer version exists, the app offers the download page.
5. The user runs the new `True-Worship-<version>-Setup.exe` over the
   old install. Songs, schedules, settings and downloaded Bibles are
   kept, because they live in the app data folder and IndexedDB, not
   in the install folder.

There is no silent auto-install yet: the app notifies and links, the
user runs the installer. That keeps unsigned-installer prompts in
the user's hands until code signing is in place.
