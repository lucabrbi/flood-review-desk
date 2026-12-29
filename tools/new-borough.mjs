// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Starts the evidence file for another borough. Every gap says TODO, and the build refuses the file until each one is filled.
// Usage: node tools/new-borough.mjs <short id> "<name>" <flood date>     for example: node tools/new-borough.mjs CMD "Camden" 2021-07-12
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const [, , id, title, eventDate] = process.argv, at = f => new URL(`../data/${f}`, import.meta.url), stop = t => { console.error(t); process.exit(1); };
if (!/^[A-Z]{2,6}$/.test(id || '') || !title?.trim() || !/^\d{4}-\d\d-\d\d$/.test(eventDate || '') || Number.isNaN(Date.parse(eventDate))) stop('Usage: node tools/new-borough.mjs <short id, 2 to 6 capital letters> "<name>" <flood date as YYYY-MM-DD>');
const list = JSON.parse(readFileSync(at('boroughs.json'), 'utf8')), file = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!file) stop('The name needs at least one letter from A to Z.');
if (list[id] || Object.values(list).includes(file) || existsSync(at(`${file}.json`))) stop(`${id} or data/${file}.json is already there. Nothing was changed.`);
const day = d => new Date(`${d}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), today = new Date().toISOString().slice(0, 10);
const data = {
  credit: 'Flood Review Desk, created by Luca Barbieri, https://github.com/lucabrbi. Evidence records licensed CC BY 4.0. TODO: add your own name for the records you write',
  case: { id, title: title.trim(), event: `${day(eventDate)} flood`, eventDate, cutoff: today, cutoffLabel: day(today), heading: 'TODO: a short heading, such as "One flood, four published counts"',
    intro: 'TODO: two sentences on what the documents say', notReviewed: 'TODO: which papers you could not find or open', excluded: '' },
  sources: { S19: { publisher: 'TODO: who published it', title: 'TODO: the exact title', short: 'TODO: a short name', date: 'TODO: the date as printed', sort: 'TODO: the date as YYYY-MM', period: 'TODO: the time it covers', url: 'TODO: the full web address', pages: null } },
  alsoReviewed: [],
  records: [{ id: `${id}-01`, theme: 'TODO: one of the topics in docs/add-a-borough.md', title: 'TODO: a few plain words', origin: 'Investigation recommendation', leads: [], ownerAsWritten: 'TODO: who was asked to act, in the words of the source, or "Not stated"', ownerNote: '', recommendation: `${id}-01-rec`,
    claims: [{ id: `${id}-01-rec`, kind: 'recommendation', source: 'S19', pdfPage: null, printedPage: null, section: 'TODO: the heading above the passage', quote: 'TODO: the exact words, fewer than 15', says: 'TODO: the same thing in plain English', caution: '' }],
    briefClaims: [], gapTopic: 'TODO: finish the sentence "No later update found on ..."', question: 'TODO: one question a committee could get an answer to', closure: null, status: 'Not stated' }],
};
writeFileSync(at(`${file}.json`), JSON.stringify(data, null, 1) + '\n'); writeFileSync(at('boroughs.json'), JSON.stringify({ ...list, [id]: file }, null, 2) + '\n');
console.log(`Made data/${file}.json and added ${id} to data/boroughs.json.\nFill in each TODO, then run: node build.mjs\nThe build lists what is still missing. docs/add-a-borough.md explains each part.`);
