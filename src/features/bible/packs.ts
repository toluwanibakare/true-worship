/**
 * Feature: bible — downloadable Bibles ("packs").
 *
 * A pack is a whole translation, stored on this computer once the user
 * adds it, so every verse is listed and searchable offline. Only the
 * versions the user picks are downloaded, one at a time.
 *
 * Source: the scrollmapper/bible_databases project on GitHub, which
 * publishes each translation as one JSON file for exactly this use
 * (https://github.com/scrollmapper/bible_databases, MIT-licensed
 * project). Its catalogue mixes licences, so this list is an allowlist
 * of translations that are public domain or freely licensed for this
 * use: the user is never offered a copyrighted translation here. The
 * licence shown for each pack comes from the CrossWire SWORD module
 * record for the same text, or from its publication age where
 * CrossWire has no record. Copyrighted translations still only arrive
 * through a licensed route (see docs/content-api.md).
 *
 * Coverage is honest, not assumed. Many source files carry a full
 * book template with empty text for books the translation does not
 * cover, so every file was downloaded and checked verse by verse:
 * a pack only claims the books that actually have text, partial
 * editions are labelled as partial (a New Testament, the Old
 * Testament, the New Testament and Psalms), and a book with no text
 * is left out of the stored pack. The American King James Version
 * was in an earlier list and is removed: its licence record is
 * copyrighted, free for non-commercial distribution only.
 *
 * Packs live in IndexedDB (a whole Bible is several megabytes, too much
 * for localStorage), under the "tw-bibles" database.
 */

const BASE =
  'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/'

export type PackInfo = {
  id: string
  name: string
  language: string
  /** The id bible-api.com uses for the same text, when it differs, so it is not offered twice. */
  onlineId?: string
  /** Short name shown with a verse, e.g. KJV. */
  abbr: string
  /** Licence the text is offered under, shown in the list. */
  license: string
  /** What the edition actually contains, e.g. Full Bible, New Testament and Psalms. */
  coverage: string
  /** File name on the source, without .json. */
  file: string
  /** Where to fetch the pack from: 'local' reads the bundled public-domain file /bible/<file>.json. */
  source?: 'scrollmapper' | 'bundled'
  /** Full download URL, when the pack comes from neither the scrollmapper
      catalogue nor the bundled files (the World English Bible, converted
      from eBible USFM into the scrollmapper shape and kept in this repo
      at packs/WEB.json). */
  url?: string
}

