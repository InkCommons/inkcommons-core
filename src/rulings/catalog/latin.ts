/**
 * Phase 1: school rulings for the Latin and Cyrillic scripts, plus the
 * cross-cutting Montessori and dys-friendly sheets. Every length is in mm.
 * Values come from the sources listed with each ruling; `approximate`
 * names what is a common value rather than a standard. No brand names.
 */
import type { HLine, Localised, Margin, PageLayout, Ruling, Source, Verticals, Zones } from '../types';

// Stroke weights, mm. Main lines are 1.5 times the thin lines.
const W = { thin: 0.13, main: 0.2, rule: 0.16, guide: 0.16, margin: 0.24 } as const;
const DOTTED = [0.5, 1] as const;
const DASHED = [1.5, 1.2] as const;

const L = (fr: string, en: string): Localised => ({ fr, en });
const line = (y: number, role: HLine['role'], colour: HLine['colour'], weight: number, dash?: readonly number[]): HLine =>
  dash ? { y, role, colour, weight, dash } : { y, role, colour, weight };
const margin = (distance: number, side: Margin['side'] = 'start', opposite?: number): Margin =>
  opposite ? { side, distance, opposite, colour: 'margin', weight: W.margin } : { side, distance, colour: 'margin', weight: W.margin };
const page = (top: number, bottom: number, note?: Localised): PageLayout => (note ? { top, bottom, note } : { top, bottom });

/** Single ruled lines every `pitch` mm, the baseline on each line. */
function ruledLines(_pitch: number, colour: HLine['colour'] = 'rule'): readonly HLine[] {
  return [line(0, 'rule', colour, W.rule)];
}

/** Zones for plain ruled paper: an adult hand's usual proportions on the line (approximate). */
function ruledZones(pitch: number): Zones {
  const x = Math.round(pitch * 0.36 * 100) / 100;
  return { baseline: pitch, xHeight: x, ascender: Math.round(x * 2 * 100) / 100, descender: Math.round(x * 0.9 * 100) / 100 };
}

function grid(step: number): { lines: readonly HLine[]; verticals: readonly Verticals[] } {
  return { lines: [line(0, 'grid', 'grid', W.thin)], verticals: [{ spacing: step, colour: 'grid', weight: W.thin, role: 'grid' }] };
}

// Shared sources.
const S = {
  wikiReglureFr: { title: 'Réglure (Wikipédia, fr)', url: 'https://fr.wikipedia.org/wiki/R%C3%A9glure' },
  wikiRuledEn: { title: 'Ruled paper (Wikipedia, en)', url: 'https://en.wikipedia.org/wiki/Ruled_paper' },
  eduscol: {
    title: 'Ministère de l’Éducation nationale, Document d’accompagnement des modèles d’écriture scolaire (2013), p. 11–13',
    url: 'https://eduscol.education.gouv.fr/sites/default/files/document/documentaccompagnementpolicesdecaracterescursivesv2295059pdf-76290.pdf',
    note: 'Loops rise to the third interline, d and t to the second; Seyès patented in 1892.',
  },
  graphopedagogie: {
    title: 'Graphopédagogie 76, « Quel cahier, quel lignage ? » (2019)',
    url: 'https://graphopedagogie76.com/2019/07/13/quel-cahier-quel-lignage/',
    note: 'Lowercase 1 interline, loops 3, descenders 2 below the line.',
  },
  seyes3: { product: true,
    title: 'School supplier product sheet: Seyès 3 mm interlines, 12 × 12 mm squares',
    url: 'https://www.rentreediscount.com/Cahier-maternelle-17-22-32p-seyes-3-interlignes-3mm-Tres-grands-carreaux-12mm-par-12mm-3255098.html',
  },
  wikiLineatur: { title: 'Lineatur (Wikipedia, de), after DIN 16552-1:2005 « Lineaturen für Handschrift »', url: 'https://de.wikipedia.org/wiki/Lineatur' },
  din16552: { title: 'DIN 16552-1:2005-05, Lineaturen für Handschrift – Teil 1 (listing)', url: 'https://www.en-standard.eu/din-16552-1-lineaturen-fur-handschrift-teil-1-allgemeine-lineaturen/' },
  diktat: { title: 'Lineatur Klasse 1 templates (gap between line systems)', url: 'https://diktatheld.de/lineatur/klasse-1' },
  codeKnacker: { title: 'Lineaturen overview (writing width 155 mm on A4 for 27/28)', url: 'https://www.code-knacker.de/lineaturen.htm' },
  itMeasured: { title: 'Measured Italian notebook rulings (PDF, 2011)', url: 'https://robitex.wordpress.com/wp-content/uploads/2011/01/righequadri3.pdf' },
  itGuide: { title: 'Guida ai quaderni di scuola: rigature A, B, C', url: 'https://portalebambini.it/blog-quaderni-scuola/', note: 'Ruling A in years 1–2, B in year 3, C in years 4–5.' },
  itGuide2: { product: true, title: 'Rigature dei quaderni: quale quaderno per quale classe', url: 'https://www.ingroscart.it/rigature-dei-quaderni-quale-quaderno-per-quale-classe.html', note: 'Which ruling for which class: A in years 1–2, B in year 3, C in years 4–5.' },
  esPauta: { product: true, title: 'Guide to Spanish guide-lined notebooks (pauta, squares with guide lines)', url: 'https://www.materialescolar.es/blog/la-guia-de-los-cuadernos-pautados/' },
  esTypes: { product: true, title: 'Tipos de cuadernos: guía para elegir', url: 'https://www.tintasytonercompatibles.es/blog/tipos-de-cuadernos-guia-para-elegir-el-que-necesitas/' },
  gost: {
    title: 'GOST 12063-89 « Тетради школьные. Технические условия », table 1 and appendix (cancelled in Russia in 2023, still the reference geometry)',
    url: 'https://files.stroyinf.ru/Index/11/11094.htm',
  },
  usPrimaryHalf: { product: true, title: 'Handwriting paper product sheet: ½ in ruling, ¼ in dotted midline, ¼ in skip, red baseline', url: 'https://www.rainbowresource.com/product/sku/007353' },
  tradeprint: { product: true, title: 'Line spacing for notebooks (6.35 / 7.1 / 8.7 mm)', url: 'https://help.tradeprint.co.uk/line-spacing-for-notebooks' },
  ukHandwriting: { product: true, title: 'UK handwriting book: 4 mm feint lines centred on 15 mm red lines', url: 'https://countysuppliesonline.hants.gov.uk/premium-handwriting-book.html' },
  skyGrass: { product: true, title: 'Sky, grass and ground line guide (teaching resource)', url: 'https://www.twinkl.com/resource/t-l-478-line-guide-ground-grass-and-sky---images' },
  skyGrass2: { product: true, title: 'Sky–grass–dirt paper (therapy resource)', url: 'https://www.yourtherapysource.com/product/sky-grass-dirt-paper/' },
  bda: { title: 'British Dyslexia Association, Dyslexia Style Guide (cream or pastel paper, matt)', url: 'https://www.wigan.gov.uk/Docs/PDF/Business/Professionals/SEN/HEFA/Dyslexia-Style-Guide.pdf' },
  highlighted: { product: true, title: 'Adapted (highlighted) handwriting paper, occupational-therapy practice', url: 'https://www.yourtherapysource.com/product/adapted-handwriting-paper/' },
} satisfies Record<string, Source>;

