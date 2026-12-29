// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Finds every quote on its cited page and records exactly where it sits. Fails if a quote is not there word for word.
// Usage (Mac): osascript -l JavaScript tools/locate-quotes.js data/rbkc.json .sources
// A claim can carry "find": the passage or passages to outline when the quote alone is too short, such as one cell of a table.
ObjC.import('PDFKit');
function run([file, folder]) {
  const text = ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(file, $.NSUTF8StringEncoding, null)), data = JSON.parse(text), docs = {}, bad = []; let n = 0;
  const flat = s => { let out = '', at = []; for (let i = 0; i < s.length; i++) { const w = /\s/.test(s[i]); if (w && /[ -]$/.test(out)) continue; out += w ? ' ' : s[i].toLowerCase().replace(/[‘’]/, "'"); at.push(i); } return { out, at }; };
  for (const c of data.records.flatMap(r => [...r.claims, ...(r.closure ? [r.closure] : [])])) {
    if (!c.pdfPage) { c.box = null; c.pageSize = null; continue; }
    const doc = docs[c.source] = docs[c.source] || $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(`${folder}/${c.source}.pdf`)), page = doc.pageAtIndex(c.pdfPage - 1);
    const s = ObjC.unwrap(page.string) || '', f = flat(s), hit = q => f.out.indexOf(flat(q).out.trim());
    if (hit(c.quote) < 0) { bad.push(`${c.id || 'closure'}: "${c.quote}" is not on PDF page ${c.pdfPage} of ${c.source}`); continue; }
    n++; if (c.box && !c.find) continue;
    const page0 = page.boundsForBox(0), W = page0.size.width, H = page0.size.height; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of [].concat(c.find || c.quote)) {
      const want = flat(q).out.trim(), i = f.out.indexOf(want); if (i < 0) { bad.push(`${c.id}: "${q}" is not on the page, so it cannot be outlined`); continue; }
      if (c.find && f.out.indexOf(want, i + 1) >= 0) bad.push(`${c.id}: "${q}" is on the page more than once, so the outline could be in the wrong place`);
      const start = f.at[i], lines = page.selectionForRange($.NSMakeRange(start, f.at[i + want.length - 1] - start + 1)).selectionsByLine;
      for (let k = 0; k < lines.count; k++) { const r = lines.objectAtIndex(k).boundsForPage(page); if (!(r.size.width > 0)) continue;
        x0 = Math.min(x0, r.origin.x - page0.origin.x); y0 = Math.min(y0, r.origin.y - page0.origin.y); x1 = Math.max(x1, r.origin.x - page0.origin.x + r.size.width); y1 = Math.max(y1, r.origin.y - page0.origin.y + r.size.height); }
    }
    if (!(x1 > x0)) { bad.push(`${c.id}: nothing to outline`); continue; }
    const r3 = v => Math.round(v * 1000) / 1000; c.box = [x0 / W, 1 - y1 / H, (x1 - x0) / W, (y1 - y0) / H].map(r3); c.pageSize = [Math.round(W), Math.round(H)];
  }
  if (bad.length) throw new Error('\n- ' + bad.join('\n- '));
  $(JSON.stringify(data, null, 2).replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (m, a) => `[${a.replace(/\s*\n\s*/g, ' ')}]`) + '\n').writeToFileAtomicallyEncodingError(file, true, $.NSUTF8StringEncoding, null);
  return `${n} quotes found word for word on their pages`;
}
