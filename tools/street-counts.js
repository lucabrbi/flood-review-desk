// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Reads the number of flooded properties per street from each council's own table, then finds each street on the map.
// It keeps the table's own printed total as well as the sum of its rows, because the two do not always agree.
// Usage (Mac): osascript -l JavaScript tools/street-counts.js <rbkc|westminster> .sources <streets.json> data      ->  data/streets-<area>.json
// Streets with fewer than five reported properties are counted but never named, so the map cannot point at someone's home.
ObjC.import('PDFKit');
const SMALLEST = 5, PLACES = { 'Camelford Walk': [-0.21158, 51.51449], 'Lancaster West Estate': [-0.21617, 51.51345] }; // Not roads, so these two positions come from OpenStreetMap by hand.
// Which pages hold the table, and where its name and count columns sit, as fractions of the page width.
const TABLES = {
  rbkc: { source: 'ADD25', table: 'Table 2-3', what: 'flooded', pages: [14, 24], name: [.066, .136], count: [.274, .336] },
  westminster: { source: 'W19', table: 'Table 2', what: 'flooded internally', pages: [15, 19], name: [.062, .272], count: [.275, .32] },
};
function run([area, folder, streets, data]) {
  const T = TABLES[area], pdf = `${folder}/${T.source}.pdf`, relief = `${data}/relief-${area}.json`, out = `${data}/streets-${area}.json`; let stated = null;
  const json = p => JSON.parse(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(p, $.NSUTF8StringEncoding, null)));
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(pdf)), rows = [];
  for (let p = T.pages[0]; p <= T.pages[1]; p++) { const page = doc.pageAtIndex(p - 1), b = page.boundsForBox(0), W = b.size.width, H = b.size.height;
    const text = (x0, y0, x1, y1) => { const s = page.selectionForRect($.NSMakeRect(x0 * W, H - y1 * H, (x1 - x0) * W, (y1 - y0) * H)); return s.isNil() ? '' : (ObjC.unwrap(s.string) || '').replace(/\s+/g, ' ').trim(); };
    const column = page.selectionForRect($.NSMakeRect(T.count[0] * W, 0, (T.count[1] - T.count[0]) * W, H)); if (column.isNil()) continue;
    for (const line of ObjC.unwrap(column.selectionsByLine)) { const t = (ObjC.unwrap(line.string) || '').trim(), q = line.boundsForPage(page), y = 1 - (q.origin.y + q.size.height) / H;
      if (!/^≥?\d+$/.test(t) || stated !== null) continue; const name = text(T.name[0], y - .002, T.name[1], y + .03);
      if (/^Total/.test(name)) stated = Number(t); else rows.push({ name, count: Number(t.replace('≥', '')), least: t[0] === '≥', page: p }); } }
  const d = json(relief), key = s => s.replace(/[’'.]/g, '').toLowerCase(), X = lon => (lon - d.box.lon0) / (d.box.lon1 - d.box.lon0) * d.W, Y = lat => (d.box.lat1 - lat) / (d.box.lat1 - d.box.lat0) * d.H;
  const inside = (x, y) => { let c = false; for (let i = 0, j = d.edge.length - 1; i < d.edge.length; j = i++) { const [a, b] = d.edge[i], [p, q] = d.edge[j]; if ((b > y) !== (q > y) && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; };
  const ways = {}; for (const w of json(streets).elements) if (w.type === 'way' && w.tags && w.tags.name && w.geometry) (ways[key(w.tags.name)] = ways[key(w.tags.name)] || []).push(...w.geometry.map(g => [X(g.lon), Y(g.lat)]).filter(g => inside(...g)));
  const shown = rows.filter(r => r.count >= SMALLEST).map(r => { const name = r.name.replace('Alma Terrace, ', 'Alma Terrace and ').replace(/^St (.*)s (Road|Villas|Gardens)$/, (m, a, b) => `St ${a.replace(/[’']$/, '')}'s ${b}`);
    const pts = PLACES[r.name] ? [[X(PLACES[r.name][0]), Y(PLACES[r.name][1])]] : ways[key(r.name.replace('Alma Terrace, ', ''))]; if (!pts || !pts.length) throw new Error('Not on the map: ' + r.name);
    const m = [0, 1].map(i => pts.reduce((s, p) => s + p[i], 0) / pts.length), near = pts.reduce((a, b) => Math.hypot(b[0] - m[0], b[1] - m[1]) < Math.hypot(a[0] - m[0], a[1] - m[1]) ? b : a);
    return { name, count: r.count, page: r.page, x: Math.round(near[0]), y: Math.round(near[1]) }; }).sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1));
  const all = { source: T.source, table: T.table, what: T.what, smallest: SMALLEST, rows: rows.length, total: rows.reduce((s, r) => s + r.count, 0), stated, minimums: rows.filter(r => r.least).length, smaller: rows.length - shown.length, streets: shown };
  $(JSON.stringify(all).replace(/\{"name"/g, '\n{"name"').replace(']}', '\n]}') + '\n').writeToFileAtomicallyEncodingError(out, true, $.NSUTF8StringEncoding, null);
    return `${all.rows} rows, ${all.total} properties, table total ${stated ?? 'not given'}, ${shown.length} streets named`;
}