// ——— France ———

/** Seyès ruling with an interline of `i` mm: strong lines every 4 i, three thin lines, verticals every 4 i. */
function seyes(i: number, step: number, level: Ruling['level'], extra: Partial<Ruling> = {}): Ruling {
  const P = 4 * i;
  const label = String(i).replace('.', ',');
  return {
    id: `fr-seyes-${i}`,
    family: 'fr-seyes',
    variant: L(`interligne ${label} mm`, `${i} mm interline`),
    names: { fr: i === 2 ? 'Seyès (grands carreaux)' : `Seyès agrandi ${label} mm`, en: i === 2 ? 'Seyès ruling' : `Enlarged Seyès, ${i} mm`, native: i === 2 ? 'Seyès, grands carreaux' : `Seyès ${label} mm`, nativeLang: 'fr' },
    region: 'FR',
    countries: ['FR', 'BE', 'CH', 'LU', 'MA', 'TN', 'SN', 'CI'],
    level,
    progression: { id: 'fr', step },
    script: 'latin',
    direction: 'ltr',
    period: P,
    lines: [line(0, 'major', 'major', W.main), line(i, 'minor', 'minor', W.thin), line(2 * i, 'minor', 'minor', W.thin), line(3 * i, 'minor', 'minor', W.thin)],
    verticals: [{ spacing: P, colour: 'vertical', weight: W.thin }],
    margin: margin(4 * P),
    zones: {
      baseline: P, xHeight: i, ascender: 3 * i, descender: 2 * i,
      unit: { mm: i, name: L('interligne', 'interline'), xHeight: 1, ascender: 3, descender: 2 },
    },
    layout: page(2 * P, P, L('Deux carreaux d’en-tête, comme les cahiers ; la marge et les verticales s’alignent.', 'Two squares of header, as in notebooks; the margin lies on a vertical.')),
    description: L(
      `Lignes principales tous les ${String(P).replace('.', ',')} mm, chaque bande partagée en 4 interlignes de ${label} mm par 3 lignes fines ; verticales tous les ${String(P).replace('.', ',')} mm. Minuscules sur 1 interligne, boucles (l, b, h) sur 3 au-dessus de la ligne, jambages sur 2 en dessous.`,
      `Main lines every ${P} mm, each band split into 4 interlines of ${i} mm by 3 thin lines; verticals every ${P} mm. Lowercase letters take 1 interline, loops (l, b, h) 3 above the baseline, descenders 2 below.`,
    ),
    history: L(
      'Réglure déposée en 1892 par Jean-Alexandre Seyès, libraire-papetier à Pontoise : un carreau de 8 mm partagé en quatre bandes de 2 mm. Les versions « agrandies » (3 et 2,5 mm) gardent les mêmes proportions pour les débutants.',
      'Ruling filed in 1892 by Jean-Alexandre Seyès, a stationer in Pontoise: an 8 mm square split into four 2 mm bands. The enlarged versions (3 and 2.5 mm) keep the proportions for beginners.',
    ),
    sources: [S.wikiReglureFr, S.eduscol, S.graphopedagogie, ...(i === 3 ? [S.seyes3] : []), S.wikiRuledEn],
    approximate: ['margin', 'layout'],
    phase: 1,
    ...extra,
  };
}

const france: Ruling[] = [
  seyes(3, 1, { fr: 'Maternelle (GS) et CP', en: 'Kindergarten and first grade', ages: [5, 6] }),
  seyes(2.5, 2, { fr: 'CP et CE1', en: 'First and second grade', ages: [6, 8] }),
  seyes(2, 3, { fr: 'Du CE1 au lycée', en: 'Second grade onwards', ages: [7, 18] }, { common: true, approximate: ['margin', 'layout'] }),
  {
    id: 'fr-petits-carreaux-5',
    family: 'fr-squares',
    names: { fr: 'Petits carreaux 5 × 5', en: 'Small squares, 5 mm', native: 'petits carreaux', nativeLang: 'fr' },
    region: 'FR', countries: ['FR', 'BE', 'CH'],
    level: { fr: 'Collège et lycée', en: 'Secondary school', ages: [11, 18] },
    progression: { id: 'fr', step: 4 },
    script: 'any', direction: 'ltr', period: 5,
    ...grid(5),
    margin: margin(25),
    layout: page(10, 5),
    description: L('Quadrillage de 5 mm, avec ou sans marge ; mathématiques au collège puis tous usages.', '5 mm squares, with or without a margin; maths in secondary school, then everything.'),
    sources: [S.wikiReglureFr],
    approximate: ['margin', 'layout'],
    phase: 1, common: true,
  },
  {
    id: 'fr-ligne-8',
    family: 'fr-ruled',
    names: { fr: 'Ligné 8 mm', en: 'Lined, 8 mm', native: 'ligné', nativeLang: 'fr' },
    region: 'FR', countries: ['FR'],
    level: { fr: 'Collège et lycée', en: 'Secondary school', ages: [11, 18] },
    script: 'latin', direction: 'ltr', period: 8,
    lines: ruledLines(8), margin: margin(25), zones: ruledZones(8),
    layout: page(20, 10),
    description: L('Lignes simples ; 8 mm est l’écart courant, de 7 à 10 mm selon les cahiers.', 'Single lines; 8 mm is the usual spacing, 7 to 10 mm depending on the notebook.'),
    sources: [S.wikiReglureFr, S.wikiRuledEn],
    approximate: ['period', 'margin', 'layout', 'zones'],
    phase: 1,
  },
];

