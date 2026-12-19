/**
 * Phase 2: calligraphy guide sheets, historical copybooks and pre-writing
 * guides. Every length is in mm. Pointed-pen hands are measured in mm with
 * a slant; broad-pen hands in nib widths, from the nib width given to the
 * factory. Names are generic style names (see docs/trademarks.md).
 */
import type { HLine, Localised, Ruling, Source, Zones } from '../types';

const W = { thin: 0.13, main: 0.2, guide: 0.16, slant: 0.12 } as const;
const L = (fr: string, en: string): Localised => ({ fr, en });
const line = (y: number, role: HLine['role'], colour: HLine['colour'], weight: number, dash?: readonly number[]): HLine =>
  dash ? { y, role, colour, weight, dash } : { y, role, colour, weight };
const fmt = (v: number): string => String(Math.round(v * 100) / 100);
const fmtFr = (v: number): string => fmt(v).replace('.', ',');

const S = {
  slant: { title: 'Slant (handwriting), Wikipedia (en): slant table', url: 'https://en.wikipedia.org/wiki/Slant_(handwriting)', note: 'Roundhand about 55°.' },
  tugboat: { title: 'TUGboat 4 (1983), article on pointed-pen script geometry', url: 'https://tug.org/TUGboat/tb04-1/tb07tobin.pdf', note: 'A slant of about 54°.' },
  ornamentalKey: { title: 'P. R. Spencer, key to practical penmanship (1869), excerpt', url: 'https://history.hanover.edu/courses/excerpts/234spencer.html', note: '52° with the horizontal line, the regular slant for all written letters.' },
  manual1873: { title: 'A manual of penmanship (1873), p. 43–44: the scale of thirds', url: 'https://archive.org/details/paysonduntonscri00paysrich', note: 'One space for short letters, stems 2, loops 3 above; stems 1.5 and loops 2 below.' },
  italic: { title: 'Society for Italic Handwriting, history of italic', url: 'https://italic-handwriting.org/history', note: 'x-height about 5 pen widths, ascenders and descenders of a similar height, pen angle about 45°.' },
  italicSlant: { title: 'Society for Italic Handwriting, simple geometric aspects of italic', url: 'https://www.italic-handwriting.org/magazine/articles/technique/simple-geometric-aspects-of-italic', note: 'Slope not more than 10° from the vertical.' },
  johnston: { title: 'E. Johnston, Writing & Illuminating, & Lettering (1906), fig. 50', url: 'https://archive.org/details/writingilluminat00john_0', note: 'o about four thick strokes high; lines about three times the o height apart.' },
  bookhands: { title: 'bookhands package documentation (CTAN): proportions measured from manuscripts', url: 'https://tug.ctan.org/fonts/bookhands/uncial/uncial.dtx', note: 'Textura 3–5 nib widths, pen angle 30–45°.' },
  copybook: { title: 'Copybook (education), Wikipedia (en)', url: 'https://en.wikipedia.org/wiki/Copybook_(education)', note: 'A model at the top of the page, then lines the pupil fills by copying it.' },
  seyesHistory: { title: 'Guichet du savoir (Lyon municipal library): history of the Seyès ruling', url: 'https://www.guichetdusavoir.org/question/voir/8503' },
  graphisme: { title: 'Eduscol, Graphisme et écriture : repères', url: 'https://eduscol.education.fr/document/13549/download', note: 'Large spaces first, then reduced spaces.' },
  colmar: { title: 'Circonscription de Colmar, progressivité du geste d’écriture en maternelle (2018)', url: 'https://circ-ien-colmar.site.ac-strasbourg.fr/wpi/wp-content/uploads/2018/10/Proposition_progressivite_geste_d_ecriture_EM.pdf' },
} satisfies Record<string, Source>;

/**
 * A four-line pointed-pen sheet: ascender space, x-height and descender
 * space in the ratio `asc : 1 : desc` of the x-height, rows touching (the
 * descender line of one row is the ascender line of the next), slant guides.
 */
function pointedPen(x: number, ratio: readonly [number, number], slant: number): { period: number; lines: readonly HLine[]; zones: Zones } {
  const up = x * ratio[0], down = x * ratio[1];
  return {
    period: up + x + down,
    // The descender line of a row is the ascender line of the next.
    lines: [line(0, 'ascender', 'guide', W.guide), line(up, 'midline', 'minor', W.thin), line(up + x, 'baseline', 'major', W.main)],
    zones: { baseline: up + x, xHeight: x, ascender: up + x, descender: down },
  };
}

