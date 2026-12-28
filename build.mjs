// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Packs everything into one file that opens offline with a double-click.
import { readFileSync, writeFileSync } from 'node:fs';
import './src/core.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), json = f => JSON.stringify(JSON.parse(read(f))).replace(/</g, '\\u003c');
const data = JSON.parse(read('data/records.json')), pages = JSON.parse(read('data/page-layouts.json')), errors = globalThis.FRD.validate(data);
for (const c of data.records.flatMap(r => r.claims)) if (c.pdfPage && !pages[`${c.source}-${c.pdfPage}`]) errors.push(`${c.id}: no page layout. Run tools/page-layouts.js`);
if (![read('src/index.html'), read('src/app.js'), data.credit].every(t => t?.includes('Luca Barbieri'))) errors.push('the creator credit is missing');
if (errors.length) { console.error('Not built. Fix these evidence records:\n- ' + errors.join('\n- ')); process.exit(1); }
const parts = { '/*STYLES*/': read('src/styles.css'), '/*DATA*/': json('data/records.json'), '/*PAGES*/': json('data/page-layouts.json'), '/*RELIEF*/': json('data/relief.json'), '/*CORE*/': read('src/core.js'), '/*MODEL*/': read('src/relief.js'), '/*APP*/': read('src/app.js') };
let html = read('src/index.html'); for (const [k, v] of Object.entries(parts)) html = html.replace(k, () => v);
writeFileSync(new URL('flood-review-desk.html', import.meta.url), html);
console.log(`Built flood-review-desk.html (${Math.round(html.length / 1024)} KB, ${data.records.length} records)`);