// ——— Germany (DIN 16552-1) ———

/** A four-line system: ascender, x-height and descender heights; `gap` between systems. */
function fourLine(up: number, mid: number, down: number, gap: number, colours: { guide: HLine['colour']; base: HLine['colour'] } = { guide: 'guide', base: 'major' }): { period: number; lines: readonly HLine[]; zones: Zones } {
  return {
    period: up + mid + down + gap,
    lines: [
      line(0, 'ascender', colours.guide, W.guide),
      line(up, 'midline', colours.guide, W.guide),
      line(up + mid, 'baseline', colours.base, W.main),
      line(up + mid + down, 'descender', colours.guide, W.guide),
    ],
    zones: { baseline: up + mid, xHeight: mid, ascender: up + mid, descender: down },
  };
}

const deLevel = (n: number): Ruling['level'] => ({ fr: `Classe ${n} (${n === 1 ? '1re' : `${n}e`} année)`, en: `Year ${n}`, ages: [5 + n, 6 + n] });

const germany: Ruling[] = [
  {
    id: 'de-lineatur-1', family: 'de-lineatur',
    variant: L('Lineatur 1', 'Lineatur 1'),
    names: { fr: 'Lineatur 1 (4 lignes, 5 mm)', en: 'Lineatur 1 (four lines, 5 mm)', native: 'Lineatur 1', nativeLang: 'de' },
    region: 'DE', countries: ['DE', 'AT'], level: deLevel(1), progression: { id: 'de', step: 1 },
    script: 'latin', direction: 'ltr',
    ...fourLine(5, 5, 5, 5),
    bands: [{ from: 5, to: 10, colour: 'band' }],
    layout: page(10, 8),
    description: L('Système de quatre lignes à 5 mm (hampes, bande médiane, jambages), bande médiane colorée pour la 1re année. Il existe aussi des variantes à lignes colorées sans bande.', 'Four-line system at 5 mm (ascenders, middle band, descenders), with a coloured middle band for year 1. Variants with coloured lines and no band also exist.'),
    sources: [S.wikiLineatur, S.din16552, S.diktat],
    approximate: ['gap between systems', 'band colour (many products use a coloured contrast ruling instead)', 'layout'],
    phase: 1,
  },
  {
    id: 'de-lineatur-2', family: 'de-lineatur',
    variant: L('Lineatur 2', 'Lineatur 2'),
    names: { fr: 'Lineatur 2 (4 lignes, 4 mm)', en: 'Lineatur 2 (four lines, 4 mm)', native: 'Lineatur 2', nativeLang: 'de' },
    region: 'DE', countries: ['DE', 'AT'], level: deLevel(2), progression: { id: 'de', step: 2 },
    script: 'latin', direction: 'ltr',
    ...fourLine(4, 4, 4, 4),
    layout: page(10, 8),
    description: L('Quatre lignes à 4 mm : les interlignes rétrécissent en 2e année.', 'Four lines at 4 mm: the interlines narrow in year 2.'),
    sources: [S.wikiLineatur, S.din16552],
    approximate: ['gap between systems', 'layout'],
    phase: 1,
  },
  {
    id: 'de-lineatur-3', family: 'de-lineatur',
    variant: L('Lineatur 3', 'Lineatur 3'),
    names: { fr: 'Lineatur 3 (bande médiane 3,5 mm)', en: 'Lineatur 3 (3.5 mm middle band)', native: 'Lineatur 3', nativeLang: 'de' },
    region: 'DE', countries: ['DE', 'AT'], level: deLevel(3), progression: { id: 'de', step: 3 },
    script: 'latin', direction: 'ltr',
    period: 12.5,
    lines: [line(0, 'midline', 'guide', W.guide), line(3.5, 'baseline', 'major', W.main)],
    zones: { baseline: 3.5, xHeight: 3.5, ascender: 7, descender: 3.5 },
    layout: page(12, 8),
    description: L('Deux lignes encadrant une bande médiane de 3,5 mm ; hampes et jambages sans ligne.', 'Two lines framing a 3.5 mm middle band; ascenders and descenders without lines.'),
    sources: [S.wikiLineatur, S.din16552],
    approximate: ['gap between systems (9 mm)', 'ascender and descender heights', 'layout'],
    phase: 1,
  },
  {
    id: 'de-lineatur-4', family: 'de-lineatur',
    variant: L('Lineatur 4', 'Lineatur 4'),
    names: { fr: 'Lineatur 4 (lignes simples, 10 mm)', en: 'Lineatur 4 (single lines, 10 mm)', native: 'Lineatur 4', nativeLang: 'de' },
    region: 'DE', countries: ['DE', 'AT'], level: deLevel(4), progression: { id: 'de', step: 4 },
    script: 'latin', direction: 'ltr', period: 10,
    lines: ruledLines(10), zones: { baseline: 10, xHeight: 3.3, ascender: 6.6, descender: 3.3 },
    layout: page(12, 8),
    description: L('Lignes simples espacées de 10 mm, en 4e année.', 'Single lines 10 mm apart, in year 4.'),
    sources: [S.wikiLineatur, S.din16552],
    approximate: ['zones', 'layout'],
    phase: 1,
  },
  {
    id: 'de-lineatur-27', family: 'de-ruled',
    names: { fr: 'Lineatur 27 (lignes 9 mm, deux marges)', en: 'Lineatur 27 (9 mm lines, two margins)', native: 'Lineatur 27', nativeLang: 'de' },
    region: 'DE', countries: ['DE', 'AT'], level: { fr: 'Classe 5 et au-delà', en: 'Year 5 onwards', ages: [10, 18] }, progression: { id: 'de', step: 5 },
    script: 'latin', direction: 'ltr', period: 9,
    lines: ruledLines(9), margin: margin(20, 'start', 35), zones: ruledZones(9),
    layout: page(15, 10),
    description: L('Lignes à 9 mm avec marge à gauche et marge de correction à droite.', '9 mm lines with a left margin and a correction margin on the right.'),
    sources: [S.wikiLineatur, S.codeKnacker],
    approximate: ['margin widths (155 mm writing width on A4)', 'layout', 'zones'],
    phase: 1,
  },
  {
    id: 'de-lineatur-28', family: 'de-squares',
    names: { fr: 'Lineatur 28 (carreaux 5 mm, deux marges)', en: 'Lineatur 28 (5 mm squares, two margins)', native: 'Lineatur 28', nativeLang: 'de' },
    region: 'DE', countries: ['DE', 'AT'], level: { fr: 'Classe 5 et au-delà', en: 'Year 5 onwards', ages: [10, 18] }, progression: { id: 'de', step: 6 },
    script: 'any', direction: 'ltr', period: 5,
    ...grid(5), margin: margin(20, 'start', 35),
    layout: page(15, 10),
    description: L('Quadrillage de 5 mm avec marges à gauche et à droite.', '5 mm squares with left and right margins.'),
    sources: [S.wikiLineatur, S.codeKnacker],
    approximate: ['margin widths', 'layout'],
    phase: 1,
  },
];

