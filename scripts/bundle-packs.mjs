// Stage translation packs into packs/bundled/ for the installer.
// electron-builder copies that folder to bible-packs/ in the app
// resources, and the main process reads packs from there, so bundled
// translations work offline in the packaged Windows app.
//
// Public build (default, used by CI): only public-domain KJV and WEB.
// KJV is fetched from the scrollmapper catalogue, WEB comes from
// packs/WEB.json in this repo.
//
// Private test build: bundle every catalogue pack already present in a
// local folder, for example the raw scrollmapper cache:
//   node scripts/bundle-packs.mjs --all --source /path/to/raw-scrollmapper
// Staged JSON is gitignored and must never be committed or attached to
// a public release, because a local folder may hold copyrighted texts.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'packs', 'bundled')
const args = process.argv.slice(2)
const all = args.includes('--all')
const sourceIndex = args.indexOf('--source')
const source = sourceIndex >= 0 ? args[sourceIndex + 1] : null

mkdirSync(outDir, { recursive: true })
for (const name of readdirSync(outDir)) {
  if (name.endsWith('.json')) rmSync(path.join(outDir, name))
}

const catalogue = readFileSync(path.join(root, 'src/features/bible/packs.ts'), 'utf8')
const files = [...catalogue.matchAll(/file: '([^']+)'/g)].map((match) => match[1])
const staged = []

function stage(file, from) {
  copyFileSync(from, path.join(outDir, `${file}.json`))
  staged.push(file)
}

if (all) {
  if (!source) throw new Error('--all needs --source <folder with pack JSON files>')
  for (const file of files) {
    const from = path.join(source, `${file}.json`)
    if (existsSync(from)) stage(file, from)
    else if (file === 'WEB' && existsSync(path.join(root, 'packs/WEB.json'))) {
      stage(file, path.join(root, 'packs/WEB.json'))
    } else console.warn(`missing locally, skipped: ${file}`)
  }
} else {
  const kjvUrl =
    'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/KJV.json'
  const localKjv = source ? path.join(source, 'KJV.json') : null
  if (localKjv && existsSync(localKjv)) stage('KJV', localKjv)
  else {
    const response = await fetch(kjvUrl)
    if (!response.ok) throw new Error(`KJV download failed: ${response.status}`)
    writeFileSync(path.join(outDir, 'KJV.json'), await response.text())
    staged.push('KJV')
  }
  stage('WEB', path.join(root, 'packs/WEB.json'))
}

if (all) {
  // Extra locally held packs (en_nlt, en_niv, other languages and friends) stage too when
  // the local folder actually has them. Absent files are reported, never
  // invented: the manifest below says exactly what is inside.
  for (const name of readdirSync(source)) {
    if (!/\.json$/i.test(name)) continue
    if (['book_names.json', 'index.json', 'MANIFEST.json'].includes(name)) continue
    const file = name.replace(/\.json$/i, '')
    if (!staged.includes(file)) stage(file, path.join(source, name))
  }
}

const manifest = staged.map((file) => ({
  file,
  bytes: statSync(path.join(outDir, `${file}.json`)).size,
}))
if (all) writeFileSync(
  path.join(outDir, 'MANIFEST.json'),
  JSON.stringify({ build: all ? 'INHOUSE TEST' : 'public', count: staged.length, packs: manifest }, null, 2),
)

const bytes = staged.reduce((sum, file) => sum + statSync(path.join(outDir, `${file}.json`)).size, 0)
console.log(`staged ${staged.length} packs, ${(bytes / 1048576).toFixed(1)} MB: ${staged.join(', ')}`)
