#!/bin/bash
# © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
# Downloads each council document again, then checks that it has not changed and that every quote is still on its page.
# Run on a Mac, online: bash tools/check-sources.sh      Downloads go to .sources/ and are not part of the package.
cd "$(dirname "$0")/.." && mkdir -p .sources && export OUT=.sources
node -e '
const d=JSON.parse(require("fs").readFileSync("data/records.json"));
for(const [k,s] of Object.entries(d.sources)) if(s.sha256) console.log([k,s.sha256,s.url].join("\t"))' > .sources/list.tsv
while IFS=$'\t' read -r id sum url; do
  ( curl -fsSL --max-time 50 -o ".sources/$id.pdf" "$url" || { echo "FAIL $id could not be downloaded"; exit; }
    [ "$(shasum -a 256 ".sources/$id.pdf" | cut -d' ' -f1)" = "$sum" ] && echo "same    $id" || echo "CHANGED $id: check every page reference again" ) &
done < .sources/list.tsv; wait
osascript -l JavaScript - "$PWD" 2>/dev/null <<'J'
ObjC.import('PDFKit');
function run([root]) {
  const read = p => ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(p, 4, $()));
  const d = JSON.parse(read(root + '/data/records.json')), flat = s => s.replace(/\s+/g, ' ').toLowerCase(), docs = {}, out = []; let n = 0;
  for (const r of d.records) for (const c of r.claims) {
    if (!c.pdfPage) { out.push('by hand ' + c.id + ' is a web page: open it and look for the quote'); continue; }
    docs[c.source] = docs[c.source] || $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(root + '/.sources/' + c.source + '.pdf'));
    const text = flat(ObjC.unwrap(docs[c.source].pageAtIndex(c.pdfPage - 1).string) || '');
    if (text.includes(flat(c.quote))) n++; else out.push('MISSING ' + c.id + ' not found on PDF page ' + c.pdfPage);
  }
  return out.concat(n + ' quotes found word for word on their pages').join('\n');
}
J
