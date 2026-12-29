// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Downloads the 15-minute rain gauge readings for the two July 2021 floods from the Environment Agency.
// It then checks them against the totals printed in the council's own investigation, and stops if they differ.
// Usage (online): node tools/rainfall.mjs
import { writeFileSync } from 'node:fs';
const API = 'https://environment.data.gov.uk/hydrology/id/measures/', TAIL = '-rainfall-t-900-mm-qualified/readings.json';
const stations = { holland: { name: 'Holland Park', id: '72bf626d-8710-47ca-8a5c-464388561754' }, putney: { name: 'Putney Heath', id: '0d315e9c-5acc-4cc6-a417-8d748084a8e4' } }, series = [];
for (const [station, s] of Object.entries(stations)) for (const day of ['2021-07-12', '2021-07-25']) {
  const r = await fetch(`${API}${s.id}${TAIL}?mineq-date=${day}&maxeq-date=${day}&_limit=200`); if (!r.ok) throw new Error(`${s.name} ${day}: ${r.status}`);
  const items = (await r.json()).items.sort((a, b) => a.dateTime.localeCompare(b.dateTime)), quality = [...new Set(items.map(x => x.quality))];
  if (items.length !== 96 || quality.length !== 1) throw new Error(`${s.name} ${day}: expected 96 readings with one quality mark`);
  series.push({ station, day, quality: quality[0], mm: items.map(x => Math.round(x.value * 100) / 100) });
}
// Table 7-1 of the Kensington and Chelsea investigation, PDF page 50.
const sum = (station, from, to) => series.find(x => x.station === station && x.day === '2021-07-12').mm.slice(from * 4, to * 4).reduce((a, b) => a + b, 0);
for (const [st, a, b, mm] of [['holland', 15, 16.5, 16.0], ['holland', 15, 18, 31.8], ['holland', 15, 21.5, 51.2], ['putney', 15, 16.5, 37.4], ['putney', 15, 18, 42.8]])
  if (Math.abs(sum(st, a, b) - mm) > .06) throw new Error(`${st} ${a} to ${b}: ${sum(st, a, b).toFixed(2)} mm, but the investigation prints ${mm}`);
writeFileSync(new URL('../data/rainfall.json', import.meta.url), JSON.stringify({ publisher: 'Environment Agency', licence: 'Open Government Licence v3.0', url: 'https://environment.data.gov.uk/hydrology/', stations, series }) + '\n');
console.log(`${series.length} days of readings saved. Totals match Table 7-1 of the investigation.`);
