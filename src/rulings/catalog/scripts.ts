/**
 * Phase 3: character grids for Chinese, Japanese and Korean, the
 * Devanagari headline ruling and Arabic reference lines (right-to-left,
 * margin on the right). Every length is in mm. Only China (GB 40070-2021,
 * minimum cell sizes) and Japan (JIS S 5508, manuscript paper) publish
 * dimensions; everything else is a common value, listed in `approximate`.
 * No brand names: product lines built on generic words are left out.
 */
import type { Cells, HLine, Localised, Margin, PageLayout, Ruling, Source, Zones } from '../types';

const W = { thin: 0.13, guide: 0.16, main: 0.22, head: 0.35, cell: 0.24, margin: 0.24 } as const;
const DASH = [1, 1] as const;
const DOT = [0.4, 0.8] as const;

const L = (fr: string, en: string): Localised => ({ fr, en });
const line = (y: number, role: HLine['role'], colour: HLine['colour'], weight: number, dash?: readonly number[]): HLine =>
  dash ? { y, role, colour, weight, dash } : { y, role, colour, weight };
const page = (top: number, bottom: number, extra: Partial<PageLayout> = {}): PageLayout => ({ top, bottom, ...extra });
const r2 = (v: number): number => Math.round(v * 100) / 100;

/** Square cells with inner guides, `size` mm, rows `period` mm apart. */
function cells(size: number, guides: Cells['guides'], extra: Partial<Cells> = {}): Cells {
  return {
    width: size, height: size,
    border: { colour: 'major', weight: W.cell },
    ...(guides?.length ? { guides, guide: { colour: 'midline', weight: W.thin, dash: DASH } } : {}),
    ...extra,
  };
}

const S = {
  gb40070: {
    title: 'GB 40070-2021, hygiene requirements of study products for myopia prevention (summary of the mandatory standard)',
    url: 'https://m.thepaper.cn/baijiahao_14845867',
    note: 'Cells of a 田字格 exercise book at least 14.0 × 14.0 mm in grades 1–2; other cells at least 8.0 × 8.0 mm; ruled English lines at least 9 mm apart in primary.',
  },
  samr: { title: 'National public service platform for standards (full text, search GB 40070)', url: 'https://openstd.samr.gov.cn' },
  languageLog: {
    title: 'Language Log, practice grids for writing Chinese characters',
    url: 'https://languagelog.ldc.upenn.edu/nll/?p=61312',
    note: 'Structure of the 田字格, 米字格, 九宫格 and 回宫格 grids.',
  },
  wikiPinyin: { title: 'Pinyin (Wikipedia, en)', url: 'https://en.wikipedia.org/wiki/Pinyin', note: 'Pinyin is the Latin spelling of Mandarin taught in grade 1.' },
  jis: {
    title: 'JIS S 5508:2010 原稿用紙 (manuscript paper), standard listing',
    url: 'https://webdesk.jsa.or.jp/books/W11M0090/index/?bunsyo_id=JIS+S+5508%3A2010',
  },
  jisCells: {
    title: 'Manuscript paper generator quoting the JIS S 5508 cell and ruby column widths',
    url: 'https://papers.digrart.jp/genkoyoshi/',
    note: 'Cells 10.0, 8.5 or 8.0 mm; ruby columns 4.5, 3.5 or 4.0 mm; 20 × 20 or 10 × 20 layouts.',
  },
  jaWiki: {
    title: '原稿用紙 (Wikipedia, ja)',
    url: 'https://ja.wikipedia.org/wiki/%E5%8E%9F%E7%A8%BF%E7%94%A8%E7%B4%99',
    note: 'Vertical columns written right to left; ruby beside each character; centre fold between columns 10 and 11.',
  },
  jpSupplies: {
    title: 'Tomakomai city, school supply list (2024): Japanese notebooks by cells per column, with a cross guide',
    url: 'https://www.city.tomakomai.hokkaido.jp/files/00060000/00060069/20240404115259.pdf',
    note: 'Grade 1: 8 to 10 cells per column; grade 2: 12 to 15.',
  },
  jpSupplies2: { title: 'Tobetsu town, school supply list', url: 'https://www.town.tobetsu.hokkaido.jp/uploaded/attachment/27209.pdf' },
  koNotebook: {
    title: '공책 (Namuwiki, ko): square-cell notebooks for early primary',
    url: 'https://namu.wiki/w/%EA%B3%B5%EC%B1%85',
    note: '8- and 10-cell notebooks; the hanja version adds a small box under each cell.',
  },
  koWiki: {
    title: '원고지 (Wikipedia, ko)',
    url: 'https://ko.wikipedia.org/wiki/%EC%9B%90%EA%B3%A0%EC%A7%80',
    note: 'Rows of 20 cells, 10 or 20 rows (200 or 400 characters), written left to right, a thin band between rows.',
  },
  wikiRuledEn: { title: 'Ruled paper (Wikipedia, en)', url: 'https://en.wikipedia.org/wiki/Ruled_paper', note: 'Indian primary notebooks: double ruling about 15 mm, single 8 mm.' },
  devanagari: { title: 'Devanagari (Wikipedia, en)', url: 'https://en.wikipedia.org/wiki/Devanagari', note: 'Letters hang from the headline (shirorekha); vowel signs above it and below the letters.' },
  met: {
    title: 'The Metropolitan Museum of Art, proportional scripts (Ibn Muqla)',
    url: 'https://www.metmuseum.org/learn/educators/curriculum-resources/art-of-the-islamic-world/unit-two/proportional-scripts',
    note: 'Letters measured in rhombic dots made by the pen; the alif sets the height.',
  },
  plos: {
    title: 'Alif height in dots across hands and treatises (PLoS ONE, 2020)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7255603/',
    note: 'The number of dots per alif never had one agreed value.',
  },
  ruqah: {
    title: 'Ruqʿah: a smaller hand, most letters sitting on the line (journal article, ar)',
    url: 'https://jartf.journals.ekb.eg/article_385342_46e35004ac4507466868d95582e57c46.pdf',
  },
} satisfies Record<string, Source>;

