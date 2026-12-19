# Trademark review of the rulings catalogue

The rulings module, the site's notebook atlas and picker, the generated PDFs, the ids, the file names and the commit messages use generic or descriptive names only. This page records the review of each name.

## Policy

1. No brand or trademarked names in labels, ids, file names or PDF footers. That covers paper and notebook makers and commercial handwriting methods. No logos, trade dress or product photos.
2. A term stays only when sources show it in generic use. When a term is, or may be, a registered mark or a protected name, the catalogue uses a descriptive label instead and leaves the term out.
3. Geometry only. Each ruling encodes the generic layout as standards, pedagogy or encyclopaedic sources document it, never a maker's proprietary design (covers, header boxes, branded colour schemes).
4. `tests/rulings.mjs` checks every descriptor (except citation URLs), every generated PDF and this documentation against a denylist. The denylist is stored as SHA-256 hashes of normalised names (`tests/fixtures/trademark-denylist.json`), so the names themselves never appear in the repository.

Citation URLs are exempt from the check. Some point to a retailer's page because it is the only published source for a dimension. The URL cites the source; it does not label a ruling.

## Names reviewed

| Name | Decision | Basis |
|---|---|---|
| Seyès | Generic: kept | The name of the ruling's 1892 inventor. It is used generically in French for the ruling, and the 1892 filing has long expired. Sources: [Réglure, Wikipédia](https://fr.wikipedia.org/wiki/R%C3%A9glure); the French education ministry uses it generically in its [2013 document on school writing models](https://eduscol.education.gouv.fr/sites/default/files/document/documentaccompagnementpolicesdecaracterescursivesv2295059pdf-76290.pdf). |
| grands carreaux, petits carreaux, ligné | Generic: kept | Ordinary French words for the rulings. Source: Wikipédia, Réglure. |
| Lineatur (1, 2, 3, 4, 27, 28) | Generic: kept | The German word for "ruling". The numbers come from the DIN 16552-1 standard. Source: [Lineatur, Wikipedia (de)](https://de.wikipedia.org/wiki/Lineatur). |
| rigatura A, B, C; quadretti | Generic: kept | The Italian words for "ruling" and "squares". The letters are the common school classification shared across makers. Sources: [portalebambini.it](https://portalebambini.it/blog-quaderni-scuola/), [ingroscart.it](https://www.ingroscart.it/rigature-dei-quaderni-quale-quaderno-per-quale-classe.html). |
| pauta, cuadrícula | Generic: kept | The Spanish words for "guide lines" and "squares". Source: [materialescolar.es](https://www.materialescolar.es/blog/la-guia-de-los-cuadernos-pautados/). |
| The Spanish term for squares combined with guide lines | Omitted. Descriptive substitute: "quadrillage avec lignes guides" / "squares with guide lines" / "cuadrícula con pauta", id `es-squares-guides-*` | The term is tied to a single maker. Neither the term nor the maker's name appears; both are in the hashed denylist. |
| kosaya lineyka (косая линейка), uzkaya lineyka (узкая линейка), kletka (клетка) | Generic: kept | Ordinary Russian words ("slanted ruling", "narrow ruling", "squares"). GOST 12063-89 names the rulings by type number. |
| primary ruled, wide ruled, college ruled, narrow ruled | Generic: kept | Generic US terms. Source: [Ruled paper, Wikipedia](https://en.wikipedia.org/wiki/Ruled_paper). |
| US commercial handwriting methods | Omitted. Descriptive substitutes: "upright ball-and-stick print methods" and "slanted print methods" | The two programme names, and a third commercial programme, are trademarks. They are in the hashed denylist. |
| feint, wide feint, narrow feint | Generic: kept | The British stationery term for faint ruled lines. Source: Wikipedia, Ruled paper. |
| Montessori | Omitted. Descriptive substitute: "Bandes colorées ciel / herbe / terre" / "Sky / grass / earth coloured bands" | The name is protected in some jurisdictions, and the three-band sheet is a common classroom practice that is not specific to it. It is in the denylist. |
| sky / grass / earth | Generic: kept | Generic classroom vocabulary. |
| highlighted paper | Generic: kept | Descriptive occupational-therapy term. |
| Notebook and paper makers, retailers | Omitted | None appears in labels, descriptions, source titles or PDFs. They are in the hashed denylist. |

### Phase 2: calligraphy, copybooks and pre-writing

| Name | Decision | Basis |
|---|---|---|
| Copperplate | Generic: kept, always paired with "English roundhand" / « anglaise » | A style name in encyclopaedic use ([Slant (handwriting), Wikipedia](https://en.wikipedia.org/wiki/Slant_(handwriting))). Never written next to "Gothic", to avoid confusion with a typeface named "Copperplate Gothic". |
| Spencerian | **Not used** (maintainer decision): labelled "19th-century ornamental slanted copybook hand" / « cursive ornementale penchée du XIXᵉ s. », ids `cal-ornamental-slanted-*` and `hist-copybook-us-slanted` | A writing-method name; the project avoids method names by policy. Added to the hashed denylist. Sources are cited by author and date only. |
| Italic, Gothic (textura), Foundational hand | Generic: kept | Palaeography and calligraphy style names. Typefaces with similar names exist, so the labels read as hands ("Italic, 3 mm nib"), never as font names. |
| copybook, cahier d’écriture, graphisme | Generic: kept | Ordinary words ([Copybook (education), Wikipedia](https://en.wikipedia.org/wiki/Copybook_(education)); Eduscol). |
| Commercial school-handwriting programmes listed in encyclopaedic slant tables | Omitted | Trademarks; not reused. |

### Phase 3: CJK grids, Devanagari and Arabic

| Name | Decision | Basis |
|---|---|---|
| 田字格, 米字格, 九宫格, 回宫格 | Generic: kept | Grid names in pedagogy and encyclopaedic use ([Language Log](https://languagelog.ldc.upenn.edu/nll/?p=61312)); 田字格 appears in the mandatory standard GB 40070-2021. |
| 拼音本, 四线三格, 作文本, 方格 | Generic: kept | Ordinary words for school books ("pinyin book", "four lines, three zones", "composition book", "squares"). |
| 原稿用紙 | Generic: kept | The title of the Japanese standard JIS S 5508. Several makers sell lines whose names build on this word; none is used. |
| 練習帳 | Generic: kept, as 国語練習帳 and 漢字練習帳 | "Practice book". The neighbouring word 学習帳 is part of registered product-line names and is **not** used anywhere. School supply lists name these notebooks by cells per column, and so does the catalogue. |
| 깍두기 공책, 원고지 | Generic: kept | Common words ([원고지, Wikipedia](https://ko.wikipedia.org/wiki/%EC%9B%90%EA%B3%A0%EC%A7%80)). |
| सुलेख पुस्तिका, shirorekha | Generic: kept | "Handwriting book"; the name of the headline stroke ([Devanagari, Wikipedia](https://en.wikipedia.org/wiki/Devanagari)). Indian notebook makers' series names are omitted. |
| كراسة الخط, naskh, ruqʿah, nuqta | Generic: kept | "Handwriting book" and the names of two hands and of the pen dot ([The Met](https://www.metmuseum.org/learn/educators/curriculum-resources/art-of-the-islamic-world/unit-two/proportional-scripts)). |

No trademark register was searched for the CJK, Hindi or Arabic names; the decisions rest on standards, encyclopaedias and school supply lists.

## Branding

### Third-party trade dress

Default colours come from generic school conventions, not from any maker's look:

- Seyès: blue-violet main lines, light blue thin lines and verticals, red margin, as described in [Réglure, Wikipédia](https://fr.wikipedia.org/wiki/R%C3%A9glure) and used across French school notebooks.
- Ruled and squared paper: light blue or grey lines and a red or pink margin, the general convention in [Ruled paper, Wikipedia](https://en.wikipedia.org/wiki/Ruled_paper).
- Russian rulings: the GOST allows violet, green, blue or grey lines with a red margin; the catalogue uses the same palette as the others.
- US handwriting paper: blue top line and dotted midline, red baseline, the common convention for handwriting tablets.
- Indian four-line paper: red outer lines and blue inner lines, as the name "red and blue" notebooks says. The colour order is unsourced and marked approximate.
- Sky / grass / earth: blue, green and brown, the colours the classroom practice is named after.
- Character grids: one border colour and dashed guides in the main-line colour family, not the red or green of particular products.
- Devanagari: a red headline and a blue baseline, after the red-and-blue convention of Indian notebooks (unsourced, marked approximate).
- Palettes: `mono`, `high-contrast` and `non-glare` (cream sheet, after the British Dyslexia Association style guide) are generic accessibility palettes.

There are no covers, header boxes, logos or product photos. Every ruling encodes only the generic geometry.

### InkCommons branding

- Printed sheets are blank by default: no footer, name or URL. The footer is opt-in. It shows the ruling's generic name, optionally followed by the address of the notebook atlas, in small grey Helvetica. There is no logo and no tagline.
- The site's atlas and picker pages use the site's existing header, typography and colours.

## Maintainer decisions

- Retailers' product sheets and buying guides stay as citations, without naming the brand where possible. They carry `product: true`; the catalogue marks them "product sheet, approximate" and adds that note to the ruling's approximate dimensions. Our own measurements may replace them later.
- Writing-method names are avoided: "Spencerian" became a descriptive label (above). The sky / grass / earth label stands in for the method name it replaces, and the Spanish maker stays omitted.
- The opt-in footer reads "<ruling name> · inkcommons.github.io/papers/"; sheets stay blank by default.
