// src/model.ts
function emptyDrawing(width = 640, height = 400) {
  return { width, height, grid: 10, showGrid: true, shapes: [] };
}
var counter = 0;
function newId(d) {
  const ids = new Set(d.shapes.map((s) => s.id));
  let id;
  do
    id = `s${(++counter).toString(36)}`;
  while (ids.has(id));
  return id;
}

// src/inkml.ts
var INKML_START = /^\s*(?:<\?xml[^>]*>\s*)?<ink(?:\s|>)/i;
var INKML_NS = "http://www.w3.org/2003/InkML";
var INKML_TYPE = "application/inkml+xml";
var esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var n = (v) => String(Math.round(v * 100) / 100);
var n1 = (v) => String(Math.round(v * 10) / 10);
function channelsOf(s, compact = false) {
  const len = s.points.length;
  const pressure = s.pressure?.length === len ? ["F"] : [];
  if (compact) return ["X", "Y", ...pressure];
  return ["X", "Y", ...pressure, ...s.time?.length === len ? ["T"] : [], ...s.tilt?.length === len ? ["OTx", "OTy"] : []];
}
var CHANNEL_ATTRS = {
  X: 'type="decimal"',
  Y: 'type="decimal"',
  F: 'type="decimal" min="0" max="1"',
  T: 'type="integer" units="ms"',
  OTx: 'type="decimal" units="deg"',
  OTy: 'type="decimal" units="deg"'
};
var channelAttrs = (c, compact) => compact ? CHANNEL_ATTRS[c].replace(/^type="decimal" ?/, "") : CHANNEL_ATTRS[c];
var traceFormat = (channels, compact, id) => `<traceFormat${id ? ` xml:id="${id}"` : ""}>${channels.map((c) => `<channel name="${c}"${channelAttrs(c, compact) ? ` ${channelAttrs(c, compact)}` : ""}/>`).join("")}</traceFormat>`;
function traceValues(s, channels, compact) {
  if (compact)
    return s.points.map(([x, y], i) => [n1(x), n1(y), ...channels.includes("F") ? [n(s.pressure[i])] : []].join(" ")).join(",");
  return s.points.map(
    ([x, y], i) => channels.map((c) => {
      switch (c) {
        case "X":
          return n(x);
        case "Y":
          return n(y);
        case "F":
          return n(s.pressure[i]);
        case "T":
          return String(Math.round(s.time[i]));
        case "OTx":
          return n(s.tilt[i][0]);
        case "OTy":
          return n(s.tilt[i][1]);
      }
    }).join(" ")
  ).join(", ");
}
function inkElement(d, { compact = false } = {}) {
  const strokes = d.shapes.filter((s) => s.kind === "free" && s.points.length > 0);
  if (!strokes.length) return "";
  const brushes = /* @__PURE__ */ new Map();
  const brushOf = (s) => {
    const props = [`<brushProperty name="color" value="${esc(s.stroke ?? "#000000")}"/>`, `<brushProperty name="width" value="${n(s.width ?? 2.5)}"/>`];
    if (s.opacity !== void 0 && s.opacity < 1) props.push(`<brushProperty name="transparency" value="${Math.round((1 - s.opacity) * 255)}"/>`);
    const key = props.join("");
    if (!brushes.has(key)) brushes.set(key, `pwo-brush-${brushes.size + 1}`);
    return brushes.get(key);
  };
  const formats = /* @__PURE__ */ new Map();
  const sessions = /* @__PURE__ */ new Set();
  const contexts = /* @__PURE__ */ new Map();
  const descriptions = strokes.map((stroke) => {
    const channels = channelsOf(stroke, compact);
    const format = `pwo-${channels.join("")}`;
    formats.set(format, channels);
    const session = channels.includes("T") && Number.isSafeInteger(stroke.timeSession) && Number.isFinite(stroke.timeOffset) ? stroke.timeSession : void 0;
    if (session !== void 0) sessions.add(session);
    return { stroke, channels, format, session };
  });
  const explicitContext = formats.size > 1 || sessions.size > 0;
  const traces = descriptions.map(({ stroke, channels, format, session }) => {
    const context = session === void 0 ? `${format}-context` : `${format}-session-${session}`;
    if (explicitContext) {
      const clock = session === void 0 ? "" : ` timestampRef="#pwo-session-${session}"`;
      contexts.set(context, `<context xml:id="${context}" traceFormatRef="#${format}"${clock}/>`);
    }
    const offset = session === void 0 ? "" : ` timeOffset="${stroke.timeOffset}"`;
    const reference = explicitContext ? ` contextRef="#${context}"` : "";
    return `<trace${reference}${offset} brushRef="#${brushOf(stroke)}">${traceValues(stroke, channels, compact)}</trace>`;
  }).join("");
  const definitions = [...brushes].map(([props, id]) => `<brush xml:id="${id}">${props}</brush>`).join("") + [...sessions].map((id) => `<timestamp xml:id="pwo-session-${id}"/>`).join("") + (explicitContext ? [...formats].map(([id, c]) => traceFormat(c, compact, id)).join("") : "") + [...contexts.values()].join("");
  const defaultFormat = explicitContext ? "" : traceFormat([...formats.values()][0], compact);
  return `<ink xmlns="${INKML_NS}"><definitions>${definitions}</definitions>${defaultFormat}${traces}</ink>`;
}
function toInkml(d, options = {}) {
  const ink = inkElement(d, options) || `<ink xmlns="${INKML_NS}"/>`;
  return options.compact ? ink : `<?xml version="1.0" encoding="UTF-8"?>
${ink}
`;
}
function isInkml(text) {
  return INKML_START.test(text);
}
var idOf = (el) => el.getAttribute("xml:id") ?? el.getAttributeNS("http://www.w3.org/XML/1998/namespace", "id");
var ref = (value) => (value ?? "").replace(/^#/, "");
var kids = (el, name) => [...el.children].filter((c) => c.localName === name);
function readFormat(el) {
  const channels = [...kids(el, "channel"), ...kids(el, "intermittentChannels").flatMap((c) => kids(c, "channel"))].map((c) => {
    const num = (a) => c.hasAttribute(a) && Number.isFinite(parseFloat(c.getAttribute(a))) ? parseFloat(c.getAttribute(a)) : void 0;
    return { name: c.getAttribute("name") ?? "", min: num("min"), max: num("max"), units: c.getAttribute("units") ?? void 0 };
  });
  return { channels };
}
function readTrace(text, count) {
  const mode = Array(count).fill("!");
  const last = Array(count).fill(0);
  const speed = Array(count).fill(0);
  const out = [];
  for (const raw of text.split(",")) {
    if (!raw.trim()) continue;
    const point = [];
    let i = 0;
    for (const m of raw.matchAll(/([!'"]?)\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|\?|\*)/g)) {
      if (i >= count) break;
      if (m[1]) mode[i] = m[1];
      const token = m[2];
      if (token === "?") point.push(void 0);
      else if (token === "*") point.push(last[i]);
      else {
        const v = parseFloat(token);
        let x;
        if (mode[i] === "'") {
          speed[i] = v;
          x = last[i] + v;
        } else if (mode[i] === '"') {
          speed[i] = speed[i] + v;
          x = last[i] + speed[i];
        } else {
          x = v;
          speed[i] = out.length ? x - last[i] : 0;
        }
        last[i] = x;
        point.push(x);
      }
      i++;
    }
    out.push(point);
  }
  return out;
}
var round = (v, k) => Math.round(v * k) / k;
function fromInkml(text, options = {}) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  const root = doc.documentElement;
  if (root.localName !== "ink" || doc.querySelector("parsererror")) throw new Error("Not an InkML file");
  const formats = /* @__PURE__ */ new Map();
  const brushes = /* @__PURE__ */ new Map();
  const contexts = /* @__PURE__ */ new Map();
  const all = (name) => [...root.getElementsByTagNameNS("*", name)];
  for (const el of all("traceFormat")) if (idOf(el)) formats.set(idOf(el), readFormat(el));
  for (const el of all("brush")) if (idOf(el)) brushes.set(idOf(el), el);
  const sessions = /* @__PURE__ */ new Map();
  for (const el of all("timestamp")) {
    const id = idOf(el);
    if (id && !["time", "timeString", "timestampRef", "timeOffset"].some((a) => el.hasAttribute(a))) sessions.set(id, sessions.size + 1);
  }
  const contextOf = (el, base) => {
    const inline = kids(el, "traceFormat")[0];
    const brush = kids(el, "brush")[0];
    return {
      session: el.hasAttribute("timestampRef") ? sessions.get(ref(el.getAttribute("timestampRef"))) : base.session,
      format: inline ? readFormat(inline) : formats.get(ref(el.getAttribute("traceFormatRef"))) ?? base.format,
      brush: brush ?? brushes.get(ref(el.getAttribute("brushRef"))) ?? base.brush
    };
  };
  for (const el of all("context")) if (idOf(el)) contexts.set(idOf(el), contextOf(el, {}));
  const raws = [];
  const walk = (el, current) => {
    for (const child of [...el.children]) {
      switch (child.localName) {
        case "traceFormat":
          current = { ...current, format: readFormat(child) };
          break;
        case "context":
          current = contextOf(child, contexts.get(ref(child.getAttribute("contextRef"))) ?? current);
          break;
        case "traceGroup": {
          const own = contexts.get(ref(child.getAttribute("contextRef")));
          walk(child, { ...own ?? current, brush: brushes.get(ref(child.getAttribute("brushRef"))) ?? own?.brush ?? current.brush });
          break;
        }
        case "trace": {
          const own = contexts.get(ref(child.getAttribute("contextRef"))) ?? current;
          const format = own.format ?? { channels: [{ name: "X" }, { name: "Y" }] };
          const offset = child.getAttribute("timeOffset");
          raws.push({ session: own.session, offset: offset?.trim() ? Number(offset) : void 0, values: readTrace(child.textContent ?? "", format.channels.length), format, brush: brushes.get(ref(child.getAttribute("brushRef"))) ?? own.brush });
          break;
        }
      }
    }
    return current;
  };
  walk(root, {});
  let strongest = 0;
  for (const r of raws) {
    const f = r.format.channels.findIndex((c) => c.name === "F");
    if (f >= 0 && r.format.channels[f].max === void 0) for (const p of r.values) strongest = Math.max(strongest, p[f] ?? 0);
  }
  const strokes = [];
  for (const r of raws) {
    const at = (name) => r.format.channels.findIndex((c) => c.name === name);
    const [ix, iy, iF, iT, itx, ity] = [at("X"), at("Y"), at("F"), at("T"), at("OTx"), at("OTy")];
    const rows = r.values.filter((p) => p[ix] !== void 0 && p[iy] !== void 0);
    if (ix < 0 || iy < 0 || !rows.length) continue;
    const s = { kind: "free", points: rows.map((p) => [round(p[ix], 100), round(p[iy], 100)]) };
    if (iF >= 0) {
      const c = r.format.channels[iF];
      const [lo, hi] = [c.min ?? 0, c.max ?? (strongest > 1 ? strongest : 1)];
      s.pressure = rows.map((p) => round(Math.min(1, Math.max(0, ((p[iF] ?? (lo + hi) / 2) - lo) / (hi - lo || 1))), 100));
    }
    if (iT >= 0) {
      const k = r.format.channels[iT].units === "s" ? 1e3 : 1;
      const t0 = (rows[0][iT] ?? 0) * k;
      if (r.session !== void 0 && Number.isFinite(r.offset)) {
        s.timeSession = r.session;
        s.timeOffset = r.offset;
      }
      s.time = rows.map((p) => Math.round((p[iT] ?? 0) * k - t0));
    }
    if (itx >= 0 && ity >= 0) {
      const k = (i) => r.format.channels[i].units === "rad" ? 180 / Math.PI : 1;
      s.tilt = rows.map((p) => [round((p[itx] ?? 0) * k(itx), 100), round((p[ity] ?? 0) * k(ity), 100)]);
    }
    const prop = (name) => r.brush && kids(r.brush, "brushProperty").find((b) => b.getAttribute("name") === name)?.getAttribute("value") || void 0;
    s.stroke = prop("color") ?? "#000000";
    s.width = parseFloat(prop("width") ?? "") || 2.5;
    const transparency = parseFloat(prop("transparency") ?? "");
    if (transparency > 0) s.opacity = round(1 - Math.min(255, transparency) / 255, 1e3);
    strokes.push(s);
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const stroke of strokes) for (const [x, y] of stroke.points) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  if (options.preserveCoordinates) {
    if (strokes.length && [x0, y0, x1, y1].some((v) => !Number.isFinite(v) || Math.abs(v) > 1e5)) throw new Error("Ink coordinates exceed the supported canvas bounds");
    const originX = strokes.length ? Math.min(0, Math.floor(x0 - 20)) : 0;
    const originY = strokes.length ? Math.min(0, Math.floor(y0 - 20)) : 0;
    const right = Math.max(options.minWidth ?? 640, strokes.length ? Math.ceil(x1 + 20) : 0);
    const bottom = Math.max(options.minHeight ?? 400, strokes.length ? Math.ceil(y1 + 20) : 0);
    const d2 = emptyDrawing(right - originX, bottom - originY);
    if (originX) d2.originX = originX;
    if (originY) d2.originY = originY;
    d2.showGrid = false;
    for (const s of strokes) d2.shapes.push({ id: newId(d2), ...s });
    return d2;
  }
  const extent = Math.max(x1 - x0, y1 - y0);
  const scale = extent > 4e3 ? 2e3 / extent : 1;
  const [dx, dy] = [x0 < 0 || scale !== 1 ? 20 - x0 * scale : 0, y0 < 0 || scale !== 1 ? 20 - y0 * scale : 0];
  if (scale !== 1 || dx || dy) for (const s of strokes) s.points = s.points.map(([x, y]) => [round(x * scale + dx, 100), round(y * scale + dy, 100)]);
  const d = strokes.length ? emptyDrawing(Math.max(50, Math.ceil(x1 * scale + dx + 20)), Math.max(50, Math.ceil(y1 * scale + dy + 20))) : emptyDrawing();
  d.showGrid = false;
  for (const s of strokes) d.shapes.push({ id: newId(d), ...s });
  return d;
}

// src/canvas.ts
var LIMIT = 1e5;
var CHUNK = 600;
var MARGIN = 80;
function growCanvas(bounds, point) {
  let { originX: x, originY: y, width, height } = bounds;
  if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) return { originX: x, originY: y, width, height };
  if (point[0] < x + MARGIN) {
    const extra = Math.min(x + LIMIT, Math.ceil((x + MARGIN - point[0]) / CHUNK) * CHUNK);
    x -= Math.max(0, extra);
    width += Math.max(0, extra);
  }
  if (point[1] < y + MARGIN) {
    const extra = Math.min(y + LIMIT, Math.ceil((y + MARGIN - point[1]) / CHUNK) * CHUNK);
    y -= Math.max(0, extra);
    height += Math.max(0, extra);
  }
  if (point[0] > x + width - MARGIN) width += Math.max(0, Math.min(LIMIT - x - width, Math.ceil((point[0] - x - width + MARGIN) / CHUNK) * CHUNK));
  if (point[1] > y + height - MARGIN) height += Math.max(0, Math.min(LIMIT - y - height, Math.ceil((point[1] - y - height + MARGIN) / CHUNK) * CHUNK));
  return { originX: x, originY: y, width, height };
}
function mmToDrawingUnits(mm) {
  return mm * 96 / 25.4;
}
export {
  INKML_NS,
  INKML_TYPE,
  emptyDrawing,
  fromInkml,
  growCanvas,
  inkElement,
  isInkml,
  mmToDrawingUnits,
  newId,
  toInkml
};