// ——— China ———

const CN = ['CN', 'SG', 'MY'] as const;
const CN_HK = ['CN', 'TW', 'HK', 'SG', 'MY'] as const;

/** Pinyin four lines, three equal zones of `zone` mm; the vowels a, o, e sit in the middle zone. */
const pinyinLines = (zone: number, y = 0): HLine[] => [
  line(y, 'ascender', 'guide', W.guide), line(y + zone, 'midline', 'guide', W.guide),
  line(y + 2 * zone, 'baseline', 'red', W.main), line(y + 3 * zone, 'descender', 'guide', W.guide),
];
const pinyinZones = (zone: number, y = 0): Zones => ({ baseline: y + 2 * zone, xHeight: zone, ascender: 2 * zone, descender: zone });

/** A calligraphy practice grid: contiguous `size` mm cells with inner guides. */
function practiceGrid(id: string, native: string, fr: string, en: string, guides: Cells['guides'], extra: Partial<Cells>, description: Localised, approx: string[] = []): Ruling {
  const size = 16;
  return {
    id, family: 'cn-practice', variant: L(native, native),
    names: { fr, en, native, nativeLang: 'zh' },
    region: 'CN', countries: CN_HK, level: { fr: 'Calligraphie, tous âges', en: 'Calligraphy, all ages', ages: [7, 99] },
    script: 'cjk', direction: 'ltr', writing: 'horizontal', period: size, lines: [],
    cells: cells(size, guides, extra),
    layout: page(15, 12, { side: 12 }),
    description,
    sources: [S.languageLog],
    approximate: ['cell size (16 mm here; sheets range from about 12 to 30 mm)', 'contiguous rows', 'guide dash', ...approx],
    phase: 3,
  };
}