/** A broad-pen sheet in nib widths: x-height, ascender and descender in nib widths, a gap of `gap` nib widths between rows. */
function broadPen(nib: number, nibs: { x: number; up: number; down: number; gap: number }): { period: number; lines: readonly HLine[]; zones: Zones } {
  const x = nibs.x * nib, up = nibs.up * nib, down = nibs.down * nib, gap = nibs.gap * nib;
  return {
    period: up + x + down + gap,
    lines: [
      line(0, 'ascender', 'guide', W.thin, [1, 1]),
      line(up, 'midline', 'minor', W.guide),
      line(up + x, 'baseline', 'major', W.main),
      line(up + x + down, 'descender', 'guide', W.thin, [1, 1]),
    ],
    zones: {
      baseline: up + x, xHeight: x, ascender: up + x, descender: down,
      unit: { mm: nib, name: L('largeur de bec', 'nib width'), xHeight: nibs.x, ascender: nibs.x + nibs.up, descender: nibs.down },
    },
  };
}

const base = { region: 'CAL' as const, countries: [] as string[], script: 'latin' as const, direction: 'ltr' as const, phase: 2 as const };
const adult: Ruling['level'] = { fr: 'Calligraphie, adolescents et adultes', en: 'Calligraphy, teenagers and adults', ages: [12, 99] };

/** Copperplate (English roundhand) guide sheet with an x-height of `x` mm. */
export function copperplate(x: number): Ruling {
  return {
    ...base,
    id: `cal-copperplate-${fmt(x)}`, family: 'cal-copperplate',
    variant: L(`hauteur d’x ${fmtFr(x)} mm`, `${fmt(x)} mm x-height`),
    names: { fr: `Anglaise (copperplate), x = ${fmtFr(x)} mm`, en: `Copperplate (English roundhand), x = ${fmt(x)} mm` },
    level: adult, progression: { id: 'cal-copperplate', step: x },
    ...pointedPen(x, [1.5, 1.5], 55),
    slant: [{ angle: 55, spacing: x, colour: 'slant', weight: W.slant }],
    layout: { top: 15, bottom: 10 },
    description: L(
      `Plume pointue : hampes, corps et jambages dans le rapport 3 : 2 : 3, obliques à 55° (réglables). Corps de ${fmtFr(x)} mm.`,
      `Pointed pen: ascenders, body and descenders in the ratio 3 : 2 : 3, slant guides at 55° (adjustable). ${fmt(x)} mm body.`,
    ),
    history: L('L’anglaise des maîtres d’écriture anglais du XVIIIe siècle, gravée sur cuivre dans les manuels d’alors, d’où son nom anglais.', 'The roundhand of 18th-century English writing masters, engraved on copper plates in their copybooks, hence its name.'),
    sources: [S.slant, S.tugboat],
    approximate: ['ratio 3 : 2 : 3 (a convention; 2 : 1 : 2 is also taught)', 'slant 52–55°', 'x-height (practice sheets 3–15 mm)'],
  };
}

/**
 * The 19th-century ornamental slanted hand (an American copybook style):
 * one space of `x` mm for short letters, loops 3 spaces, descenders 2,
 * slant 52°. Named by its look, not by the method that taught it.
 */
export function ornamentalSlanted(x: number): Ruling {
  const up = 2 * x, down = 2 * x;
  return {
    ...base,
    id: `cal-ornamental-slanted-${fmt(x)}`, family: 'cal-ornamental-slanted',
    variant: L(`espace de ${fmtFr(x)} mm`, `${fmt(x)} mm space`),
    names: { fr: `Cursive ornementale penchée du XIXᵉ s., espace de ${fmtFr(x)} mm`, en: `19th-century ornamental slanted copybook hand, ${fmt(x)} mm space` },
    level: adult, progression: { id: 'cal-ornamental-slanted', step: x },
    period: up + x + down,
    lines: [line(0, 'ascender', 'guide', W.thin, [1, 1]), line(x, 'top', 'minor', W.thin), line(up, 'midline', 'minor', W.guide), line(up + x, 'baseline', 'major', W.main), line(up + 2 * x, 'bottom', 'minor', W.thin)],
    slant: [{ angle: 52, spacing: x, colour: 'slant', weight: W.slant }],
    zones: { baseline: up + x, xHeight: x, ascender: up + x, descender: down, unit: { mm: x, name: L('espace', 'space'), xHeight: 1, ascender: 3, descender: 2 } },
    layout: { top: 15, bottom: 10 },
    description: L('L’échelle des tiers : lettres courtes sur un espace, hampes droites sur deux et boucles sur trois au-dessus de la ligne, jambages sur deux en dessous, pente de 52°.', 'The scale of thirds: short letters one space high, stems two and loops three above the line, descenders two below, a 52° slant.'),
    history: L('Écriture commerciale américaine du XIXe siècle, enseignée dans les écoles jusqu’au début du XXe.', 'The 19th-century American business hand, taught in schools until the early 20th century.'),
    sources: [S.ornamentalKey, S.manual1873],
    approximate: ['space size in mm'],
  };
}