export const PACKS: PackInfo[] = [
  // Public-domain KJV bundled inside the installer (bible-packs/KJV.json).
  { id: 'local-kjv', abbr: 'KJV', name: 'King James Version', language: 'English', license: 'Public Domain', coverage: 'Full Bible', file: 'KJV', source: 'bundled' },
  // World English Bible, downloaded once from this repo's packs/WEB.json.
  { id: 'web', abbr: 'WEB', name: 'World English Bible', language: 'English', license: 'Public Domain', coverage: 'Full Bible', file: 'WEB', source: 'bundled', url: 'https://raw.githubusercontent.com/toluwanibakare/true-worship/main/packs/WEB.json' },
  { id: 'acv', abbr: 'ACV', name: "A Conservative Version", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'ACV' },
  { id: 'cpdv', abbr: 'CPDV', name: "Catholic Public Domain Version", language: "English", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'CPDV' },
  { id: 'jps', abbr: 'JPS', name: "Jewish Publication Society (1917)", language: "English", license: "Public Domain", coverage: "Old Testament", file: 'JPS' },
  { id: 'kjva', abbr: 'KJVA', name: "King James Version with Apocrypha", language: "English", license: "Public Domain", coverage: "Full Bible with Apocrypha", file: 'KJVA' },
  { id: 'kjvpce', abbr: 'KJV PCE', name: "King James Version, Pure Cambridge Edition", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'KJVPCE' },
  { id: 'nheb', abbr: 'NHEB', name: "New Heart English Bible", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'NHEB' },
  { id: 'nhebje', abbr: 'NHEB JE', name: "New Heart English Bible, Jehovah Edition", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'NHEBJE' },
  { id: 'nhebme', abbr: 'NHEB ME', name: "New Heart English Bible, Messianic Edition", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'NHEBME' },
  { id: 'oeb', onlineId: 'oeb-us', abbr: 'OEB', name: "Open English Bible", language: "English", license: "Public Domain (CC0)", coverage: "New Testament and Psalms", file: 'OEB' },
  { id: 'oeb-cw', abbr: 'OEB-CW', name: "Open English Bible, Commonwealth Edition", language: "English (UK)", license: "Public Domain (CC0)", coverage: "New Testament and Psalms", file: 'OEBcth' },
  { id: 'rlt', abbr: 'RLT', name: "Revised Literal Translation", language: "English", license: "Free (GPL)", coverage: "Full Bible", file: 'RLT' },
  { id: 'rnkjv', abbr: 'RNKJV', name: "Restored Name King James Version", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'RNKJV' },
  { id: 'rwebster', abbr: 'RWebster', name: "Revised Webster Version (1833)", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'RWebster' },
  { id: 'rotherham', abbr: 'Rotherham', name: "Rotherham Emphasised Bible", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'Rotherham' },
  { id: 'ukjv', abbr: 'UKJV', name: "Updated King James Version", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'UKJV' },
  { id: 'webster', abbr: 'Webster', name: "Webster's Bible", language: "English", license: "Public Domain", coverage: "Full Bible", file: 'Webster' },
  { id: 'anderson', abbr: 'Anderson', name: "Anderson New Testament (1864)", language: "English", license: "Public Domain", coverage: "New Testament", file: 'Anderson' },
  { id: 'haweis', abbr: 'Haweis', name: "Haweis New Testament (1795)", language: "English", license: "Public Domain", coverage: "New Testament", file: 'Haweis' },
  { id: 'noyes', abbr: 'Noyes', name: "Noyes Translation (1869)", language: "English", license: "Public Domain", coverage: "Job to Malachi and the New Testament", file: 'Noyes' },
  { id: 'twenty', abbr: 'TCNT', name: "Twentieth Century New Testament", language: "English", license: "Public Domain", coverage: "New Testament", file: 'Twenty' },
  { id: 'tyndale', abbr: 'Tyndale', name: "Tyndale Bible (1525/1530)", language: "English", license: "Public Domain", coverage: "Genesis and parts of the New Testament", file: 'Tyndale' },
  { id: 'wycliffe', abbr: 'Wycliffe', name: "Wycliffe Bible (c. 1395)", language: "English", license: "Public Domain", coverage: "Full Bible with Apocrypha", file: 'Wycliffe' },
  { id: 'alb', abbr: 'Alb', name: "Albanian Bible", language: "Albanian", license: "Public Domain", coverage: "Full Bible", file: 'Alb' },
  { id: 'armeastern', abbr: 'ArmE', name: "Eastern Armenian Bible", language: "Armenian", license: "Public Domain", coverage: "Genesis, Exodus and the Gospels", file: 'ArmEastern' },
  { id: 'burjudson', abbr: 'Judson', name: "Judson Burmese Bible (1835)", language: "Burmese", license: "Public Domain", coverage: "Full Bible", file: 'BurJudson' },
  { id: 'cebpinadayag', abbr: 'Ceb', name: "Cebuano Pinadayag", language: "Cebuano", license: "Public Domain", coverage: "Full Bible", file: 'CebPinadayag' },
  { id: 'cherokee', abbr: 'Cherokee', name: "Cherokee New Testament (1860)", language: "Cherokee", license: "Public Domain", coverage: "New Testament", file: 'Che1860' },
  { id: 'cuv', abbr: 'CUV', name: "Chinese Union Version (Traditional)", language: "Chinese", license: "Public Domain", coverage: "Full Bible", file: 'ChiUn' },
  { id: 'chiunl', abbr: 'CUVL', name: "Chinese Union Version (Literary)", language: "Chinese", license: "Public Domain", coverage: "Full Bible", file: 'ChiUnL' },
  { id: 'cslelizabeth', abbr: 'CSl', name: "Church Slavonic Elizabeth Bible (1757)", language: "Church Slavonic", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'CSlElizabeth' },
  { id: 'copsah', abbr: 'CopSah', name: "Sahidic Coptic Bible", language: "Coptic (Sahidic)", license: "CC BY-SA", coverage: "68 books, partial text", file: 'CopSahBible2' },
  { id: 'crosaric', abbr: 'Saric', name: "Croatian Bible, Ivan Saric", language: "Croatian", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'CroSaric' },
  { id: 'bkr', abbr: 'BKR', name: "Bible kralicka", language: "Czech", license: "Public Domain", coverage: "Full Bible", file: 'CzeBKR' },
  { id: 'da1871', abbr: 'Da1871', name: "Danish Bible (OT 1871, NT 1907)", language: "Danish", license: "Public Domain", coverage: "Full Bible", file: 'DaOT1871NT1907' },
  { id: 'beamrk', abbr: 'BeaMRK', name: "Gospel of Mark in Danezaa (Beaver)", language: "Danezaa", license: "Public Domain", coverage: "Mark", file: 'BeaMRK' },
  { id: 'dutsvv', abbr: 'SVV', name: "Dutch Statenvertaling", language: "Dutch", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'DutSVV' },
  { id: 'dutsvva', abbr: 'SVVA', name: "Dutch Statenvertaling with Apocrypha", language: "Dutch", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'DutSVVA' },
  { id: 'canisius', abbr: 'Canisius', name: "Petrus Canisius Translation (1939)", language: "Dutch", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'NlCanisius1939' },
  { id: 'vlsjo', abbr: 'VlsJo', name: "New Testament, Nicolaas De Jonge", language: "West Flemish", license: "Public Domain", coverage: "New Testament", file: 'vlsJoNT' },
  { id: 'esperanto', abbr: 'Esp', name: "Esperanto Londona Biblio", language: "Esperanto", license: "Public Domain", coverage: "Full Bible", file: 'Esperanto' },
  { id: 'est', abbr: 'Est', name: "Estonian Bible (1739)", language: "Estonian", license: "Public Domain", coverage: "Genesis and the New Testament", file: 'Est' },
  { id: 'finbiblia', abbr: 'Fin1776', name: "Finnish Biblia (1776)", language: "Finnish", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'FinBiblia' },
  { id: 'finpr', abbr: 'FinPR', name: "Finnish Pyha Raamattu (1933/1938)", language: "Finnish", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'FinPR' },
  { id: 'frebbb', abbr: 'BBB', name: "French Bible Bovet Bonnet (1900)", language: "French", license: "Public Domain", coverage: "Full Bible", file: 'FreBBB' },
  { id: 'frebdm', abbr: 'Martin', name: "Bible David Martin (1744)", language: "French", license: "Public Domain", coverage: "Full Bible", file: 'FreBDM1744' },
  { id: 'frecrampon', abbr: 'Crampon', name: "La Bible Augustin Crampon (1923)", language: "French", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'FreCrampon' },
  { id: 'fregeneve', abbr: 'Geneve', name: "Geneva New Testament (1669)", language: "French", license: "Public Domain", coverage: "New Testament", file: 'FreGeneve1669' },
  { id: 'frejnd', abbr: 'JND', name: "Bible J.N. Darby (French)", language: "French", license: "Public Domain", coverage: "Full Bible", file: 'FreJND' },
  { id: 'frelxx', abbr: 'LXXFr', name: "French Septuagint, Giguet (1872)", language: "French", license: "Public Domain", coverage: "Old Testament (Septuagint)", file: 'FreLXX' },
  { id: 'frelxxgiguet', abbr: 'LXXG', name: "French Septuagint, Giguet (1872), alternate edition", language: "French", license: "Public Domain", coverage: "Old Testament (Septuagint)", file: 'FreLXXGiguet' },
  { id: 'freoltramare', abbr: 'Oltramare', name: "New Testament, Oltramare (1874)", language: "French", license: "Public Domain", coverage: "New Testament", file: 'FreOltramare1874' },
  { id: 'frepgr', abbr: 'PGR', name: "Bible Perret-Gentil et Rilliet", language: "French", license: "Public Domain", coverage: "Full Bible", file: 'FrePGR' },
  { id: 'frestapfer', abbr: 'Stapfer', name: "New Testament, Stapfer (1889)", language: "French", license: "Public Domain", coverage: "New Testament", file: 'FreStapfer1889' },
  { id: 'fresynodale', abbr: 'Synodale', name: "New Testament, Version Synodale (1921), with Psalms", language: "French", license: "Public Domain", coverage: "New Testament and Psalms", file: 'FreSynodale1921' },
  { id: 'geralbrecht', abbr: 'Albrecht', name: "Albrecht New Testament and Psalms", language: "German", license: "Public Domain", coverage: "New Testament and Psalms", file: 'GerAlbrecht' },
  { id: 'gerbolut', abbr: 'Luther', name: "Luther Bible (1545), modern spelling", language: "German", license: "Public Domain", coverage: "Full Bible", file: 'GerBoLut' },
  { id: 'gerelb1871', abbr: 'Elb1871', name: "Elberfelder Bible (1871)", language: "German", license: "Public Domain", coverage: "Full Bible", file: 'GerElb1871' },
  { id: 'gerelb1905', abbr: 'Elb1905', name: "Elberfelder Bible (1905)", language: "German", license: "Public Domain", coverage: "Full Bible", file: 'GerElb1905' },
  { id: 'gergruenewald', abbr: 'Grunewald', name: "Grunewald Bible (1924)", language: "German", license: "Public Domain", coverage: "Full Bible", file: 'GerGruenewald' },
  { id: 'germenge', abbr: 'Menge', name: "Menge Bible (1939)", language: "German", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'GerMenge' },
  { id: 'geroffbist', abbr: 'OffBiSt', name: "Offene Bibel, Study Edition", language: "German", license: "CC BY-SA 4.0", coverage: "55 books, partial text", file: 'GerOffBiSt' },
  { id: 'gertafel', abbr: 'Tafel', name: "Tafel Bible (1911)", language: "German", license: "Public Domain", coverage: "56 books", file: 'GerTafel' },
  { id: 'gertextbibel', abbr: 'Textbibel', name: "Textbibel (1906)", language: "German", license: "Public Domain", coverage: "Full Bible", file: 'GerTextbibel' },
  { id: 'gerzurcher', abbr: 'Zurcher', name: "Zurich Bible (1931)", language: "German", license: "Public Domain", coverage: "Full Bible", file: 'GerZurcher' },
  { id: 'wulfila', abbr: 'Wulfila', name: "Wulfila Gothic Bible", language: "Gothic", license: "Public Domain", coverage: "18 books, surviving fragments", file: 'Wulfila' },
  { id: 'grevamvas', abbr: 'Vamvas', name: "Vamvas Greek Bible (1850)", language: "Greek", license: "Public Domain", coverage: "Full Bible", file: 'GreVamvas' },
  { id: 'statresgnt', abbr: 'SRGNT', name: "Statistical Restoration Greek New Testament", language: "Greek (Ancient)", license: "CC BY 4.0", coverage: "New Testament", file: 'StatResGNT' },
  { id: 'haitian', abbr: 'Haitian', name: "Haitian Creole Bible", language: "Haitian Creole", license: "Public Domain", coverage: "Full Bible", file: 'Haitian' },
  { id: 'mapm', abbr: 'MapM', name: "Miqra al pi ha-Mesorah", language: "Hebrew (Ancient)", license: "CC BY-SA 4.0", coverage: "Old Testament", file: 'MapM' },
  { id: 'wlc', abbr: 'WLC', name: "Westminster Leningrad Codex", language: "Hebrew (Ancient)", license: "Public Domain", coverage: "Old Testament", file: 'WLC' },
  { id: 'hunkar', abbr: 'Karoli', name: "Karoli Bible (1908)", language: "Hungarian", license: "Public Domain", coverage: "Full Bible", file: 'HunKar' },
  { id: 'japbungo', abbr: 'Bungo', name: "Japanese Bungo Bible", language: "Japanese", license: "Public Domain", coverage: "Full Bible", file: 'JapBungo' },
  { id: 'japdenmo', abbr: 'Denmo', name: "Japanese Denmo Bible", language: "Japanese", license: "Public Domain", coverage: "13 books of the New Testament", file: 'JapDenmo' },
  { id: 'japkougo', abbr: 'Kougo', name: "Japanese Kougo Bible (1954/1955)", language: "Japanese", license: "Public Domain", coverage: "Full Bible", file: 'JapKougo' },
  { id: 'klv', abbr: 'KLV', name: "Klingon Language Version (from the World English Bible)", language: "Klingon", license: "Public Domain", coverage: "Full Bible", file: 'KLV' },
  { id: 'korrv', abbr: 'KorRV', name: "Korean Revised Version", language: "Korean", license: "Public Domain", coverage: "Full Bible", file: 'KorRV' },
  { id: 'clementine', abbr: 'Clementine', name: "Clementine Latin Vulgate", language: "Latin", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'VulgClementine' },
  { id: 'vulgconte', abbr: 'VulgConte', name: "Clementine Vulgate, Conte edition", language: "Latin", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'VulgConte' },
  { id: 'vulghetz', abbr: 'VulgHetz', name: "Clementine Vulgate, Hetzenauer edition", language: "Latin", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'VulgHetzenauer' },
  { id: 'vulgsistine', abbr: 'VulgSist', name: "Sistine Vulgate", language: "Latin", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'VulgSistine' },
  { id: 'vulgate', abbr: 'Vulgate', name: "Latin Vulgate", language: "Latin", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'Vulgate' },
  { id: 'lvgluck', abbr: 'Gluck', name: "Latvian Gluck Bible, 8th edition", language: "Latvian", license: "Public Domain", coverage: "Full Bible", file: 'LvGluck8' },
  { id: 'mg1865', abbr: 'Mg1865', name: "Malagasy Bible (1865)", language: "Malagasy", license: "Public Domain", coverage: "Full Bible", file: 'Mg1865' },
  { id: 'mal1910', abbr: 'Mal1910', name: "Sathyavedapusthakam (Malayalam, 1910)", language: "Malayalam", license: "Public Domain", coverage: "Full Bible", file: 'Mal1910' },
  { id: 'manx', abbr: 'Manx', name: "Manx Gaelic Scripture Portions", language: "Manx", license: "Public Domain", coverage: "Esther, Jonah, Matthew, Luke and John", file: 'ManxGaelic' },
  { id: 'norsmb', abbr: 'NorSMB', name: "Studentmallagsbibelen (1921)", language: "Norwegian (Nynorsk)", license: "Public Domain", coverage: "Full Bible", file: 'NorSMB' },
  { id: 'norsk', abbr: 'Norsk', name: "Bibelen pa Norsk (1930)", language: "Norwegian (Bokmal)", license: "Public Domain", coverage: "Full Bible", file: 'Norsk' },
  { id: 'pohnold', abbr: 'Pohn', name: "Old Pohnpeian Bible", language: "Pohnpeian", license: "Public Domain", coverage: "New Testament and Psalms", file: 'PohnOld' },
  { id: 'polgdanska', abbr: 'Gdanska', name: "Polish Gdansk Bible (1881)", language: "Polish", license: "Public Domain", coverage: "Full Bible", file: 'PolGdanska' },
  { id: 'porblivre', abbr: 'BLivre', name: "Biblia Livre", language: "Portuguese", license: "CC BY 3.0", coverage: "Full Bible", file: 'PorBLivre' },
  { id: 'porblivretr', abbr: 'BLivreTR', name: "Biblia Livre, Textus Receptus", language: "Portuguese", license: "CC BY 3.0", coverage: "Full Bible", file: 'PorBLivreTR' },
  { id: 'pornva', abbr: 'PorNVA', name: "Biblia Nova Versao de Acesso Livre", language: "Portuguese", license: "CC BY-SA 4.0", coverage: "Full Bible", file: 'PorNVA' },
  { id: 'rusmakarij', abbr: 'Makarij', name: "Makarij Pentateuch (Russian)", language: "Russian", license: "Public Domain", coverage: "Pentateuch", file: 'RusMakarij' },
  { id: 'synodal', abbr: 'Synodal', name: "Russian Synodal Translation", language: "Russian", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'RusSynodal' },
  { id: 'srkdekavski', abbr: 'SrKD', name: "Serbian Bible, Danicic-Karadzic (Ekavian)", language: "Serbian", license: "Public Domain", coverage: "Full Bible", file: 'SrKDEkavski' },
  { id: 'srkdijekav', abbr: 'SrKDI', name: "Serbian Bible, Danicic-Karadzic (Ijekavian)", language: "Serbian", license: "Public Domain", coverage: "Full Bible", file: 'SrKDIjekav' },
  { id: 'slostritar', abbr: 'Stritar', name: "Stritar New Testament and Psalms (1882)", language: "Slovenian", license: "Public Domain", coverage: "New Testament and Psalms", file: 'SloStritar' },
  { id: 'spaplatense', abbr: 'Platense', name: "Biblia Platense (Straubinger)", language: "Spanish", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'SpaPlatense' },
  { id: 'sparv', abbr: 'RV1909', name: "Reina-Valera (1909)", language: "Spanish", license: "Public Domain", coverage: "Full Bible", file: 'SpaRV' },
  { id: 'sparv1865', abbr: 'RV1865', name: "Reina-Valera (1865)", language: "Spanish", license: "Public Domain", coverage: "Full Bible", file: 'SpaRV1865' },
  { id: 'swe1917', abbr: 'Swe1917', name: "Swedish Bible (1917)", language: "Swedish", license: "Public Domain", coverage: "Full Bible with Deuterocanon", file: 'Swe1917' },
  { id: 'swekarlxii', abbr: 'KarlXII', name: "Swedish Karl XII Bible (1703)", language: "Swedish", license: "Public Domain", coverage: "44 books", file: 'SweKarlXII' },
  { id: 'swekarlxii1873', abbr: 'KarlXII1873', name: "Swedish Karl XII Bible (1873)", language: "Swedish", license: "Public Domain", coverage: "Full Bible", file: 'SweKarlXII1873' },
  { id: 'peshitta', abbr: 'Peshitta', name: "Syriac Peshitta", language: "Syriac", license: "Public Domain", coverage: "New Testament", file: 'Peshitta' },
  { id: 'tagangbiblia', abbr: 'Tag', name: "Philippine Bible (1905)", language: "Tagalog", license: "Public Domain", coverage: "Full Bible", file: 'TagAngBiblia' },
  { id: 'ukrogienko', abbr: 'Ogienko', name: "Ukrainian Bible, Ohienko", language: "Ukrainian", license: "Public Domain", coverage: "Full Bible", file: 'UkrOgienko' },
  { id: 'viet', abbr: 'Viet', name: "Vietnamese Bible (1934)", language: "Vietnamese", license: "Public Domain", coverage: "Full Bible", file: 'Viet' },
]