const china: Ruling[] = [
  {
    id: 'cn-pinyin-4', family: 'cn-pinyin',
    variant: L('4 lignes, 3 zones de 4 mm', 'four lines, three 4 mm zones'),
    names: { fr: 'Cahier de pinyin (quatre lignes, trois zones)', en: 'Pinyin book (four lines, three zones)', native: '拼音本 · 四线三格', nativeLang: 'zh' },
    region: 'CN', countries: ['CN'], level: { fr: 'CP (1re année), premières semaines', en: 'Grade 1, first weeks', ages: [6, 7] }, progression: { id: 'cn', step: 1 },
    script: 'latin', direction: 'ltr', period: 18,
    lines: pinyinLines(4), zones: pinyinZones(4),
    layout: page(15, 12, { side: 10 }),
    description: L(
      'Quatre lignes, trois zones égales pour l’écriture du pinyin : a, o, e dans la zone du milieu, i et les lettres hautes montent dans la zone du haut, g et y descendent dans celle du bas. La troisième ligne est la ligne de base.',
      'Four lines, three equal zones for writing pinyin: a, o and e fill the middle zone, i and tall letters rise into the top zone, g and y drop into the bottom one. The third line is the baseline.'),
    history: L('Le pinyin, adopté en 1958, s’apprend en première année avant les caractères.', 'Pinyin, adopted in 1958, is learnt in grade 1 before the characters.'),
    sources: [S.wikiPinyin, S.languageLog],
    approximate: ['zone height (no published value; 3 to 5 mm in common books)', 'gap between line systems', 'colour of the baseline'],
    phase: 3,
  },
  {
    id: 'cn-pinyin-tianzige', family: 'cn-pinyin',
    variant: L('pinyin au-dessus du 田字格', 'pinyin above a 田字格'),
    names: { fr: 'Cahier pinyin et 田字格', en: 'Pinyin and 田字格 book', native: '拼音田字格本', nativeLang: 'zh' },
    region: 'CN', countries: ['CN'], level: { fr: '1re et 2e années', en: 'Grades 1–2', ages: [6, 8] }, progression: { id: 'cn', step: 2 },
    script: 'cjk', direction: 'ltr', writing: 'horizontal', period: 30,
    lines: pinyinLines(3), zones: pinyinZones(3),
    cells: cells(14, ['cross'], { y: 11 }),
    layout: page(15, 12, { side: 12 }),
    description: L(
      'Une rangée de quatre lignes pour le pinyin au-dessus d’une rangée de cases 田字格 de 14 mm : on écrit la prononciation au-dessus du caractère.',
      'A four-line row for pinyin above a row of 14 mm 田字格 cells: the reading goes above the character.'),
    sources: [S.gb40070, S.languageLog],
    approximate: ['pinyin zone height (3 mm)', 'gaps between the pinyin row, the cells and the next row'],
    phase: 3,
  },
  {
    id: 'cn-tianzige-14', family: 'cn-tianzige',
    variant: L('cases de 14 mm', '14 mm cells'),
    names: { fr: 'Cahier à cases 田 (croix médiane)', en: '田 grid book (cross guide)', native: '田字格本', nativeLang: 'zh' },
    region: 'CN', countries: CN_HK, level: { fr: '1re et 2e années', en: 'Grades 1–2', ages: [6, 8] }, progression: { id: 'cn', step: 3 },
    script: 'cjk', direction: 'ltr', writing: 'horizontal', period: 18, lines: [],
    cells: cells(14, ['cross']),
    layout: page(15, 12, { side: 12 }),
    description: L(
      'Des cases carrées partagées par une croix en pointillé, comme le caractère 田 : l’élève place chaque trait par rapport au centre. La norme impose au moins 14 × 14 mm en 1re et 2e années.',
      'Square cells split by a dashed cross, like the character 田: pupils place each stroke against the centre. The standard requires at least 14 × 14 mm in grades 1–2.'),
    history: L('GB 40070-2021, obligatoire depuis mars 2022, fixe des tailles minimales de cases pour limiter la myopie.', 'GB 40070-2021, mandatory since March 2022, sets minimum cell sizes to limit myopia.'),
    sources: [S.gb40070, S.samr, S.languageLog],
    approximate: ['cell size is the standard’s minimum', 'gap between rows (4 mm)', 'guide dash'],
    phase: 3,
  },
  {
    id: 'cn-fangge-10', family: 'cn-fangge',
    variant: L('cases de 10 mm', '10 mm cells'),
    names: { fr: 'Cahier de rédaction à cases', en: 'Composition grid book', native: '作文本 · 方格', nativeLang: 'zh' },
    region: 'CN', countries: CN, level: { fr: 'À partir de la 3e année', en: 'Grade 3 onwards', ages: [8, 15] }, progression: { id: 'cn', step: 4 },
    script: 'cjk', direction: 'ltr', writing: 'horizontal', period: 13, lines: [],
    cells: cells(10, []),
    layout: page(18, 14, { side: 12 }),
    description: L(
      'Des cases vides, une par caractère et par signe de ponctuation, en rangées séparées par une bande : le papier des rédactions. La norme demande au moins 8 × 8 mm.',
      'Empty cells, one per character and punctuation mark, in rows separated by a band: composition paper. The standard asks for at least 8 × 8 mm.'),
    sources: [S.gb40070],
    approximate: ['cell size (10 mm, above the 8 mm minimum)', 'band between rows (3 mm)'],
    phase: 3,
  },
  practiceGrid('cn-mizige', '米字格', 'Grille 米 (croix et diagonales)', '米 grid (cross and diagonals)', ['cross', 'diagonal'], {},
    L('Une croix et deux diagonales en pointillé, comme le caractère 米 : les guides des traits obliques en calligraphie.',
      'A dashed cross and two diagonals, like the character 米: guides for slanting strokes in calligraphy.')),
  practiceGrid('cn-jiugongge', '九宫格', 'Grille à neuf cases', 'Nine-square grid', ['nine'], {},
    L('Chaque case est divisée en 3 × 3 : le carré du milieu porte le cœur du caractère. Grille classique des modèles de calligraphie.',
      'Each cell is split 3 × 3: the middle square holds the core of the character. The classic grid of calligraphy models.')),
  practiceGrid('cn-huigongge', '回宫格', 'Grille 回 (carré intérieur)', '回 grid (inner square)', ['cross', 'inner'], { inner: 0.6 },
    L('Un carré intérieur et une croix : le corps du caractère remplit le carré intérieur, les traits longs en sortent.',
      'An inner square and a cross: the body of the character fills the inner square, long strokes reach out of it.'),
    ['inner square ratio (0.6; 0.5 to 0.618 in use)']),
];