const broad = (id: string, family: string, names: Localised, nibs: { x: number; up: number; down: number; gap: number }, slant: number | undefined, description: Localised, history: Localised, sources: readonly Source[], approximate: readonly string[]) =>
  (nib: number): Ruling => ({
    ...base,
    id: `${id}-${fmt(nib)}`, family,
    variant: L(`bec de ${fmtFr(nib)} mm`, `${fmt(nib)} mm nib`),
    names: { fr: `${names.fr}, bec de ${fmtFr(nib)} mm`, en: `${names.en}, ${fmt(nib)} mm nib` },
    level: adult, progression: { id: family, step: nib },
    ...broadPen(nib, nibs),
    ...(slant ? { slant: [{ angle: slant, spacing: nibs.x * nib, colour: 'slant' as const, weight: W.slant }] } : {}),
    layout: { top: 15, bottom: 10 },
    description, history, sources, approximate,
  });

export const italic = broad('cal-italic', 'cal-italic', L('Italique', 'Italic'), { x: 5, up: 5, down: 5, gap: 1 }, 82,
  L('Plume large tenue à 45° environ : corps de 5 largeurs de bec, hampes et jambages d’autant, pente de 8° par rapport à la verticale (au plus 10°).', 'Broad pen held at about 45°: a body of 5 nib widths, ascenders and descenders as much again, a slope of 8° from upright (10° at most).'),
  L('La chancelière de la Renaissance italienne, remise à l’honneur au XXe siècle.', 'The chancery hand of the Italian Renaissance, revived in the 20th century.'),
  [S.italic, S.italicSlant], ['gap between rows', 'nib width']);

export const gothic = broad('cal-gothic', 'cal-gothic', L('Gothique (textura)', 'Gothic (textura)'), { x: 5, up: 2, down: 2, gap: 2 }, undefined,
  L('Plume large, droite : corps de 5 largeurs de bec, hampes et jambages courts de 2.', 'Broad pen, upright: a body of 5 nib widths, short ascenders and descenders of 2.'),
  L('L’écriture des livres du Moyen Âge tardif, serrée et anguleuse.', 'The book hand of the late Middle Ages, dense and angular.'),
  [S.bookhands], ['every proportion (measured hands vary from 3 to 5 nib widths)']);

export const foundational = broad('cal-foundational', 'cal-foundational', L('Écriture fondamentale', 'Foundational hand'), { x: 4, up: 3, down: 3, gap: 2 }, undefined,
  L('Plume large, droite : corps de 4 largeurs de bec, hampes et jambages de 3.', 'Broad pen, upright: a body of 4 nib widths, ascenders and descenders of 3.'),
  L('Écriture d’apprentissage de la plume large, tirée en 1906 d’un manuscrit du Xe siècle ; lignes espacées d’environ trois fois la hauteur du o.', 'A teaching hand for the broad pen, drawn in 1906 from a 10th-century manuscript; lines about three times the height of o apart.'),
  [S.johnston], ['ascenders and descenders of 3 nib widths (secondary sources)']);

// ——— Historical copybooks: a model line at the top, practice lines below ———

const copybook = (r: Omit<Ruling, 'region' | 'countries' | 'script' | 'direction' | 'phase'> & Partial<Pick<Ruling, 'region' | 'countries'>>): Ruling => ({ ...base, ...r });

