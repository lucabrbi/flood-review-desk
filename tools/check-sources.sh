#!/bin/bash
# © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
# Downloads each council document again, then checks that it has not changed and that every quote is still on its page.
# Run on a Mac, online: bash tools/check-sources.sh      Downloads go to .sources/ and are not part of the package.
cd "$(dirname "$0")/.." && mkdir -p .sources
node -e '
const fs=require("fs"),seen={};
for(const f of Object.values(JSON.parse(fs.readFileSync("data/boroughs.json")))) Object.assign(seen,JSON.parse(fs.readFileSync(`data/${f}.json`)).sources);
for(const [k,s] of Object.entries(seen)) if(s.sha256) console.log([k,s.sha256,s.url].join("\t"))' > .sources/list.tsv
while IFS=$'\t' read -r id sum url; do
  ( curl -fsSL --max-time 90 -o ".sources/$id.pdf" "$url" || { echo "FAIL    $id could not be downloaded"; exit; }
    [ "$(shasum -a 256 ".sources/$id.pdf" | cut -d' ' -f1)" = "$sum" ] && echo "same    $id" || echo "CHANGED $id: check every page reference again" ) &
done < .sources/list.tsv; wait
for f in $(node -p 'Object.values(JSON.parse(require("fs").readFileSync("data/boroughs.json"))).join(" ")'); do
  echo "$f: $(osascript -l JavaScript tools/locate-quotes.js "$PWD/data/$f.json" "$PWD/.sources" 2>&1 | grep -v 'CoreGraphics PDF')"
  node -e '
for(const c of JSON.parse(require("fs").readFileSync(process.argv[1])).records.flatMap(r=>r.claims)) if(!c.pdfPage) console.log("by hand "+c.id+" is a web page: open it and look for the quote")' "data/$f.json"
done