// ——— Japan ———

const japan: Ruling[] = [
  {
    id: 'jp-renshucho-10', family: 'jp-kokugo',
    variant: L('10 cases par colonne', '10 cells per column'),
    names: { fr: 'Cahier de japonais à cases, 10 par colonne', en: 'Japanese grid notebook, 10 cells per column', native: '国語練習帳 · 10マス', nativeLang: 'ja' },
    region: 'JP', countries: ['JP'], level: { fr: '1re année', en: 'Grade 1', ages: [6, 7] }, progression: { id: 'jp', step: 1 },
    script: 'cjk', direction: 'rtl', writing: 'vertical', period: 22, lines: [],
    cells: cells(22, ['cross']),
    layout: page(14, 14, { side: 10 }),
    description: L(
      'De grandes cases avec une croix en pointillé ; on écrit en colonnes de haut en bas, de droite à gauche. Les listes de fournitures désignent ces cahiers par le nombre de cases par colonne.',
      'Large cells with a dashed cross; writing runs down columns, right to left. School supply lists name these notebooks by cells per column.'),
    sources: [S.jpSupplies, S.jpSupplies2],
    approximate: ['cell size (22 mm, derived from 10 cells on a B5 page)'],
    phase: 3,
  },
  {
    id: 'jp-renshucho-15', family: 'jp-kokugo',
    variant: L('15 cases par colonne, colonne de lecture', '15 cells per column, reading column'),
    names: { fr: 'Cahier de kanji à cases et colonne de lecture', en: 'Kanji grid notebook with a reading column', native: '漢字練習帳 · 15マス', nativeLang: 'ja' },
    region: 'JP', countries: ['JP'], level: { fr: '2e et 3e années', en: 'Grades 2–3', ages: [7, 9] }, progression: { id: 'jp', step: 2 },
    script: 'cjk', direction: 'rtl', writing: 'vertical', period: 15, lines: [],
    cells: cells(15, ['cross'], { ruby: 5 }),
    layout: page(14, 14, { side: 10 }),
    description: L(
      'Des cases de 15 mm, chacune suivie d’une étroite colonne à droite pour la lecture en kana (furigana).',
      '15 mm cells, each followed on the right by a narrow column for the kana reading (furigana).'),
    sources: [S.jpSupplies, S.jaWiki],
    approximate: ['cell size (15 mm, derived from 15 cells on a B5 page)', 'reading column width (5 mm)'],
    phase: 3,
  },
  {
    id: 'jp-genkoyoshi-20x20', family: 'jp-genkoyoshi',
    variant: L('20 × 20, cases de 8 mm', '20 × 20, 8 mm cells'),
    names: { fr: 'Papier manuscrit japonais (400 cases)', en: 'Japanese manuscript paper (400 cells)', native: '原稿用紙', nativeLang: 'ja' },
    region: 'JP', countries: ['JP'], level: { fr: 'De l’école à l’âge adulte', en: 'School to adult', ages: [8, 99] }, progression: { id: 'jp', step: 3 },
    script: 'cjk', direction: 'rtl', writing: 'vertical', period: 8, lines: [],
    cells: cells(8, [], { ruby: 4, count: [20, 20] }),
    layout: page(10, 10, { side: 10, orientation: 'landscape' }),
    description: L(
      'Vingt colonnes de vingt cases, écrites de haut en bas et de droite à gauche ; chaque colonne a à sa droite une bande étroite pour la lecture et les corrections. Une feuille compte 400 caractères, unité des longueurs de texte.',
      'Twenty columns of twenty cells, written top to bottom and right to left; each column has a narrow band on its right for readings and corrections. A sheet holds 400 characters, the unit for text lengths.'),
    history: L('La norme JIS S 5508 fixe les tailles de cases (10, 8,5 ou 8 mm) et de bandes de lecture.', 'JIS S 5508 sets the cell sizes (10, 8.5 or 8 mm) and reading bands.'),
    sources: [S.jis, S.jisCells, S.jaWiki],
    approximate: ['centre fold column (版心) between columns 10 and 11 not drawn', 'page size (A4 landscape here; B4 in use)'],
    phase: 3,
  },
];