// ——— Italy ———

/** An Italian band ruling: a band of `band` mm, then a space of `space` mm. */
function italianBand(band: number, space: number): { period: number; lines: readonly HLine[]; zones: Zones } {
  return {
    period: band + space,
    lines: [line(0, 'baseline', 'major', W.main), line(space, 'midline', 'guide', W.guide)],
    zones: { baseline: band + space, xHeight: band, ascender: band + space, descender: space },
  };
}

const italy: Ruling[] = [
  {
    id: 'it-rigatura-a', family: 'it-rigatura',
    variant: L('rigatura A', 'ruling A'),
    names: { fr: 'Rigatura A (1re–2e)', en: 'Ruling A (years 1–2)', native: 'rigatura A', nativeLang: 'it' },
    region: 'IT', countries: ['IT'], level: { fr: '1re et 2e année du primaire', en: 'Primary years 1–2', ages: [6, 8] }, progression: { id: 'it', step: 1 },
    script: 'latin', direction: 'ltr',
    ...italianBand(5, 7),
    verticals: [{ spacing: 28, colour: 'vertical', weight: W.thin }],
    margin: margin(18, 'start', 22),
    layout: page(27.5, 10),
    description: L('Bandes de 5 mm pour les minuscules séparées d’espaces de 7 mm, verticales tous les 28 mm, marges rouges.', '5 mm bands for lowercase letters separated by 7 mm spaces, verticals every 28 mm, red margins.'),
    sources: [S.itMeasured, S.itGuide, S.itGuide2],
    approximate: ['band 4–5 mm', 'vertical spacing', 'margins', 'layout'],
    phase: 1,
  },
  {
    id: 'it-rigatura-b', family: 'it-rigatura',
    variant: L('rigatura B', 'ruling B'),
    names: { fr: 'Rigatura B (3e)', en: 'Ruling B (year 3)', native: 'rigatura B', nativeLang: 'it' },
    region: 'IT', countries: ['IT'], level: { fr: '3e année du primaire', en: 'Primary year 3', ages: [8, 9] }, progression: { id: 'it', step: 2 },
    script: 'latin', direction: 'ltr',
    ...italianBand(3.5, 4.5),
    margin: margin(18, 'start', 22),
    layout: page(25, 10),
    description: L('Version resserrée de la rigatura A (pas de 8 mm), avec marge et sans verticales.', 'A narrower ruling A (8 mm pitch), with a margin and no verticals.'),
    sources: [S.itGuide, S.itGuide2],
    approximate: ['band height', 'margins', 'layout'],
    phase: 1,
  },
  {
    id: 'it-rigatura-c', family: 'it-rigatura',
    variant: L('rigatura C', 'ruling C'),
    names: { fr: 'Rigatura C (4e–5e)', en: 'Ruling C (years 4–5)', native: 'rigatura C', nativeLang: 'it' },
    region: 'IT', countries: ['IT'], level: { fr: '4e et 5e année du primaire', en: 'Primary years 4–5', ages: [9, 11] }, progression: { id: 'it', step: 3 },
    script: 'latin', direction: 'ltr', period: 7,
    lines: ruledLines(7), margin: margin(18, 'start', 22), zones: ruledZones(7),
    layout: page(25, 10),
    description: L('Lignes simples à 7 mm avec marges.', 'Single lines 7 mm apart with margins.'),
    sources: [S.itGuide, S.itGuide2],
    approximate: ['period 7–8 mm', 'margins', 'layout', 'zones'],
    phase: 1,
  },
  {
    id: 'it-quadretti-10', family: 'it-quadretti',
    variant: L('1 cm', '1 cm'),
    names: { fr: 'Quadretti 1 cm', en: '1 cm squares', native: 'quadretti da 1 cm', nativeLang: 'it' },
    region: 'IT', countries: ['IT'], level: { fr: '1re année (mathématiques)', en: 'Year 1 (maths)', ages: [6, 7] }, progression: { id: 'it-math', step: 1 },
    script: 'any', direction: 'ltr', period: 10, ...grid(10), margin: margin(20),
    layout: page(20, 10),
    description: L('Grands carreaux de 1 cm pour compter et écrire les chiffres.', 'Large 1 cm squares for counting and writing digits.'),
    sources: [S.itGuide, S.itGuide2], approximate: ['margin', 'layout'], phase: 1,
  },
  {
    id: 'it-quadretti-5', family: 'it-quadretti',
    variant: L('5 mm', '5 mm'),
    names: { fr: 'Quadretti 5 mm', en: '5 mm squares', native: 'quadretti da 5 mm', nativeLang: 'it' },
    region: 'IT', countries: ['IT'], level: { fr: '2e à 5e année (mathématiques)', en: 'Years 2–5 (maths)', ages: [7, 11] }, progression: { id: 'it-math', step: 2 },
    script: 'any', direction: 'ltr', period: 5, ...grid(5), margin: margin(20),
    layout: page(20, 10),
    description: L('Quadrillage de 5 mm ; 4 mm en fin de primaire et au collège.', '5 mm squares; 4 mm at the end of primary and in middle school.'),
    sources: [S.itGuide, S.itGuide2], approximate: ['margin', 'layout'], phase: 1,
  },
];