// Inhouse test build only (VITE_INHOUSE_TEST=1 at build time): the extra
// translations held locally, bundled offline from the local pack folder.
// They are never in the public catalogue or public installer. The files
// must be staged by scripts/bundle-packs.mjs --all; a missing file simply
// fails its download honestly instead of pretending to be present.
const INHOUSE_PACKS: PackInfo[] = [
  { id: 'local-nlt', abbr: 'NLT', name: 'New Living Translation', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_nlt', source: 'bundled' },
  { id: 'local-niv', abbr: 'NIV', name: 'New International Version', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_niv', source: 'bundled' },
  { id: 'local-esv', abbr: 'ESV', name: 'English Standard Version', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_esv', source: 'bundled' },
  { id: 'local-nkjv', abbr: 'NKJV', name: 'New King James Version', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_nkjv', source: 'bundled' },
  { id: 'local-nasb', abbr: 'NASB', name: 'New American Standard Bible', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_nasb', source: 'bundled' },
  { id: 'local-csb', abbr: 'CSB', name: 'Christian Standard Bible', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_csb', source: 'bundled' },
  { id: 'local-amp', abbr: 'AMP', name: 'Amplified Bible', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_amp', source: 'bundled' },
  { id: 'local-asv', abbr: 'ASV', name: 'American Standard Version (1901)', language: 'English', license: 'Public Domain', coverage: 'Full Bible', file: 'en_asv', source: 'bundled' },
  { id: 'local-bsb', abbr: 'BSB', name: 'Berean Standard Bible', language: 'English', license: 'Public Domain (CC0)', coverage: 'Full Bible', file: 'en_bsb', source: 'bundled' },
  { id: 'local-cev', abbr: 'CEV', name: 'Contemporary English Version', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_cev', source: 'bundled' },
  { id: 'local-darby', abbr: 'Darby', name: 'Darby Bible (1889)', language: 'English', license: 'Public Domain', coverage: 'Full Bible', file: 'en_darby', source: 'bundled' },
  { id: 'local-dra', abbr: 'DRC', name: 'Douay-Rheims (Challoner)', language: 'English', license: 'Public Domain', coverage: 'Full Bible', file: 'en_dra', source: 'bundled' },
  { id: 'local-fbv', abbr: 'FBV', name: 'Free Bible Version', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_fbv', source: 'bundled' },
  { id: 'local-gnv', abbr: 'Geneva', name: 'Geneva Bible (1599)', language: 'English', license: 'Public Domain', coverage: 'Full Bible', file: 'en_gnv', source: 'bundled' },
  { id: 'local-gnt', abbr: 'GNT', name: 'Good News Translation', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_gnt', source: 'bundled' },
  { id: 'local-leb', abbr: 'LEB', name: 'Lexham English Bible', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_leb', source: 'bundled' },
  { id: 'local-lsv', abbr: 'LSV', name: 'Literal Standard Version', language: 'English', license: 'Inhouse test only', coverage: 'Full Bible', file: 'en_lsv', source: 'bundled' },
  { id: 'local-bbe', abbr: 'BBE', name: 'Bible in Basic English', language: 'English', license: 'Public Domain', coverage: 'Full Bible', file: 'en_bbe', source: 'bundled' },
  { id: 'local-ylt', abbr: 'YLT', name: "Young's Literal Translation (1898)", language: 'English', license: 'Public Domain', coverage: 'Full Bible', file: 'en_ylt98', source: 'bundled' },
  // Every other locally held version (extra English and other languages),
  // names from the local index. Inhouse test only, never public.
  { id: 'local-en_engrv', abbr: "ENGRV", name: "Revised Version 1885", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_engrv', source: 'bundled' },
  { id: 'local-en_jub', abbr: "JUB", name: "Jubilee Bible", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_jub', source: 'bundled' },
  { id: 'local-en_kjv', abbr: "KJV", name: "King James Version", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_kjv', source: 'bundled' },
  { id: 'local-en_kjva', abbr: "KJVA", name: "King James Version with Apocrypha", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_kjva', source: 'bundled' },
  { id: 'local-en_kjvcpb', abbr: "KJVCPB", name: "The Cambridge Paragraph Bible of the Authorized English Version", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_kjvcpb', source: 'bundled' },
  { id: 'local-en_mbsb', abbr: "MBSB", name: "Majority Standard Bible", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_mbsb', source: 'bundled' },
  { id: 'local-en_nmv', abbr: "NMV", name: "New Messianic Version Bible", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_nmv', source: 'bundled' },
  { id: 'local-en_t4t', abbr: "T4T", name: "A Translation for Translators", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_t4t', source: 'bundled' },
  { id: 'local-en_tojb2011', abbr: "TOJB2011", name: "The Orthodox Jewish Bible", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_tojb2011', source: 'bundled' },
  { id: 'local-en_wbms', abbr: "WBMS", name: "Wycliffe's Bible with Modern Spelling", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_wbms', source: 'bundled' },
  { id: 'local-en_web', abbr: "WEB", name: "World English Bible (American Edition)", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_web', source: 'bundled' },
  { id: 'local-en_webbe', abbr: "WEBBE", name: "World English Bible (British Edition)", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_webbe', source: 'bundled' },
  { id: 'local-en_webu', abbr: "WEBU", name: "World English Bible Updated", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_webu', source: 'bundled' },
  { id: 'local-en_webus', abbr: "WEBUS", name: "World English Bible, American English Edition, without Strong's numbers", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_webus', source: 'bundled' },
  { id: 'local-en_wmb', abbr: "WMB", name: "World Messianic Bible (American English)", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_wmb', source: 'bundled' },
  { id: 'local-en_wmbbe', abbr: "WMBBE", name: "World Messianic Bible (British Edition)", language: "English", license: 'Inhouse test only', coverage: "Full Bible", file: 'en_wmbbe', source: 'bundled' },
  { id: 'local-af_afr53', abbr: "AFR53", name: "Afrikaans 1933/1953", language: "Afrikaans", license: 'Inhouse test only', coverage: "Full Bible", file: 'af_afr53', source: 'bundled' },
  { id: 'local-ak_wakna', abbr: "WAKNA", name: "Akuapem Twi Contemporary Bible", language: "Akan", license: 'Inhouse test only', coverage: "Full Bible", file: 'ak_wakna', source: 'bundled' },
  { id: 'local-ar_kehm', abbr: "KEHM", name: "Ketab El Hayat Majani", language: "Arabic", license: 'Inhouse test only', coverage: "Full Bible", file: 'ar_kehm', source: 'bundled' },
  { id: 'local-as_irvasm', abbr: "IRVASM", name: "Indian Revised Version (IRV) Assamese 2019", language: "Assamese", license: 'Inhouse test only', coverage: "Full Bible", file: 'as_irvasm', source: 'bundled' },
  { id: 'local-be_bbl', abbr: "BBL", name: "B\u00edblia (tradu\u00e7\u00e3o de V. Semukha)", language: "Belarusian", license: 'Inhouse test only', coverage: "Full Bible", file: 'be_bbl', source: 'bundled' },
  { id: 'local-bg_vbg', abbr: "VBG", name: "Veren", language: "Bulgarian", license: 'Inhouse test only', coverage: "Full Bible", file: 'bg_vbg', source: 'bundled' },
  { id: 'local-bi_obbr', abbr: "OBBR", name: "Open Bislama Bible Revised", language: "Bislama", license: 'Inhouse test only', coverage: "Full Bible", file: 'bi_obbr', source: 'bundled' },
  { id: 'local-bn_irvben', abbr: "IRVBEN", name: "Indian Revised Version (IRV) Bengali", language: "Bengali", license: 'Inhouse test only', coverage: "Full Bible", file: 'bn_irvben', source: 'bundled' },
  { id: 'local-ca_bci', abbr: "BCI", name: "B\u00edblia Catalana Interconfessional", language: "Catalan", license: 'Inhouse test only', coverage: "Full Bible", file: 'ca_bci', source: 'bundled' },
  { id: 'local-ceb_oapd', abbr: "OAPD", name: "Ang Pulong sa Dios", language: "Cebuano", license: 'Inhouse test only', coverage: "Full Bible", file: 'ceb_oapd', source: 'bundled' },
  { id: 'local-ckb_okss', abbr: "OKSS", name: "Kurdi Sorani Standard Version", language: "Central Kurdish", license: 'Inhouse test only', coverage: "Full Bible", file: 'ckb_okss', source: 'bundled' },
  { id: 'local-cs_bkr', abbr: "BKR", name: "Bible Kralick\u00e1 1613", language: "Czech", license: 'Inhouse test only', coverage: "Full Bible", file: 'cs_bkr', source: 'bundled' },
  { id: 'local-de_sch1951', abbr: "SCH1951", name: "Schlachter 1951", language: "German", license: 'Inhouse test only', coverage: "Full Bible", file: 'de_sch1951', source: 'bundled' },
  { id: 'local-ee_oal', abbr: "OAL", name: "Ewe Contemporary Scriptures", language: "Ewe", license: 'Inhouse test only', coverage: "Full Bible", file: 'ee_oal', source: 'bundled' },
  { id: 'local-el_fpb', abbr: "FPB", name: "Modern Greek (Demotic)", language: "Greek", license: 'Inhouse test only', coverage: "Full Bible", file: 'el_fpb', source: 'bundled' },
  { id: 'local-eo_esp', abbr: "ESP", name: "Esperanto (La Sankta Biblio 1926)", language: "Esperanto", license: 'Inhouse test only', coverage: "Full Bible", file: 'eo_esp', source: 'bundled' },
  { id: 'local-es_rvr1960', abbr: "RVR1960", name: "Reina Valera 1960", language: "Spanish", license: 'Inhouse test only', coverage: "Full Bible", file: 'es_rvr1960', source: 'bundled' },
  { id: 'local-et_opkek', abbr: "OPKEK", name: "Vaba kasutusega Uus Testament, P\u00fchakiri kaasaegses eesti keeles", language: "Estonian", license: 'Inhouse test only', coverage: "27 books", file: 'et_opkek', source: 'bundled' },
  { id: 'local-eu_bhnt', abbr: "BHNT", name: "Navarro-Labourdin Basque Bible", language: "Basque", license: 'Inhouse test only', coverage: "Full Bible", file: 'eu_bhnt', source: 'bundled' },
  { id: 'local-fa_opcb', abbr: "OPCB", name: "Persian Contemporary Bible 2022", language: "Persian", license: 'Inhouse test only', coverage: "Full Bible", file: 'fa_opcb', source: 'bundled' },
  { id: 'local-fi_fb38', abbr: "FB38", name: "Kirkkoraamattu 1933/38", language: "Finnish", license: 'Inhouse test only', coverage: "Full Bible", file: 'fi_fb38', source: 'bundled' },
  { id: 'local-fr_apee', abbr: "APEE", name: "Le Bible de I'\u00c9p\u00e9e", language: "French", license: 'Inhouse test only', coverage: "Full Bible", file: 'fr_apee', source: 'bundled' },
  { id: 'local-gd_abg1992', abbr: "ABG1992", name: "Am B\u00ecoball G\u00e0idhlig 1992", language: "Scottish Gaelic", license: 'Inhouse test only', coverage: "Full Bible", file: 'gd_abg1992', source: 'bundled' },
  { id: 'local-grc_grcbrent', abbr: "GRCBRENT", name: "Septuagint, Brenton (\u03bc\u03b5\u03c4\u03ac\u03c6\u03c1\u03b1\u03c3\u03b7 \u03c4\u03c9\u03bd \u03b5\u03b2\u03b4\u03bf\u03bc\u03ae\u03ba\u03bf\u03bd\u03c4\u03b1)", language: "Ancient Greek", license: 'Inhouse test only', coverage: "36 books", file: 'grc_grcbrent', source: 'bundled' },
  { id: 'local-grc_grctr', abbr: "GRCTR", name: "Textus Receptus (\u0397 \u039a\u03b1\u03b9\u03bd\u03ae \u0394\u03b9\u03b1\u03b8\u03ae\u03ba\u03b7)", language: "Ancient Greek", license: 'Inhouse test only', coverage: "27 books", file: 'grc_grctr', source: 'bundled' },
  { id: 'local-gu_irvguj', abbr: "IRVGUJ", name: "Indian Revised Version (IRV) Gujarati 2019", language: "Gujarati", license: 'Inhouse test only', coverage: "Full Bible", file: 'gu_irvguj', source: 'bundled' },
  { id: 'local-ha_bsrk', abbr: "BSRK", name: "Hausa Contemporary Bible", language: "Hausa", license: 'Inhouse test only', coverage: "Full Bible", file: 'ha_bsrk', source: 'bundled' },
  { id: 'local-he_wlc', abbr: "WLC", name: "Westminster Leningrad Codex (WLC)", language: "Hebrew", license: 'Inhouse test only', coverage: "39 books", file: 'he_wlc', source: 'bundled' },
  { id: 'local-hi_irvhin', abbr: "IRVHIN", name: "Indian Revised Version (IRV) Hindi 2019", language: "Hindi", license: 'Inhouse test only', coverage: "Full Bible", file: 'hi_irvhin', source: 'bundled' },
  { id: 'local-hr_okok', abbr: "OKOK", name: "Knjiga o Kristu", language: "Croatian", license: 'Inhouse test only', coverage: "27 books", file: 'hr_okok', source: 'bundled' },
  { id: 'local-ht_bsa', abbr: "BSA", name: "Bib Sen An: Krey\u00f2l Ayisyen", language: "Haitian Creole", license: 'Inhouse test only', coverage: "Full Bible", file: 'ht_bsa', source: 'bundled' },
  { id: 'local-hu_hunk', abbr: "HUNK", name: "K\u00e1roli 1908", language: "Hungarian", license: 'Inhouse test only', coverage: "Full Bible", file: 'hu_hunk', source: 'bundled' },
  { id: 'local-hy_neb', abbr: "NEB", name: "\u0546\u0578\u0580 \u0537\u057b\u0574\u056b\u0561\u056e\u056b\u0576 \u0531\u057d\u057f\u057e\u0561\u056e\u0561\u0577\u0578\u0582\u0576\u0579 (New Etchmiadzin Bible)", language: "Armenian", license: 'Inhouse test only', coverage: "64 books", file: 'hy_neb', source: 'bundled' },
  { id: 'local-id_tsi', abbr: "TSI", name: "Alkitab Terjemahan Sederhana Indonesia, Edisi Ketiga (TSI)", language: "Indonesian", license: 'Inhouse test only', coverage: "48 books", file: 'id_tsi', source: 'bundled' },
  { id: 'local-ig_biuo', abbr: "BIUO", name: "Igbo Contemporary Bible", language: "Igbo", license: 'Inhouse test only', coverage: "Full Bible", file: 'ig_biuo', source: 'bundled' },
  { id: 'local-is_olo', abbr: "OLO", name: "Opna Lifandi Or\u00f0: N\u00fdja testamenti\u00f0 og S\u00e1lmarnir", language: "Icelandic", license: 'Inhouse test only', coverage: "28 books", file: 'is_olo', source: 'bundled' },
  { id: 'local-it_irb20', abbr: "IRB20", name: "Sacra Bibbia Versione Riveduta 2020", language: "Italian", license: 'Inhouse test only', coverage: "Full Bible", file: 'it_irb20', source: 'bundled' },
  { id: 'local-ja_jniv', abbr: "JNIV", name: "\u8056\u66f8 \u65b0\u5171\u540c\u8a33 (Shinkyodoyaku)", language: "Japanese", license: 'Inhouse test only', coverage: "Full Bible", file: 'ja_jniv', source: 'bundled' },
  { id: 'local-ki_kgnk', abbr: "KGNK", name: "Kiugo G\u0129theru K\u0129a Ngai K\u0129hing\u0169re", language: "Kikuyu", license: 'Inhouse test only', coverage: "Full Bible", file: 'ki_kgnk', source: 'bundled' },
  { id: 'local-kk_qazbi', abbr: "QAZBI", name: "\u041a\u0438\u0435\u043b\u0456 \u043a\u0456\u0442\u0430\u043f", language: "Kazakh", license: 'Inhouse test only', coverage: "Full Bible", file: 'kk_qazbi', source: 'bundled' },
  { id: 'local-kn_irvkan', abbr: "IRVKAN", name: "Indian Revised Version (IRV) Kannada 2019", language: "Kannada", license: 'Inhouse test only', coverage: "Full Bible", file: 'kn_irvkan', source: 'bundled' },
  { id: 'local-ko_krv', abbr: "KRV", name: "Korean Revised", language: "Korean", license: 'Inhouse test only', coverage: "Full Bible", file: 'ko_krv', source: 'bundled' },
  { id: 'local-la_vulg', abbr: "VULG", name: "Vulgata Latina", language: "Latin", license: 'Inhouse test only', coverage: "Full Bible", file: 'la_vulg', source: 'bundled' },
  { id: 'local-lg_olcb', abbr: "OLCB", name: "Bayibuli Entukuvu", language: "Luganda", license: 'Inhouse test only', coverage: "Full Bible", file: 'lg_olcb', source: 'bundled' },
  { id: 'local-ln_smnb', abbr: "SMNB", name: "Lingala Contemporary Bible", language: "Lingala", license: 'Inhouse test only', coverage: "Full Bible", file: 'ln_smnb', source: 'bundled' },
  { id: 'local-lv_lg8', abbr: "LG8", name: "Glika B\u012bbele", language: "Latvian", license: 'Inhouse test only', coverage: "Full Bible", file: 'lv_lg8', source: 'bundled' },
  { id: 'local-mi_mri2012', abbr: "MRI2012", name: "Paipera Tapu 2012", language: "Maori", license: 'Inhouse test only', coverage: "Full Bible", file: 'mi_mri2012', source: 'bundled' },
  { id: 'local-ml_irvmal', abbr: "IRVMAL", name: "Indian Revised Version (IRV) Malayalam", language: "Malayalam", license: 'Inhouse test only', coverage: "Full Bible", file: 'ml_irvmal', source: 'bundled' },
  { id: 'local-mr_irvmar', abbr: "IRVMAR", name: "Indian Revised Version (IRV) Marathi", language: "Marathi", license: 'Inhouse test only', coverage: "Full Bible", file: 'mr_irvmar', source: 'bundled' },
  { id: 'local-ms_tmvr', abbr: "TMVR", name: "Alkitab Berita Baik", language: "Malay", license: 'Inhouse test only', coverage: "Full Bible", file: 'ms_tmvr', source: 'bundled' },
  { id: 'local-my_jbmle', abbr: "JBMLE", name: "Judson Bible", language: "Burmese", license: 'Inhouse test only', coverage: "Full Bible", file: 'my_jbmle', source: 'bundled' },
  { id: 'local-nb_bibel2011', abbr: "BIBEL2011", name: "Bibel 2011", language: "Norwegian (Bokm\u00e5l)", license: 'Inhouse test only', coverage: "Full Bible", file: 'nb_bibel2011', source: 'bundled' },
  { id: 'local-nd_oben', abbr: "OBEN", name: "Ndebele Contemporary Bible", language: "Northern Ndebele", license: 'Inhouse test only', coverage: "Full Bible", file: 'nd_oben', source: 'bundled' },
  { id: 'local-ne_oncv', abbr: "ONCV", name: "Open Nepali Contemporary Version", language: "Nepali", license: 'Inhouse test only', coverage: "Full Bible", file: 'ne_oncv', source: 'bundled' },
  { id: 'local-nl_nld1939', abbr: "NLD1939", name: "De Heilige Schrift, Petrus Canisiusvertaling, 1939", language: "Dutch", license: 'Inhouse test only', coverage: "64 books", file: 'nl_nld1939', source: 'bundled' },
  { id: 'local-ny_tccl', abbr: "TCCL", name: "Chichewa Contemporary Version", language: "Nyanja", license: 'Inhouse test only', coverage: "Full Bible", file: 'ny_tccl', source: 'bundled' },
  { id: 'local-om_onocv', abbr: "ONOCV", name: "New Oromo Contemporary Version", language: "Oromo", license: 'Inhouse test only', coverage: "Full Bible", file: 'om_onocv', source: 'bundled' },
  { id: 'local-or_irvory', abbr: "IRVORY", name: "Indian Revised Version (IRV) Odia", language: "Odia", license: 'Inhouse test only', coverage: "Full Bible", file: 'or_irvory', source: 'bundled' },
  { id: 'local-pa_irvpun', abbr: "IRVPUN", name: "Indian Revised Version (IRV) Punjabi", language: "Punjabi", license: 'Inhouse test only', coverage: "Full Bible", file: 'pa_irvpun', source: 'bundled' },
  { id: 'local-pl_ubg', abbr: "UBG", name: "Uwsp\u00f3\u0142cze\u015bniona Biblia Gda\u0144ska", language: "Polish", license: 'Inhouse test only', coverage: "Full Bible", file: 'pl_ubg', source: 'bundled' },
  { id: 'local-pt_a21', abbr: "A21", name: "Almeida S\u00e9culo 21", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_a21', source: 'bundled' },
  { id: 'local-pt_aa', abbr: "AA", name: "Almeida Revisada Imprensa B\u00edblica", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_aa', source: 'bundled' },
  { id: 'local-pt_acf', abbr: "ACF", name: "Almeida Corrigida e Revisada Fiel", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_acf', source: 'bundled' },
  { id: 'local-pt_ara', abbr: "ARA", name: "Almeida Revista e Atualizada", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_ara', source: 'bundled' },
  { id: 'local-pt_arc', abbr: "ARC", name: "Almeida Revista e Corrigida", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_arc', source: 'bundled' },
  { id: 'local-pt_avm', abbr: "AVM", name: "B\u00edblia Sagrada Ave-Maria", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_avm', source: 'bundled' },
  { id: 'local-pt_bkj', abbr: "BKJ", name: "King James Fiel", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_bkj', source: 'bundled' },
  { id: 'local-pt_bpt09', abbr: "BPT09", name: "B\u00edblia para Todos", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_bpt09', source: 'bundled' },
  { id: 'local-pt_kja', abbr: "KJA", name: "King James Atualizada", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_kja', source: 'bundled' },
  { id: 'local-pt_matos', abbr: "MATOS", name: "Tradu\u00e7\u00e3o do Pe. Matos Soares", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_matos', source: 'bundled' },
  { id: 'local-pt_naa', abbr: "NAA", name: "Nova Almeida Atualizada", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_naa', source: 'bundled' },
  { id: 'local-pt_nbv', abbr: "NBV", name: "Nova B\u00edblia Viva 2007", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_nbv', source: 'bundled' },
  { id: 'local-pt_ntlh', abbr: "NTLH", name: "Nova Tradu\u00e7\u00e3o na Linguagem de Hoje", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_ntlh', source: 'bundled' },
  { id: 'local-pt_nvi', abbr: "NVI", name: "Nova Vers\u00e3o Internacional", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_nvi', source: 'bundled' },
  { id: 'local-pt_nvi2011', abbr: "NVI2011", name: "Nova Vers\u00e3o Internacional 2011", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_nvi2011', source: 'bundled' },
  { id: 'local-pt_nvt', abbr: "NVT", name: "Nova Vers\u00e3o Transformadora", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_nvt', source: 'bundled' },
  { id: 'local-pt_ol', abbr: "OL", name: "O Livro", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_ol', source: 'bundled' },
  { id: 'local-pt_pastoral', abbr: "PASTORAL", name: "Edi\u00e7\u00e3o Pastoral", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_pastoral', source: 'bundled' },
  { id: 'local-pt_rc69', abbr: "RC69", name: "Almeida Revista e Corrigida 1969", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_rc69', source: 'bundled' },
  { id: 'local-pt_tb', abbr: "TB", name: "Tradu\u00e7\u00e3o Brasileira", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_tb', source: 'bundled' },
  { id: 'local-pt_vfl', abbr: "VFL", name: "B\u00edblia Sagrada: Vers\u00e3o F\u00e1cil de Ler", language: "Portuguese", license: 'Inhouse test only', coverage: "Full Bible", file: 'pt_vfl', source: 'bundled' },
  { id: 'local-rn_obkc', abbr: "OBKC", name: "Kirundi Contemporary Bible", language: "Kirundi", license: 'Inhouse test only', coverage: "Full Bible", file: 'rn_obkc', source: 'bundled' },
  { id: 'local-ro_vdc', abbr: "VDC", name: "Versiunea Dumitru Cornilescu", language: "Romanian", license: 'Inhouse test only', coverage: "Full Bible", file: 'ro_vdc', source: 'bundled' },
  { id: 'local-ru_synod', abbr: "SYNOD", name: "\u0421\u0438\u043d\u043e\u0434\u0430\u043b\u044c\u043d\u044b\u0439 \u043f\u0435\u0440\u0435\u0432\u043e\u0434 (incomplete: missing Esther and Daniel)", language: "Russian", license: 'Inhouse test only', coverage: "64 books", file: 'ru_synod', source: 'bundled' },
  { id: 'local-rw_ruf', abbr: "RUF", name: "Rufumbira New Testament", language: "Kinyarwanda", license: 'Inhouse test only', coverage: "27 books", file: 'rw_ruf', source: 'bundled' },
  { id: 'local-sa_san-dn', abbr: "SAN-DN", name: "Sanskrit Bible (\u0938\u0924\u094d\u092f\u0935\u0947\u0926\u0903)", language: "Sanskrit", license: 'Inhouse test only', coverage: "27 books", file: 'sa_san-dn', source: 'bundled' },
  { id: 'local-sk_onpk', abbr: "ONPK", name: "N\u00e1dej pre ka\u017ed\u00e9ho", language: "Slovak", license: 'Inhouse test only', coverage: "27 books", file: 'sk_onpk', source: 'bundled' },
  { id: 'local-sn_bdrsc', abbr: "BDRSC", name: "Shona Contemporary Bible 2017", language: "Shona", license: 'Inhouse test only', coverage: "Full Bible", file: 'sn_bdrsc', source: 'bundled' },
  { id: 'local-sq_albb', abbr: "ALBB", name: "Bibla Shqip 1994", language: "Albanian", license: 'Inhouse test only', coverage: "Full Bible", file: 'sq_albb', source: 'bundled' },
  { id: 'local-sr_dk', abbr: "DK", name: "Dani\u010di\u0107-Karad\u017ei\u0107", language: "Serbian", license: 'Inhouse test only', coverage: "Full Bible", file: 'sr_dk', source: 'bundled' },
  { id: 'local-sv_sfb15', abbr: "SFB15", name: "Svenska Folkbibeln 2015", language: "Swedish", license: 'Inhouse test only', coverage: "Full Bible", file: 'sv_sfb15', source: 'bundled' },
  { id: 'local-sw_sruv', abbr: "SRUV", name: "Swahili Revised Union Version", language: "Swahili", license: 'Inhouse test only', coverage: "Full Bible", file: 'sw_sruv', source: 'bundled' },
  { id: 'local-ta_irvtam', abbr: "IRVTAM", name: "Indian Revised Version (IRV) Tamil", language: "Tamil", license: 'Inhouse test only', coverage: "Full Bible", file: 'ta_irvtam', source: 'bundled' },
  { id: 'local-te_irvtel', abbr: "IRVTEL", name: "Indian Revised Version (IRV) Telugu 2019", language: "Telugu", license: 'Inhouse test only', coverage: "Full Bible", file: 'te_irvtel', source: 'bundled' },
  { id: 'local-th_kjvthai', abbr: "KJVTHAI", name: "Thai KJV", language: "Thai", license: 'Inhouse test only', coverage: "Full Bible", file: 'th_kjvthai', source: 'bundled' },
  { id: 'local-tl_abtag', abbr: "ABTAG", name: "Ang Biblia 1905", language: "Filipino", license: 'Inhouse test only', coverage: "Full Bible", file: 'tl_abtag', source: 'bundled' },
  { id: 'local-tn_olef', abbr: "OLEF", name: "Lefoko: La Botshelo Kgolagano e Ntsha", language: "Tswana", license: 'Inhouse test only', coverage: "27 books", file: 'tn_olef', source: 'bundled' },
  { id: 'local-to_rwv', abbr: "RWV", name: "Ko e Tohi Tapu K\u0101toa", language: "Tongan", license: 'Inhouse test only', coverage: "Full Bible", file: 'to_rwv', source: 'bundled' },
  { id: 'local-tr_ytc', abbr: "YTC", name: "Yorumsuz T\u00fcrk\u00e7e \u00c7eviri", language: "Turkish", license: 'Inhouse test only', coverage: "Full Bible", file: 'tr_ytc', source: 'bundled' },
  { id: 'local-uk_vnpu', abbr: "VNPU", name: "\u0411\u0456\u0431\u043b\u0456\u043a\u0430 \u0412\u0456\u0434\u043a\u0440\u0438\u0442\u0430 \u041d\u043e\u0432\u0438\u0439 \u041f\u0435\u0440\u0435\u043a\u043b\u0430\u0434 \u0423\u043a\u0440\u0430\u0457\u043d\u0441\u044c\u043a\u043e\u044e (Biblica Open New Ukrainian Translation)", language: "Ukrainian", license: 'Inhouse test only', coverage: "28 books", file: 'uk_vnpu', source: 'bundled' },
  { id: 'local-ur_irvurd', abbr: "IRVURD", name: "Indian Revised Version (IRV) Urdu 2019", language: "Urdu", license: 'Inhouse test only', coverage: "Full Bible", file: 'ur_irvurd', source: 'bundled' },
  { id: 'local-vi_vie', abbr: "VIE", name: "Ti\u1ebfng Vi\u1ec7t", language: "Vietnamese", license: 'Inhouse test only', coverage: "Full Bible", file: 'vi_vie', source: 'bundled' },
  { id: 'local-yi_oytanakh', abbr: "OYTANAKH", name: "Orthodox Yiddish Tanakh (\u05d0\u05e8\u05d8\u05d0\u05d3\u05d0\u05e7\u05e1\u05d9\u05e9\u05e2 \u05d9\u05d9\u05d3\u05d9\u05e9\u05e2 \u05ea\u05bc\u05e0\u05f4\u05da)", language: "Yiddish", license: 'Inhouse test only', coverage: "39 books", file: 'yi_oytanakh', source: 'bundled' },
  { id: 'local-yo_oycb', abbr: "OYCB", name: "Yoruba Contemporary Bible", language: "Yoruba", license: 'Inhouse test only', coverage: "Full Bible", file: 'yo_oycb', source: 'bundled' },
  { id: 'local-zh_cnvs', abbr: "CNVS", name: "New Chinese Version", language: "Chinese", license: 'Inhouse test only', coverage: "Full Bible", file: 'zh_cnvs', source: 'bundled' },
  { id: 'local-zh_cunpss-shen', abbr: "CUNPSS-SHEN", name: "Chinese Union Version (New Punctuation, Shen Edition)", language: "Chinese", license: 'Inhouse test only', coverage: "Full Bible", file: 'zh_cunpss-shen', source: 'bundled' },
]

if (import.meta.env.VITE_INHOUSE_TEST === '1') {
  PACKS.unshift(...INHOUSE_PACKS)
}

/** What is kept for one downloaded Bible: book names, and a row per verse. */
export type StoredPack = {
  id: string
  name: string
  books: string[]
  /** [book index, chapter, verse, text] */
  rows: [number, number, number, string][]
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('tw-bibles', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('packs')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open storage.'))
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('packs', mode)
    const request = run(transaction.objectStore('packs'))
    // Resolve once the transaction has committed (so a write is durable),
    // then release the connection; leaving connections open blocks later
    // upgrades and deletes.
    transaction.oncomplete = () => {
      db.close()
      resolve(request.result)
    }
    transaction.onerror = () => {
      db.close()
      reject(transaction.error ?? request.error ?? new Error('Storage failed.'))
    }
    transaction.onabort = transaction.onerror
  })
}

export const savePack = (pack: StoredPack) => withStore('readwrite', (store) => store.put(pack, pack.id))
export const readPack = (id: string) =>
  withStore<StoredPack | undefined>('readonly', (store) => store.get(id))
export const removePack = (id: string) => withStore('readwrite', (store) => store.delete(id))
export const listPackIds = () => withStore<IDBValidKey[]>('readonly', (store) => store.getAllKeys())

/**
 * Download one translation and turn it into a StoredPack. `onProgress`
 * gets 0 to 1 when the server says how big the file is. Throws a plain
 * message when the download or the shape of the file is not what was
 * expected.
 */
export async function downloadPack(
  info: PackInfo,
  onProgress?: (fraction: number) => void,
): Promise<StoredPack> {
  // Bundled first: the packaged app loads from file://, where fetching
  // a relative /bible/*.json path fails, so bundled packs are read by
  // the main process from the installer resources instead. A test
  // build that bundles the whole catalogue therefore works offline.
  const bundled = await window.electronAPI?.readBundledPack(info.file).catch(() => null)
  if (bundled) {
    onProgress?.(1)
    return parsePack(info, bundled)
  }
  const url = info.url ?? `${BASE}${info.file}.json`
  let response: Response | null = null
  let lastError: unknown = null
  for (let attempt = 0; attempt < 3 && !response; attempt++) {
    try {
      const candidate = await fetch(url)
      if (!candidate.ok) throw new Error(`the server said ${candidate.status}`)
      response = candidate
    } catch (error) {
      lastError = error
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)))
    }
  }
  if (!response) {
    throw new Error(
      `Could not download ${info.name}. Check your internet connection and try again. (${lastError instanceof Error ? lastError.message : 'network error'})`,
    )
  }
  const total = Number(response.headers.get('content-length')) || 0
  const reader = response.body?.getReader()
  let text: string
  if (reader) {
    const chunks: Uint8Array[] = []
    let received = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      received += value.length
      if (total > 0) onProgress?.(Math.min(received / total, 1))
    }
    const joined = new Uint8Array(received)
    let at = 0
    for (const chunk of chunks) {
      joined.set(chunk, at)
      at += chunk.length
    }
    text = new TextDecoder().decode(joined)
  } else {
    text = await response.text()
  }

  return parsePack(info, text)
}

function parsePack(info: PackInfo, text: string): StoredPack {
  const parsed = JSON.parse(text.replace(/^\uFEFF/, '')) as unknown
  const books: string[] = []
  const rows: StoredPack['rows'] = []

  if (Array.isArray(parsed)) {
    // thiagobodruk/bible format: [{ abbrev, name, chapters: string[][] }]
    for (const book of parsed as { name?: string; chapters?: unknown[][] }[]) {
      const bookRows: StoredPack['rows'] = []
      const bookIndex = books.length
      const chapters = Array.isArray(book.chapters) ? book.chapters : []
      chapters.forEach((verses, chapterIdx) => {
        if (!Array.isArray(verses)) return
        verses.forEach((rawVerse, verseIdx) => {
          const clean = String(rawVerse ?? '')
            .replace(/<[^>]*>/g, '')
            .replace(/\s+/g, ' ')
            .trim()
          if (clean) bookRows.push([bookIndex, chapterIdx + 1, verseIdx + 1, clean])
        })
      })
      if (bookRows.length === 0) continue
      books.push(String(book.name ?? `Book ${bookIndex + 1}`))
      rows.push(...bookRows)
    }
  } else {
    const data = parsed as {
      books?: { name?: string; chapters?: { chapter?: number; verses?: { verse?: number; text?: string }[] }[] }[]
    }
    if (!Array.isArray(data.books)) throw new Error(`${info.name} arrived in a shape I do not recognise.`)
    data.books.forEach((book) => {
      // A book only joins the stored pack when it has real text: source
      // files pad uncovered books with empty verses, and an empty book
      // listed in the panel would promise scripture that is not there.
      const bookRows: StoredPack['rows'] = []
      const bookIndex = books.length
      for (const chapter of book.chapters ?? []) {
        for (const verse of chapter.verses ?? []) {
          const clean = String(verse.text ?? '')
            .replace(/<[^>]*>/g, '')
            .replace(/\s+/g, ' ')
            .trim()
          if (clean) bookRows.push([bookIndex, Number(chapter.chapter), Number(verse.verse), clean])
        }
      }
      if (bookRows.length === 0) return
      books.push(String(book.name ?? `Book ${bookIndex + 1}`))
      rows.push(...bookRows)
    })
  }
  if (rows.length < 1000) throw new Error(`${info.name} arrived incomplete (${rows.length} verses).`)
  return { id: info.id, name: info.name, books, rows }
}

/** Canonical order of the 66 books, for sorting verses that did not come from a pack. */
export const BOOK_ORDER = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra',
  'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon',
  'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
  'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah',
  'Malachi', 'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians',
  '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians',
  '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James',
  '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation',
]

const ROMAN: Record<string, string> = { i: '1', ii: '2', iii: '3' }

/** "I Corinthians" as "1 Corinthians": some sources number books with roman numerals. */
export const displayBook = (name: string) =>
  name.replace(/^(iii|ii|i)\s+/i, (match) => `${ROMAN[match.trim().toLowerCase()]} `)

/** A book name as typed ("1 Cor", "jn.", "I Corinthians") reduced to letters and digits, for matching. */
export const bookKey = (name: string) => displayBook(name.trim()).toLowerCase().replace(/[^a-z0-9]/g, '')

/** Common short forms that are not the start of the book's name. */
const ALIASES: Record<string, string> = {
  gn: 'genesis', ex: 'exodus', lv: 'leviticus', nm: 'numbers', dt: 'deuteronomy',
  jos: 'joshua', jdg: 'judges', jg: 'judges', rt: 'ruth', ps: 'psalms', pss: 'psalms',
  prv: 'proverbs', pr: 'proverbs', ec: 'ecclesiastes', sos: 'songofsolomon',
  song: 'songofsolomon', is: 'isaiah', jer: 'jeremiah', eze: 'ezekiel', dn: 'daniel',
  mt: 'matthew', mk: 'mark', mr: 'mark', lk: 'luke', jn: 'john', jhn: 'john',
  act: 'acts', rm: 'romans', ro: 'romans', gal: 'galatians', eph: 'ephesians',
  php: 'philippians', phil: 'philippians', col: 'colossians', tit: 'titus',
  phm: 'philemon', heb: 'hebrews', jas: 'james', jm: 'james', jud: 'jude', rev: 'revelation',
  '1jn': '1john', '2jn': '2john', '3jn': '3john', '1pt': '1peter', '2pt': '2peter',
  '1sm': '1samuel', '2sm': '2samuel', '1kgs': '1kings', '2kgs': '2kings',
  '1chr': '1chronicles', '2chr': '2chronicles', '1th': '1thessalonians', '2th': '2thessalonians',
  '1tm': '1timothy', '2tm': '2timothy', '1co': '1corinthians', '2co': '2corinthians',
}

/** True when a book (as a bookKey) is the one the typed text names: a prefix or a short form. */
export const matchesBook = (book: string, typed: string) =>
  typed.length > 0 && (book.startsWith(typed) || (ALIASES[typed] !== undefined && book.startsWith(ALIASES[typed])))
