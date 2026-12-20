// EMBED-028: the editor's stylesheet for a host page. `styles.css` is written for an
// isolated editor surface (it styles `*`, `html`, `body`, bare buttons and `:root`);
// `host.css` is the same stylesheet with every rule confined to the editor's own
// elements, those of class `ic-editor` (its dialogs) and what they contain.

/** The class the editor puts on each element it adds to a host page. */
export const EDITOR_ROOT = 'ic-editor';
const SCOPE = `:is(.${EDITOR_ROOT}, .${EDITOR_ROOT} *)`;
// The page's own elements: their qualifiers (a theme, a state of the app) still apply.
const PAGE = /^(?::root|html|body)(?![\w-])/;
// What the editor may take from the page's own rules: theme variables and inherited looks.
const INHERITED = /^(?:--[\w-]+|color-scheme|color|font-family)$/;

/** Splits at the commas, or other characters, outside brackets, parentheses and strings. */
function split(text, at) {
  const parts = [];
  let depth = 0, quote = '', start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (depth === 0 && at(c, text, i)) { parts.push(text.slice(start, i)); start = i + 1; }
  }
  parts.push(text.slice(start));
  return parts;
}

/** The compounds of a complex selector, and the combinators between them. */
function compounds(selector) {
  const out = [];
  const tokens = split(selector.trim().replace(/\s*([>+~])\s*/g, ' $1 ').replace(/\s+/g, ' '), (c) => c === ' ');
  for (const t of tokens) if (t) out.push(t);
  return out;
}

/** One complex selector confined to the editor, or null when it only names the page itself. */
function scopeSelector(selector) {
  const parts = compounds(selector);
  const j = parts.findIndex((p) => !/^[>+~]$/.test(p) && !PAGE.test(p));
  if (j < 0) return null;
  const c = parts[j];
  // Before a pseudo-element, which ends a compound.
  const k = c.indexOf('::');
  parts[j] = k < 0 ? `${c}${SCOPE}` : `${c.slice(0, k)}${SCOPE}${c.slice(k)}`;
  return parts.join(' ');
}

/** The rules of a block, at-rules kept with their own blocks scoped. */
function scopeBlock(text) {
  let out = '', depth = 0, start = 0, head = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '{') { if (depth++ === 0) { head = text.slice(start, i).trim(); start = i + 1; } }
    else if (c === '}' && --depth === 0) {
      const body = text.slice(start, i);
      start = i + 1;
      if (/^@(media|supports|container|layer)\b/.test(head)) { out += `${head} {\n${scopeBlock(body)}}\n`; continue; }
      if (head.startsWith('@')) { out += `${head} {${body}}\n`; continue; }
      const scoped = split(head, (ch) => ch === ',').map((s) => s.trim()).filter(Boolean).map((s) => ({ s, x: scopeSelector(s) }));
      const inside = scoped.filter((p) => p.x).map((p) => p.x);
      if (inside.length) out += `${inside.join(',\n')} {${body}}\n`;
      // The page's own rules: only the theme variables and inherited looks, for the editor's elements.
      const page = scoped.filter((p) => !p.x).map((p) => `${p.s} .${EDITOR_ROOT}`);
      const kept = split(body, (ch) => ch === ';').map((d) => d.trim()).filter((d) => INHERITED.test(d.split(':')[0].trim()));
      if (page.length && kept.length) out += `${page.join(',\n')} { ${kept.join('; ')}; }\n`;
    }
  }
  return out;
}

/** The stylesheet with every rule confined to the editor's elements. */
export function scopeCss(css) {
  return scopeBlock(css.replace(/\/\*[\s\S]*?\*\//g, ''));
}

/** The selectors of a stylesheet that could match an element outside the editor. */
export function unscopedSelectors(css) {
  const bad = [];
  const walk = (text) => {
    let depth = 0, start = 0, head = '';
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '{') { if (depth++ === 0) { head = text.slice(start, i).trim(); start = i + 1; } }
      else if (c === '}' && --depth === 0) {
        const body = text.slice(start, i);
        start = i + 1;
        if (/^@(media|supports|container|layer)\b/.test(head)) walk(body);
        else if (!head.startsWith('@')) {
          for (const s of split(head, (ch) => ch === ',').map((x) => x.trim())) {
            const parts = compounds(s);
            const last = parts[parts.length - 1];
            // Either one compound confined to the editor, or the editor's root itself under the page.
            const ok = parts.some((p) => p.includes(SCOPE)) || (last === `.${EDITOR_ROOT}` && parts.slice(0, -1).every((p) => PAGE.test(p)));
            if (!ok) bad.push(s);
          }
        }
      }
    }
  };
  walk(css.replace(/\/\*[\s\S]*?\*\//g, ''));
  return bad;
}