// ——— Spain ———

/** Pauta doble: a pair of guide lines `x` mm apart (the letter body), a row every `pitch` mm. */
function pauta(x: number, pitch: number): { period: number; lines: readonly HLine[]; zones: Zones } {
  return {
    period: pitch,
    lines: [line(pitch - x, 'midline', 'guide', W.guide), line(0, 'baseline', 'major', W.main)],
    zones: { baseline: pitch, xHeight: x, ascender: 2 * x, descender: Math.min(x, pitch - 2 * x + x) },
  };
}

const spain: Ruling[] = [
  {
    id: 'es-pauta-3.5', family: 'es-pauta',
    variant: L('3,5 mm', '3.5 mm'),
    names: { fr: 'Pauta double ligne 3,5 mm', en: 'Double-line guide, 3.5 mm', native: 'pauta doble línea 3,5 mm', nativeLang: 'es' },
    region: 'ES', countries: ['ES'], level: { fr: '1re–2e année du primaire', en: 'Primary years 1–2', ages: [6, 8] }, progression: { id: 'es', step: 1 },
    script: 'latin', direction: 'ltr', ...pauta(3.5, 10.5), margin: margin(20),
    layout: page(20, 10),
    description: L('Deux lignes rapprochées encadrent le corps des lettres (3,5 mm) ; hampes et jambages dans l’espace libre.', 'Two close lines frame the letter body (3.5 mm); ascenders and descenders in the free space.'),
    sources: [S.esPauta, S.esTypes], approximate: ['row pitch', 'margin', 'layout'], phase: 1,
  },
  {
    id: 'es-pauta-2.5', family: 'es-pauta',
    variant: L('2,5 mm', '2.5 mm'),
    names: { fr: 'Pauta double ligne 2,5 mm', en: 'Double-line guide, 2.5 mm', native: 'pauta doble línea 2,5 mm', nativeLang: 'es' },
    region: 'ES', countries: ['ES'], level: { fr: '3e–4e année du primaire', en: 'Primary years 3–4', ages: [8, 10] }, progression: { id: 'es', step: 2 },
    script: 'latin', direction: 'ltr', ...pauta(2.5, 7.5), margin: margin(20),
    layout: page(20, 10),
    description: L('La même pauta, corps de 2,5 mm, vers 9–10 ans.', 'The same guide with a 2.5 mm body, around ages 9–10.'),
    sources: [S.esPauta, S.esTypes], approximate: ['row pitch', 'margin', 'layout'], phase: 1,
  },
  {
    id: 'es-pauta-4-lines-5', family: 'es-pauta',
    variant: L('4 lignes, 5 mm', 'four lines, 5 mm'),
    names: { fr: 'Pauta à quatre lignes 5 mm', en: 'Four-line guide, 5 mm', native: 'pauta de cuatro líneas 5 mm', nativeLang: 'es' },
    region: 'ES', countries: ['ES'], level: { fr: 'Infantil et début du primaire', en: 'Early years and year 1', ages: [5, 7] }, progression: { id: 'es', step: 0 },
    script: 'latin', direction: 'ltr', ...fourLine(5, 5, 5, 5), margin: margin(20),
    layout: page(20, 10),
    description: L('Pauta triple : trois zones de 5 mm (hampes, corps, jambages).', 'Triple guide: three 5 mm zones (ascenders, body, descenders).'),
    sources: [S.esPauta], approximate: ['gap between systems', 'margin', 'layout'], phase: 1,
  },
  ...[3, 4].map((q, step): Ruling => ({
    id: `es-squares-guides-${q}`, family: 'es-squares-guides',
    variant: L(`${q} mm`, `${q} mm`),
    names: { fr: `Quadrillage ${q} mm avec lignes guides`, en: `Squares with guide lines, ${q} mm`, native: `cuadrícula con pauta ${q} mm`, nativeLang: 'es' },
    region: 'ES', countries: ['ES'], level: { fr: q === 4 ? '1re–2e année du primaire' : '3e–4e année du primaire', en: q === 4 ? 'Primary years 1–2' : 'Primary years 3–4', ages: q === 4 ? [6, 8] : [8, 10] },
    progression: { id: 'es-squares-guides', step: 2 - step },
    script: 'latin', direction: 'ltr', period: 3 * q,
    lines: [line(0, 'grid', 'grid', W.thin), line(q, 'midline', 'major', W.main), line(2 * q, 'baseline', 'major', W.main)],
    verticals: [{ spacing: q, colour: 'grid', weight: W.thin, role: 'grid' }],
    margin: margin(5 * q),
    zones: { baseline: 2 * q, xHeight: q, ascender: 2 * q, descender: q },
    layout: page(5 * q, 3 * q),
    description: L(`Quadrillage de ${q} mm traversé de lignes plus marquées qui encadrent le corps des lettres, une ligne d’écriture tous les trois carreaux.`, `${q} mm squares crossed by darker lines that frame the letter body, a writing line every three squares.`),
    sources: [S.esPauta, S.esTypes],
    approximate: ['rows every three squares (not published)', 'margin', 'layout'],
    phase: 1,
  })),
  {
    id: 'es-cuadricula-4', family: 'es-cuadricula',
    names: { fr: 'Cuadrícula 4 × 4', en: '4 mm squares', native: 'cuadrícula 4 × 4', nativeLang: 'es' },
    region: 'ES', countries: ['ES'], level: { fr: 'Fin du primaire, ESO et bachillerato', en: 'Upper primary and secondary', ages: [10, 18] }, progression: { id: 'es', step: 3 },
    script: 'any', direction: 'ltr', period: 4, ...grid(4), margin: margin(20),
    layout: page(16, 8),
    description: L('Le quadrillage courant du secondaire espagnol ; 3 mm en dessin technique.', 'The usual Spanish secondary-school grid; 3 mm for technical work.'),
    sources: [S.esTypes], approximate: ['margin', 'layout'], phase: 1,
  },
];