// ——— Korea ———

const korea: Ruling[] = [
  {
    id: 'kr-kkakdugi-10', family: 'kr-kkakdugi',
    variant: L('10 cases par ligne', '10 cells per row'),
    names: { fr: 'Cahier à cases coréen', en: 'Korean square-cell notebook', native: '깍두기 공책', nativeLang: 'ko' },
    region: 'KR', countries: ['KR'], level: { fr: '1re et 2e années', en: 'Grades 1–2', ages: [6, 8] }, progression: { id: 'kr', step: 1 },
    script: 'cjk', direction: 'ltr', writing: 'horizontal', period: 16, lines: [],
    cells: cells(16, ['cross']),
    layout: page(15, 12, { side: 10 }),
    description: L(
      'Des cases carrées, une syllabe hangeul par case, avec une croix légère pour équilibrer consonnes et voyelles. Le nom vient des cubes de radis (kkakdugi).',
      'Square cells, one hangul syllable per cell, with a light cross to balance consonants and vowels. The name comes from cubed radish (kkakdugi).'),
    sources: [S.koNotebook],
    approximate: ['cell size (16 mm)', 'cross guide (not on every notebook)', 'contiguous rows'],
    phase: 3,
  },
  {
    id: 'kr-wongoji-20x20', family: 'kr-wongoji',
    variant: L('20 × 20, cases de 9 mm', '20 × 20, 9 mm cells'),
    names: { fr: 'Papier manuscrit coréen (400 cases)', en: 'Korean manuscript paper (400 cells)', native: '원고지', nativeLang: 'ko' },
    region: 'KR', countries: ['KR'], level: { fr: 'Primaire à l’âge adulte', en: 'Primary to adult', ages: [8, 99] }, progression: { id: 'kr', step: 2 },
    script: 'cjk', direction: 'ltr', writing: 'horizontal', period: 12, lines: [],
    cells: cells(9, [], { count: [20, 20] }),
    layout: page(10, 10, { side: 10 }),
    description: L(
      'Vingt rangées de vingt cases écrites de gauche à droite, séparées par une bande étroite ; règles d’usage pour les espaces et la ponctuation, une case chacune.',
      'Twenty rows of twenty cells written left to right, separated by a narrow band; spaces and punctuation take a cell each.'),
    sources: [S.koWiki],
    approximate: ['cell size (9 mm) and band (3 mm): no standard'],
    phase: 3,
  },
];

