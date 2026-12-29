// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Turns open ground-height tiles and OpenStreetMap exports into the data behind the relief model.
// Usage: node tools/make-relief.mjs <rbkc|westminster> <tile folder> <streets.json> <water.json>   ->  data/relief-<area>.json
// Tiles: Terrarium PNGs at zoom 14 named x-y.png, from https://registry.opendata.aws/terrain-tiles/
// For this area they hold the Environment Agency's 2 m LIDAR ground survey. The model shows ground height, never flood extent.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const [, , area, tileDir, streetsFile, waterFile] = process.argv, Z = 14, N = 2 ** Z;
// The box to draw, the map grid lines, and the grid squares shown in negative.
const AREAS = {
  rbkc: { box: { lon0: -0.238, lon1: -0.142, lat0: 51.470, lat1: 51.5335 }, lon: [-.23, -.21, -.19, -.17, -.15], lat: [51.48, 51.49, 51.5, 51.51, 51.52, 51.53], squares: [[-.21, 51.51], [-.19, 51.49]] },
  westminster: { box: { lon0: -0.222, lon1: -0.105, lat0: 51.479, lat1: 51.545 }, lon: [-.21, -.19, -.17, -.15, -.13, -.11], lat: [51.48, 51.49, 51.5, 51.51, 51.52, 51.53, 51.54], squares: [[-.19, 51.52], [-.15, 51.49]] },
};
if (!AREAS[area]) throw new Error('Choose an area: ' + Object.keys(AREAS).join(' or '));
const { box, lon, lat, squares } = AREAS[area], W = 1000;
const cos = Math.cos(51.5 * Math.PI / 180), k = W / ((box.lon1 - box.lon0) * cos), H = Math.round((box.lat1 - box.lat0) * k);

function png(file) { // 8-bit RGB, no interlacing
  const b = readFileSync(file); let p = 8, w, h; const parts = [];
  while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 2 || d[12]) throw new Error('Unexpected PNG type: ' + file); }
    if (t === 'IDAT') parts.push(d); p += 12 + n; }
  const raw = inflateSync(Buffer.concat(parts)), s = w * 3, out = Buffer.alloc(s * h);
  for (let y = 0; y < h; y++) { const f = raw[y * (s + 1)];
    for (let x = 0; x < s; x++) { const v = raw[y * (s + 1) + 1 + x], a = x > 2 ? out[y * s + x - 3] : 0, u = y ? out[(y - 1) * s + x] : 0, c = y && x > 2 ? out[(y - 1) * s + x - 3] : 0;
      const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c);
      out[y * s + x] = v + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; } }
  return { w, h, at: (x, y) => { const i = (y * w + x) * 3; return out[i] * 256 + out[i + 1] + out[i + 2] / 256 - 32768; } };
}
const tiles = new Map(readdirSync(tileDir).filter(f => /^\d+-\d+\.png$/.test(f)).map(f => [f.slice(0, -4), png(`${tileDir}/${f}`)]));
const height = (lon, lat) => { const x = (lon + 180) / 360 * N, y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N, t = tiles.get(`${Math.floor(x)}-${Math.floor(y)}`);
  if (!t) throw new Error(`No tile for ${lon}, ${lat}`); return t.at(Math.floor(x % 1 * 256), Math.floor(y % 1 * 256)); };

// Average the survey into cells, so single walls and embankment edges do not turn into spikes.
const cols = 170, rows = Math.round(cols * H / W), S = 5, grid = [];
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { let sum = 0;
  for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { const u = Math.min(1, Math.max(0, (c + (i + .5) / S - .5) / (cols - 1))), v = Math.min(1, Math.max(0, (r + (j + .5) / S - .5) / (rows - 1)));
    sum += height(box.lon0 + u * (box.lon1 - box.lon0), box.lat1 - v * (box.lat1 - box.lat0)); } grid.push(sum / S / S); }
const min = Math.floor(Math.min(...grid)), step = .25, bytes = Buffer.from(grid.map(h => Math.min(255, Math.round((h - min) / step))));

const P = g => [(g.lon - box.lon0) * cos * k, (box.lat1 - g.lat) * k], hit = ([x, y]) => x > -20 && x < W + 20 && y > -20 && y < H + 20;
function simplify(p, t) { if (p.length < 3) return p; const a = p[0], b = p.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); let m = 0, i = 0;
  p.forEach((q, j) => { const d = l ? Math.abs(dy * (q[0] - a[0]) - dx * (q[1] - a[1])) / l : Math.hypot(q[0] - a[0], q[1] - a[1]); if (d > m) { m = d; i = j; } });
  return m <= t ? [a, b] : [...simplify(p.slice(0, i + 1), t).slice(0, -1), ...simplify(p.slice(i), t)]; }
const path = pts => { let [x, y] = pts[0].map(Math.round), s = `M${x} ${y}l`; const out = [];
  for (const q of pts.slice(1)) { const [a, b] = q.map(Math.round); if (a === x && b === y) continue; out.push(`${a - x} ${b - y}`); [x, y] = [a, b]; } return out.length ? s + out.join(' ') : ''; };
function rings(rel, role = 'outer') { const segs = rel.members.filter(m => m.role === role && m.geometry).map(m => m.geometry.map(P)), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .01, out = [];
  while (segs.length) { const ring = segs.shift(); for (;;) { const i = segs.findIndex(s => near(s[0], ring.at(-1)) || near(s.at(-1), ring.at(-1))); if (i < 0 || near(ring[0], ring.at(-1)) && ring.length > 3) break;
    const s = segs.splice(i, 1)[0]; ring.push(...(near(s[0], ring.at(-1)) ? s : s.reverse()).slice(1)); } out.push(ring); } return out; }

let major = '', minor = '';
const streets = JSON.parse(readFileSync(streetsFile, 'utf8')).elements;
for (const w of streets.filter(e => e.type === 'way' && e.geometry)) { const pts = w.geometry.map(P); if (!pts.some(hit)) continue;
  const d = path(simplify(pts, .9)); if (/^(motorway|trunk|primary|secondary)$/.test(w.tags.highway)) major += d; else minor += d; }
const found = rings(streets.find(e => e.type === 'relation')); if (found.length !== 1 || found[0].length < 100) throw new Error('Borough boundary did not join up');
const edge = simplify(found[0], .6).map(q => q.map(Math.round));
let water = '';
for (const e of JSON.parse(readFileSync(waterFile, 'utf8')).elements) for (const ring of e.type === 'relation' ? [...rings(e), ...rings(e, 'inner')] : [e.geometry.map(P)]) if (ring.some(hit)) { const d = path(simplify(ring, .8)); if (d) water += d + 'z'; }
writeFileSync(fileURLToPath(new URL(`../data/relief-${area}.json`, import.meta.url)), JSON.stringify({ box, lon, lat, squares, W, H, cols, rows, min, step, heights: bytes.toString('base64'), edge, major, minor, water }));
console.log({ W, H, cols, rows, lowest: Math.min(...grid).toFixed(1), highest: Math.max(...grid).toFixed(1), edge: edge.length, major: major.length, minor: minor.length, water: water.length });