// ——— Russia and post-Soviet countries (GOST 12063-89) ———

const postSoviet = ['RU', 'BY', 'UA', 'KZ', 'UZ', 'KG', 'TJ', 'AM', 'AZ', 'MD'];
const gostLayout = (top: number, bottom: number): PageLayout =>
  page(top, bottom, L('Marges du GOST : haut, bas, et marge de 20 mm sur le bord extérieur (à droite au recto).', 'GOST margins: top, bottom and a 20 mm margin on the outer edge (right on a recto).'));

const russia: Ruling[] = [
  {
    id: 'ru-kosaya-lineyka', family: 'ru-lineyka',
    names: { fr: 'Ligne oblique (kosaya lineyka)', en: 'Slanted guide lines (kosaya lineyka)', native: 'косая линейка', nativeLang: 'ru' },
    region: 'RU', countries: postSoviet, level: { fr: '1re année', en: 'Year 1', ages: [6, 8] }, progression: { id: 'ru', step: 1 },
    script: 'cyrillic', direction: 'ltr', period: 12,
    lines: [line(0, 'midline', 'guide', 0.15), line(4, 'baseline', 'major', W.main)],
    slant: [{ angle: 65, spacing: 27, colour: 'slant', weight: 0.15 }],
    margin: margin(20, 'end'),
    zones: { baseline: 4, xHeight: 4, ascender: 8, descender: 4 },
    layout: gostLayout(13, 12),
    description: L('Bande de 4 mm pour le corps des lettres, 8 mm entre les bandes, obliques à 65° tous les 27 mm pour la pente de la cursive. 15 lignes par page.', 'A 4 mm band for the letter body, 8 mm between bands, slant lines at 65° every 27 mm for the cursive slope. 15 rows a page.'),
    history: L('Fixée par le GOST soviétique des cahiers d’école ; la ligne du haut est plus fine que la ligne de base.', 'Set by the Soviet school-notebook GOST; the top line is thinner than the baseline.'),
    sources: [S.gost],
    approximate: ['ascender and descender heights', 'margin side on verso (mirrored)'],
    phase: 1,
  },
  {
    id: 'ru-uzkaya-lineyka', family: 'ru-lineyka',
    names: { fr: 'Ligne étroite (uzkaya lineyka)', en: 'Narrow ruled (uzkaya lineyka)', native: 'узкая линейка', nativeLang: 'ru' },
    region: 'RU', countries: postSoviet, level: { fr: 'À partir de la 2e année', en: 'Year 2 onwards', ages: [8, 17] }, progression: { id: 'ru', step: 2 },
    script: 'cyrillic', direction: 'ltr', period: 8,
    lines: ruledLines(8), margin: margin(20, 'end'), zones: ruledZones(8),
    layout: gostLayout(16, 13),
    description: L('Lignes simples à 8 mm, 23 par page, marge rouge de 20 mm.', 'Single lines 8 mm apart, 23 a page, 20 mm red margin.'),
    sources: [S.gost], approximate: ['zones'], phase: 1,
  },
  {
    id: 'ru-kletka-5', family: 'ru-kletka',
    names: { fr: 'Carreaux 5 mm (kletka)', en: '5 mm squares (kletka)', native: 'клетка', nativeLang: 'ru' },
    region: 'RU', countries: postSoviet, level: { fr: 'Mathématiques, dès la 1re année', en: 'Maths, from year 1', ages: [6, 17] }, progression: { id: 'ru', step: 3 },
    script: 'any', direction: 'ltr', period: 5, ...grid(5), margin: margin(20, 'end'),
    layout: gostLayout(16, 13),
    description: L('Quadrillage de 5 mm (le GOST prévoit aussi 7 mm), marge sur le bord extérieur.', '5 mm squares (the GOST also has 7 mm), margin on the outer edge.'),
    sources: [S.gost], approximate: ['margin (not set by the GOST for squares)', 'layout'], phase: 1,
  },
];

// ——— English-speaking countries ———

/** Primary handwriting paper: solid top line, dotted midline, red baseline, skip space below. */
function primary(rulingMm: number): { period: number; lines: readonly HLine[]; zones: Zones } {
  const x = rulingMm / 2;
  return {
    period: rulingMm + x,
    lines: [line(0, 'ascender', 'blue', W.guide), line(x, 'midline', 'blue', W.guide, DOTTED), line(rulingMm, 'baseline', 'red', W.main)],
    zones: { baseline: rulingMm, xHeight: x, ascender: rulingMm, descender: x },
  };
}

const usRuled = (id: string, pitch: number, fr: string, en: string, inch: string, level: Ruling['level'], step: number, common = false): Ruling => ({
  id, family: 'us-ruled',
  variant: L(inch, inch),
  names: { fr, en },
  region: 'US', countries: ['US', 'CA'], level, progression: { id: 'us', step },
  script: 'latin', direction: 'ltr', period: pitch,
  lines: ruledLines(pitch), margin: margin(31.75), zones: ruledZones(pitch),
  layout: page(25.4, 12.7, L('Marge à 1¼ in du bord gauche ; un pouce d’en-tête environ.', 'Margin 1¼ in from the left edge; about an inch of header.')),
  description: L(`Lignes tous les ${inch} (${String(Math.round(pitch * 100) / 100).replace('.', ',')} mm), lignes bleu clair et marge rouge ou rose à 1¼ in.`, `Lines every ${inch} (${Math.round(pitch * 100) / 100} mm), light blue lines and a red or pink margin 1¼ in from the edge.`),
  sources: [S.wikiRuledEn, S.tradeprint],
  approximate: ['header band', 'zones'],
  phase: 1,
  ...(common ? { common } : {}),
});