const COPYBOOKS: Ruling[] = [
  copybook({
    id: 'hist-copybook-roundhand', family: 'hist-copybook',
    names: { fr: 'Cahier d’exemples anglais (XVIIIe–XIXe siècle)', en: 'English roundhand copybook (18th–19th century)' },
    level: { fr: 'École, XVIIIe–XIXe siècle', en: 'School, 18th–19th century', ages: [7, 14] },
    progression: { id: 'hist', step: 1 },
    ...pointedPen(4, [1.5, 1.5], 55),
    slant: [{ angle: 55, spacing: 8, colour: 'slant', weight: W.slant }],
    layout: { top: 15, bottom: 10, model: { rows: 1 } },
    description: L('Une ligne modèle en tête de page (la « copie » gravée), puis des lignes d’exercice réglées pour l’anglaise, avec obliques.', 'A model line at the head of the page (the engraved “copy”), then practice lines ruled for roundhand, with slant guides.'),
    history: L('Les élèves recopiaient ligne après ligne la maxime gravée en tête de page.', 'Pupils copied the engraved maxim at the head of the page, line after line.'),
    sources: [S.copybook, S.slant], approximate: ['every dimension (copybooks varied)'],
  }),
  copybook({
    id: 'hist-cahier-ecriture-fr', family: 'hist-copybook',
    names: { fr: 'Cahier d’écriture à ligne modèle (France, vers 1900)', en: 'French writing book with a model line (around 1900)' },
    level: { fr: 'École primaire, IIIe République', en: 'Primary school, around 1900', ages: [6, 12] },
    region: 'FR', countries: ['FR'],
    progression: { id: 'hist', step: 2 },
    period: 10,
    lines: [line(0, 'major', 'major', W.main), line(2.5, 'minor', 'minor', W.thin), line(5, 'minor', 'minor', W.thin), line(7.5, 'minor', 'minor', W.thin)],
    verticals: [{ spacing: 10, colour: 'vertical', weight: W.thin }],
    margin: { side: 'start', distance: 30, colour: 'margin', weight: 0.24 },
    zones: { baseline: 10, xHeight: 2.5, ascender: 7.5, descender: 5, unit: { mm: 2.5, name: L('interligne', 'interline'), xHeight: 1, ascender: 3, descender: 2 } },
    layout: { top: 20, bottom: 10, model: { rows: 1 } },
    description: L('Réglure Seyès agrandie ; la première ligne reçoit le modèle écrit par le maître, que l’élève reproduit sur les lignes suivantes.', 'Enlarged Seyès ruling; the first line takes the teacher’s model, which the pupil copies on the lines below.'),
    history: L('Pratique de la copie de modèle dans l’école primaire française de la fin du XIXe siècle.', 'Model copying in French primary schools at the end of the 19th century.'),
    sources: [S.seyesHistory, S.copybook], approximate: ['the model line written by the teacher (classroom practice, no published layout)', 'interline (2.5 mm here)', 'margin', 'layout'],
  }),
  copybook({
    id: 'hist-copybook-us-slanted', family: 'hist-copybook',
    names: { fr: 'Cahier d’exemples à cursive ornementale penchée (États-Unis, XIXᵉ s.)', en: '19th-century ornamental slanted copybook (United States)' },
    level: { fr: 'École, XIXe siècle', en: 'School, 19th century', ages: [8, 14] },
    region: 'CAL',
    progression: { id: 'hist', step: 3 },
    ...(({ period, lines, zones }) => ({ period, lines, zones }))(ornamentalSlanted(3)),
    sources: [S.manual1873, S.copybook],
    slant: [{ angle: 52, spacing: 6, colour: 'slant', weight: W.slant }],
    layout: { top: 15, bottom: 10, model: { rows: 1 } },
    description: L('Ligne modèle imprimée, puis lignes d’exercice avec obliques à 52°.', 'A printed model line, then practice lines with 52° slant guides.'),
    history: L('Les cahiers d’exemples américains imprimaient une ligne modèle au-dessus des lignes à recopier.', 'American copybooks printed a model line above the lines to copy.'),
    approximate: ['space size in mm'],
  }),
];

// ——— Pre-writing guides (patterns are out of scope: only the guides) ———

const prewriting = (band: number, step: number): Ruling => ({
  ...base, region: 'FR', countries: ['FR', 'BE', 'CH'],
  id: `fr-graphisme-${band}`, family: 'fr-graphisme',
  variant: L(`bandes de ${band} mm`, `${band} mm bands`),
  names: { fr: `Bandes de graphisme, ${band} mm`, en: `Pre-writing bands, ${band} mm`, native: 'lignes de graphisme', nativeLang: 'fr' },
  level: { fr: 'Maternelle', en: 'Nursery and kindergarten', ages: [3, 6] },
  progression: { id: 'fr-graphisme', step },
  period: band * 1.5,
  lines: [line(0, 'top', 'guide', 0.3), line(band, 'baseline', 'major', 0.3)],
  bands: [{ from: 0, to: band, colour: 'band' }],
  zones: { baseline: band, xHeight: band, ascender: band, descender: band / 2 },
  layout: { top: 15, bottom: 10 },
  description: L(`Bandes de ${band} mm entre deux lignes épaisses, pour tracer des motifs avant l’écriture ; elles se resserrent à mesure que le geste s’affine.`, `${band} mm bands between two thick lines, for drawing patterns before writing; they narrow as the gesture gets finer.`),
  sources: [S.graphisme, S.colmar], approximate: ['every dimension (the official guidance says only large spaces, then reduced ones)'],
});

export const CALLIGRAPHY_RULINGS: readonly Ruling[] = [
  prewriting(30, 1), prewriting(20, 2), prewriting(10, 3),
  ...COPYBOOKS,
  copperplate(4), copperplate(5), copperplate(7),
  ornamentalSlanted(3), ornamentalSlanted(4),
  italic(2), italic(3), italic(3.8),
  gothic(2), gothic(3.8),
  foundational(3), foundational(3.8),
];