// ——— India: Devanagari ———

const india: Ruling[] = [
  {
    id: 'in-devanagari-four-line', family: 'in-devanagari',
    variant: L('4 lignes, ligne de tête', 'four lines, headline'),
    names: { fr: 'Cahier devanagari quatre lignes (ligne de tête)', en: 'Devanagari four-line notebook (headline)', native: 'सुलेख पुस्तिका', nativeLang: 'hi' },
    region: 'IN', countries: ['IN', 'NP'], level: { fr: 'Maternelle et début du primaire (hindi, marathi, népali)', en: 'Kindergarten and early primary (Hindi, Marathi, Nepali)', ages: [4, 9] },
    script: 'devanagari', direction: 'ltr', period: 15,
    lines: [
      line(0, 'ascender', 'guide', W.guide),
      line(3, 'header', 'red', W.head),
      line(9, 'baseline', 'blue', W.main),
      line(12, 'descender', 'guide', W.guide),
    ],
    zones: { baseline: 9, xHeight: 6, ascender: 9, descender: 3, unit: { mm: 3, name: L('zone', 'zone'), xHeight: 2, ascender: 3, descender: 1 } },
    layout: page(15, 10),
    description: L(
      'La ligne de tête (shirorekha), plus épaisse, porte la barre d’où pendent les lettres ; les signes de voyelle montent au-dessus jusqu’à la première ligne, les formes souscrites descendent sous la ligne de base.',
      'The thicker headline (shirorekha) carries the bar the letters hang from; vowel signs rise above it to the first line, subscript forms drop below the baseline.'),
    sources: [S.devanagari, S.wikiRuledEn],
    approximate: ['every dimension (15 mm system from the common double ruling; zones 1 : 2 : 1)', 'colours'],
    phase: 3,
  },
];

// ——— Arabic: right to left, margin on the right ———

const AR = ['SA', 'EG', 'MA', 'DZ', 'TN', 'JO', 'LB', 'IQ', 'AE', 'SY'] as const;
const arMargin: Margin = { side: 'start', distance: 20, colour: 'margin', weight: W.margin };

/**
 * Calligraphy reference lines measured in pen dots (nuqta): the alif rises
 * `alif` dots, descenders drop `down` dots, a dotted guide marks each dot.
 */
function dotLines(dot: number, alif: number, body: number, down: number, gap: number): Pick<Ruling, 'period' | 'lines' | 'zones'> {
  const base = alif * dot;
  const lines: HLine[] = [line(0, 'ascender', 'guide', W.guide)];
  for (let i = 1; i < alif + down; i++) {
    const y = r2(i * dot);
    if (i === alif) lines.push(line(y, 'baseline', 'major', W.main));
    else if (i === alif - body) lines.push(line(y, 'midline', 'midline', W.guide, DASH));
    else lines.push(line(y, 'minor', 'minor', W.thin, DOT));
  }
  lines.push(line(r2((alif + down) * dot), 'descender', 'guide', W.guide));
  return {
    period: r2((alif + down + gap) * dot), lines,
    zones: {
      baseline: r2(base), xHeight: r2(body * dot), ascender: r2(base), descender: r2(down * dot),
      unit: { mm: dot, name: L('point de plume (nuqta)', 'pen dot (nuqta)'), xHeight: body, ascender: alif, descender: down },
    },
  };
}

