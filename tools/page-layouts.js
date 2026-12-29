// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Records where the text sits on each cited page, so the app can draw the page's real layout without copying its words.
// Usage (Mac): osascript -l JavaScript tools/page-layouts.js data/rbkc.json,data/westminster.json .sources data/page-layouts.json
// Each run of text becomes [left, top, width, height] in thousandths of the page.
ObjC.import('PDFKit');
function run([records, folder, out]) {
  const load = f => JSON.parse(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(f, $.NSUTF8StringEncoding, null))), result = {};
  for (const c of records.split(',').flatMap(f => load(f).records).flatMap(r => r.claims)) {
    const key = `${c.source}-${c.pdfPage}`; if (!c.pdfPage || result[key]) continue;
    const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(`${folder}/${c.source}.pdf`));
    const page = doc.pageAtIndex(c.pdfPage - 1), box = page.boundsForBox(0), W = box.size.width, H = box.size.height;
    const s = ObjC.unwrap(page.string), runs = []; let r = null;
    for (let i = 0; i < s.length; i++) {
      if (/\s/.test(s[i])) continue;
      const b = page.characterBoundsAtIndex(i), x = b.origin.x - box.origin.x, y = b.origin.y - box.origin.y, w = b.size.width, h = b.size.height;
      if (!(w > 0 && h > 0)) continue;
      if (r && Math.abs(y - r.y) < r.h * .6 && x >= r.x1 - 2 && x - r.x1 < r.h * .9) { r.x1 = Math.max(r.x1, x + w); r.y1 = Math.max(r.y1, y + h); r.y = Math.min(r.y, y); r.h = r.y1 - r.y; }
      else { r = { x, y, x1: x + w, y1: y + h, h }; runs.push(r); }
    }
    result[key] = runs.map(q => [q.x / W, 1 - q.y1 / H, (q.x1 - q.x) / W, (q.y1 - q.y) / H].map(v => Math.round(v * 1000))).filter(q => q[0] >= 0 && q[1] >= 0 && q[0] < 1000 && q[1] < 1000);
  }
  $(JSON.stringify(result)).writeToFileAtomicallyEncodingError(out, true, $.NSUTF8StringEncoding, null);
  return Object.entries(result).map(([k, v]) => `${k}: ${v.length} runs of text`).join('\n');
}