const english: Ruling[] = [
  {
    id: 'us-primary-5-8', family: 'us-primary',
    variant: L('⅝ in', '⅝ in'),
    names: { fr: 'Papier d’écriture primaire ⅝ in', en: 'Primary handwriting paper, ⅝ in', native: 'primary ruled paper' },
    region: 'US', countries: ['US', 'CA'], level: { fr: 'Maternelle et 1re année', en: 'Kindergarten and grade 1', ages: [5, 7] }, progression: { id: 'us', step: 1 },
    script: 'latin', direction: 'ltr', ...primary(15.875),
    layout: page(15, 10),
    description: L('Ligne du haut, ligne médiane pointillée et ligne de base rouge, puis un espace libre ; convient aux méthodes de script droit (« bâton et cercle ») comme aux méthodes de script incliné.', 'Top line, dotted midline and red baseline, then a skip space; suits both upright ball-and-stick print methods and slanted print methods.'),
    sources: [S.wikiRuledEn, S.usPrimaryHalf],
    approximate: ['⅝ in from product listings, not a standard', 'colours vary', 'layout'],
    phase: 1,
  },
  {
    id: 'us-primary-1-2', family: 'us-primary',
    variant: L('½ in', '½ in'),
    names: { fr: 'Papier d’écriture primaire ½ in', en: 'Primary handwriting paper, ½ in', native: 'primary ruled paper' },
    region: 'US', countries: ['US', 'CA'], level: { fr: '2e année', en: 'Grade 2', ages: [7, 8] }, progression: { id: 'us', step: 2 },
    script: 'latin', direction: 'ltr', ...primary(12.7),
    layout: page(15, 10),
    description: L('La même réglure en plus petit : ¼ in pour les minuscules, ¼ in d’espace libre.', 'The same ruling, smaller: ¼ in for lowercase, ¼ in skip space.'),
    sources: [S.usPrimaryHalf, S.wikiRuledEn],
    approximate: ['colours vary', 'layout'],
    phase: 1,
  },
  usRuled('us-wide-ruled', 25.4 * 11 / 32, 'Ligné large (wide ruled)', 'Wide ruled', '11/32 in', { fr: 'Primaire', en: 'Elementary school', ages: [7, 11] }, 3),
  usRuled('us-college-ruled', 25.4 * 9 / 32, 'Ligné « college »', 'College ruled', '9/32 in', { fr: 'Collège, lycée, université', en: 'Middle school onwards', ages: [11, 22] }, 4, true),
  usRuled('us-narrow-ruled', 25.4 / 4, 'Ligné étroit (narrow ruled)', 'Narrow ruled', '¼ in', { fr: 'Adultes', en: 'Adults', ages: [14, 99] }, 5),
  {
    id: 'gb-handwriting-15', family: 'gb-handwriting',
    names: { fr: 'Cahier d’écriture britannique (4 lignes)', en: 'UK handwriting book (four lines)', native: 'handwriting exercise book' },
    region: 'GB', countries: ['GB', 'IE'], level: { fr: 'Primaire (Key Stage 1–2)', en: 'Primary (Key Stages 1–2)', ages: [5, 11] }, progression: { id: 'gb', step: 1 },
    script: 'latin', direction: 'ltr', period: 15,
    lines: [line(0, 'ascender', 'red', W.guide), line(5.5, 'midline', 'rule', W.thin), line(9.5, 'baseline', 'rule', W.main)],
    zones: { baseline: 9.5, xHeight: 4, ascender: 9.5, descender: 5.5 },
    layout: page(15, 10),
    description: L('Deux lignes fines à 4 mm pour les minuscules, centrées entre des lignes rouges espacées de 15 mm qui bornent hampes et jambages.', 'Two feint lines 4 mm apart for lowercase letters, centred between red lines 15 mm apart that bound ascenders and descenders.'),
    sources: [S.ukHandwriting, S.wikiRuledEn],
    approximate: ['which lines are red (grey and red, or blue and red)', 'layout'],
    phase: 1,
  },
  {
    id: 'gb-wide-feint', family: 'gb-feint',
    variant: L('8 mm', '8 mm'),
    names: { fr: 'Ligné fin large 8 mm (wide feint)', en: 'Wide feint, 8 mm', native: 'wide feint and margin' },
    region: 'GB', countries: ['GB', 'IE'], level: { fr: 'Primaire et secondaire', en: 'Primary and secondary', ages: [7, 18] }, progression: { id: 'gb', step: 2 },
    script: 'latin', direction: 'ltr', period: 8,
    lines: ruledLines(8), margin: margin(25), zones: ruledZones(8),
    layout: page(27, 10),
    description: L('Lignes fines à 8 mm et marge, la réglure scolaire la plus courante au Royaume-Uni.', 'Feint lines 8 mm apart with a margin, the most common UK school ruling.'),
    sources: [S.wikiRuledEn], approximate: ['margin 25 mm and header 27 mm (one listing)', 'zones'], phase: 1,
  },
  {
    id: 'gb-narrow-feint', family: 'gb-feint',
    variant: L('6 mm', '6 mm'),
    names: { fr: 'Ligné fin étroit 6 mm (narrow feint)', en: 'Narrow feint, 6 mm', native: 'narrow feint and margin' },
    region: 'GB', countries: ['GB', 'IE'], level: { fr: 'Secondaire et adultes', en: 'Secondary and adults', ages: [11, 99] }, progression: { id: 'gb', step: 3 },
    script: 'latin', direction: 'ltr', period: 6,
    lines: ruledLines(6), margin: margin(25), zones: ruledZones(6),
    layout: page(27, 10),
    description: L('Lignes fines à 6 mm et marge.', 'Feint lines 6 mm apart with a margin.'),
    sources: [S.wikiRuledEn], approximate: ['margin', 'layout', 'zones'], phase: 1,
  },
];