const arabic: Ruling[] = [
  {
    id: 'ar-school-four-line', family: 'ar-school',
    variant: L('4 lignes', 'four lines'),
    names: { fr: 'Cahier arabe à lignes de référence', en: 'Arabic reference-line notebook', native: 'كراسة الخط', nativeLang: 'ar' },
    region: 'AR', countries: AR, level: { fr: 'Début du primaire', en: 'Early primary', ages: [6, 9] }, progression: { id: 'ar', step: 1 },
    script: 'arabic', direction: 'rtl', period: 20,
    lines: [
      line(0, 'ascender', 'guide', W.guide),
      line(6, 'midline', 'midline', W.guide, DASH),
      line(10, 'baseline', 'major', W.main),
      line(16, 'descender', 'guide', W.guide),
    ],
    zones: { baseline: 10, xHeight: 4, ascender: 10, descender: 6 },
    margin: arMargin,
    layout: page(20, 10),
    description: L(
      'On écrit de droite à gauche : la marge est à droite. La ligne de base porte les lettres, la ligne pointillée borne le corps des lettres, la première ligne la hauteur de l’alif et la dernière les jambages (ع, ي, ن).',
      'Writing runs right to left, so the margin is on the right. The baseline carries the letters, the dashed line bounds their body, the top line the alif height and the bottom line the descenders (ع, ي, ن).'),
    sources: [S.met, S.plos],
    approximate: ['every dimension (no ministry ruling found; built on a 2 mm dot: alif 5, body 2, descender 3)', 'margin width'],
    phase: 3,
  },
  {
    id: 'ar-naskh-dots', family: 'ar-calligraphy',
    variant: L('naskh, alif de 5 points', 'naskh, 5-dot alif'),
    names: { fr: 'Réglure de calligraphie naskh (en points de plume)', en: 'Naskh calligraphy ruling (in pen dots)', native: 'خط النسخ', nativeLang: 'ar' },
    region: 'AR', countries: AR, level: { fr: 'Calligraphie', en: 'Calligraphy', ages: [10, 99] },
    script: 'arabic', direction: 'rtl',
    ...dotLines(2.5, 5, 2, 3, 2),
    margin: arMargin,
    layout: page(20, 10),
    description: L(
      'Les hauteurs se comptent en points losangés faits par la plume : l’alif monte de 5 points, le corps de 2, les jambages descendent de 3. Une ligne pointillée marque chaque point ; la largeur de plume règle tout.',
      'Heights are counted in rhombic dots made by the pen: the alif rises 5 dots, the body 2, descenders drop 3. A dotted line marks each dot; the pen width sets everything.'),
    history: L('Le système proportionnel attribué à Ibn Muqla (Xe siècle) mesure les lettres en points et en alif.', 'The proportional system credited to Ibn Muqla (10th century) measures letters in dots and alifs.'),
    sources: [S.met, S.plos],
    approximate: ['dots per alif (5 is a convention; hands differ)', 'body and descender in dots', 'dot size (2.5 mm pen)'],
    phase: 3,
  },
  {
    id: 'ar-ruqah-dots', family: 'ar-calligraphy',
    variant: L('ruqʿa, alif de 3 points', 'ruqʿah, 3-dot alif'),
    names: { fr: 'Réglure de calligraphie ruqʿa (en points de plume)', en: 'Ruqʿah calligraphy ruling (in pen dots)', native: 'خط الرقعة', nativeLang: 'ar' },
    region: 'AR', countries: AR, level: { fr: 'Calligraphie et écriture courante', en: 'Calligraphy and everyday hand', ages: [10, 99] },
    script: 'arabic', direction: 'rtl',
    ...dotLines(2.5, 3, 1, 2, 2),
    margin: arMargin,
    layout: page(20, 10),
    description: L(
      'Une main plus petite et rapide : alif de 3 points, la plupart des lettres posées sur la ligne, jambages courts.',
      'A smaller, quicker hand: a 3-dot alif, most letters sitting on the line, short descenders.'),
    sources: [S.met, S.ruqah],
    approximate: ['dots per alif (3 is a convention)', 'body and descender in dots', 'dot size (2.5 mm pen)'],
    phase: 3,
  },
];

export const SCRIPT_RULINGS: readonly Ruling[] = [...china, ...japan, ...korea, ...india, ...arabic];
