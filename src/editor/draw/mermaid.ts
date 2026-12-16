/** A host-provided Mermaid renderer must not access the network, vault, or filesystem. */
export type MermaidRenderResult =
  | { status: 'rendered'; svg: string; width: number; height: number }
  | { status: 'invalid' | 'unsupported' | 'cancelled' | 'unavailable' };
export type MermaidRenderer = (source: string, options?: { signal?: AbortSignal }) => Promise<MermaidRenderResult>;

const SVG_NS = 'http://www.w3.org/2000/svg';
const tags = new Set(['svg', 'g', 'defs', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'title', 'desc', 'marker', 'clippath', 'lineargradient', 'radialgradient', 'stop', 'use']);
const attributes = new Set(['id', 'class', 'viewbox', 'preserveaspectratio', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'd', 'points', 'transform', 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'alignment-baseline', 'dx', 'dy', 'offset', 'stop-color', 'stop-opacity', 'gradientunits', 'gradienttransform', 'markerunits', 'markerwidth', 'markerheight', 'refx', 'refy', 'orient', 'marker-start', 'marker-mid', 'marker-end', 'clip-path', 'href', 'role', 'aria-label', 'aria-hidden']);

/** Validate an inert standalone SVG before it reaches any live DOM. */
export function passiveMermaidSvg(source: string): string {
  if (!source || source.length > 1_000_000 || /<!|<\?/i.test(source)) throw new Error('Unsupported Mermaid SVG');
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const root = doc.documentElement;
  if (root.localName !== 'svg' || root.namespaceURI !== SVG_NS || doc.querySelector('parsererror')) throw new Error('Invalid Mermaid SVG');
  const viewBox = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  if (viewBox.length !== 4 || !viewBox.every(Number.isFinite) || viewBox[2]! <= 0 || viewBox[3]! <= 0) throw new Error('Unsupported Mermaid SVG viewBox');
  const seen = new Set<string>();
  const references = new Set<string>();
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (el.namespaceURI !== SVG_NS || !tags.has(el.localName.toLowerCase())) throw new Error('Unsupported Mermaid SVG element');
    for (const attr of Array.from(el.attributes)) {
      if (attr.name === 'xmlns' && el === root && attr.value === SVG_NS) continue;
      if (attr.namespaceURI && attr.namespaceURI !== 'http://www.w3.org/1999/xlink') throw new Error('Unsupported Mermaid SVG attribute');
      const name = attr.localName.toLowerCase(), value = attr.value.trim();
      if (!attributes.has(name) || /[\\\u0000-\u001f]|javascript:|@import|expression\s*\(/i.test(value)) throw new Error('Unsupported Mermaid SVG attribute');
      if (name === 'font-family' && !/^(?:sans-serif|serif|monospace)$/i.test(value)) throw new Error('Unsupported Mermaid SVG font');
      if (name === 'class') { el.removeAttributeNode(attr); continue; }
      if (name === 'id') {
        if (!/^[\w.-]+$/.test(value) || seen.has(value)) throw new Error('Invalid Mermaid SVG id');
        seen.add(value);
      }
      if (name === 'href' && !/^#[\w.-]+$/.test(value)) throw new Error('External Mermaid SVG reference');
      if (name === 'href') references.add(value.slice(1));
      const remaining = value.replace(/url\(\s*['"]?#([\w.-]+)['"]?\s*\)/gi, (_match, ref: string) => { references.add(ref); return ''; });
      if (/url\s*\(/i.test(remaining)) throw new Error('External Mermaid SVG reference');
    }
  }
  if ([...references].some(ref => !seen.has(ref))) throw new Error('Missing Mermaid SVG reference');
  return new XMLSerializer().serializeToString(root);
}

/** Isolate internal references between independently rendered objects. */
export function scopedMermaidSvg(source: string, id: string, x: number, y: number, width: number, height: number): string {
  const doc = new DOMParser().parseFromString(passiveMermaidSvg(source), 'image/svg+xml');
  const root = doc.documentElement;
  const prefix = `inkcommons-${Array.from(id).map(c => c.codePointAt(0)!.toString(16)).join('-')}-`;
  for (const el of [root, ...root.querySelectorAll('*')]) {
    for (const attr of Array.from(el.attributes)) {
      if (attr.localName === 'id') attr.value = prefix + attr.value;
      else if (attr.localName === 'href' && attr.value.startsWith('#')) attr.value = '#' + prefix + attr.value.slice(1);
      else attr.value = attr.value.replace(/url\(\s*(['"]?)#([\w.-]+)\1\s*\)/gi, (_all, _quote, ref: string) => `url(#${prefix}${ref})`);
    }
  }
  root.setAttribute('x', String(x)); root.setAttribute('y', String(y));
  root.setAttribute('width', String(width)); root.setAttribute('height', String(height));
  root.setAttribute('data-id', id);
  return new XMLSerializer().serializeToString(root);
}