// ——— India (Latin script; Devanagari comes in phase 3) ———

const india: Ruling[] = [
  {
    id: 'in-four-line', family: 'in-lines',
    variant: L('4 lignes', 'four lines'),
    names: { fr: 'Cahier quatre lignes (rouge et bleu)', en: 'Four-line notebook (red and blue)', native: 'four-line notebook' },
    region: 'IN', countries: ['IN', 'PK', 'BD', 'LK', 'NP'], level: { fr: 'Maternelle et début du primaire (anglais)', en: 'Kindergarten and early primary (English)', ages: [4, 8] }, progression: { id: 'in', step: 1 },
    script: 'latin', direction: 'ltr',
    ...fourLine(4, 4, 4, 5, { guide: 'red', base: 'blue' }),
    lines: [line(0, 'ascender', 'red', W.guide), line(4, 'midline', 'blue', W.guide), line(8, 'baseline', 'blue', W.main), line(12, 'descender', 'red', W.guide)],
    layout: page(15, 10),
    description: L('Deux lignes bleues encadrent les minuscules, deux lignes rouges bornent hampes et jambages ; trois zones égales.', 'Two blue lines frame the lowercase letters and two red lines bound ascenders and descenders; three equal zones.'),
    sources: [S.wikiRuledEn],
    approximate: ['every dimension (no published spacing found)', 'colour order'],
    phase: 1,
  },
  {
    id: 'in-two-line', family: 'in-lines',
    variant: L('2 lignes', 'two lines'),
    names: { fr: 'Cahier deux lignes', en: 'Two-line notebook', native: 'two-line notebook' },
    region: 'IN', countries: ['IN', 'PK', 'BD', 'LK', 'NP'], level: { fr: 'Primaire', en: 'Primary', ages: [6, 9] }, progression: { id: 'in', step: 2 },
    script: 'latin', direction: 'ltr', period: 12,
    lines: [line(0, 'midline', 'blue', W.guide), line(4, 'baseline', 'red', W.main)],
    zones: { baseline: 4, xHeight: 4, ascender: 8, descender: 4 },
    layout: page(15, 10),
    description: L('Une paire de lignes pour le corps des lettres, sans ligne pour hampes et jambages.', 'A pair of lines for the letter body, no line for ascenders and descenders.'),
    sources: [S.wikiRuledEn], approximate: ['every dimension'], phase: 1,
  },
  {
    id: 'in-single-line', family: 'in-lines',
    variant: L('1 ligne', 'single line'),
    names: { fr: 'Cahier une ligne', en: 'Single-line notebook', native: 'single-line notebook' },
    region: 'IN', countries: ['IN', 'PK', 'BD', 'LK', 'NP'], level: { fr: 'À partir du primaire supérieur', en: 'Upper primary onwards', ages: [9, 18] }, progression: { id: 'in', step: 3 },
    script: 'latin', direction: 'ltr', period: 8,
    lines: ruledLines(8), margin: margin(25), zones: ruledZones(8),
    layout: page(20, 10),
    description: L('Lignes simples, 8 mm courant.', 'Single lines, commonly 8 mm.'),
    sources: [S.wikiRuledEn], approximate: ['margin', 'layout', 'zones'], phase: 1,
  },
];

// ——— Cross-cutting pedagogy ———

const pedagogy: Ruling[] = [
  {
    id: 'int-sky-grass-earth', family: 'int-pedagogy',
    names: { fr: 'Bandes colorées ciel / herbe / terre', en: 'Sky / grass / earth coloured bands' },
    region: 'INT', countries: [], level: { fr: 'Maternelle et CP', en: 'Kindergarten and year 1', ages: [4, 7] },
    script: 'latin', direction: 'ltr', period: 22,
    lines: [line(0, 'ascender', 'blue', W.guide), line(6, 'midline', 'red', W.guide, DASHED), line(12, 'baseline', 'major', W.main), line(18, 'descender', 'guide', W.guide)],
    bands: [{ from: 0, to: 6, colour: 'sky' }, { from: 6, to: 12, colour: 'grass' }, { from: 12, to: 18, colour: 'earth' }],
    zones: { baseline: 12, xHeight: 6, ascender: 12, descender: 6 },
    layout: page(15, 10),
    description: L('Le ciel (bleu) reçoit les hampes, l’herbe (vert) le corps des lettres, la terre (brun) les jambages. Pratique de classe répandue en maternelle.', 'The sky (blue) takes ascenders, the grass (green) the letter body, the earth (brown) descenders. A common early-years classroom practice.'),
    sources: [S.skyGrass, S.skyGrass2],
    approximate: ['every dimension and colour (a teaching practice, not a standard)'],
    phase: 1,
  },
  {
    id: 'int-dys-highlighted', family: 'int-pedagogy',
    names: { fr: 'Papier surligné (dys)', en: 'Highlighted paper (dys-friendly)' },
    region: 'INT', countries: [], level: { fr: 'Tous âges, sur besoin', en: 'Any age, as needed', ages: [5, 99] },
    script: 'latin', direction: 'ltr', period: 20,
    lines: [line(0, 'ascender', 'guide', W.guide), line(12, 'baseline', 'major', 0.45)],
    bands: [{ from: 6, to: 12, colour: 'alternate' }],
    zones: { baseline: 12, xHeight: 6, ascender: 12, descender: 6 },
    layout: page(15, 10),
    description: L('Une bande jaune marque la zone des minuscules à la place de la ligne médiane, sur une ligne de base épaissie. À combiner avec la palette sans reflet (fond crème) et l’option lignes alternées, disponibles pour toutes les réglures.', 'A yellow band marks the lowercase zone instead of a midline, over a thicker baseline. Combine with the non-glare palette (cream sheet) and the alternating lines option, available for every ruling.'),
    sources: [S.highlighted, S.bda],
    approximate: ['every dimension (occupational-therapy practice, not a standard)'],
    phase: 1,
  },
];

export const LATIN_RULINGS: readonly Ruling[] = [...france, ...germany, ...italy, ...spain, ...russia, ...english, ...india, ...pedagogy];
