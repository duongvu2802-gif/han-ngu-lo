// Splits the official HSK 3.0 grammar syllabus into per-chunk input files for content authoring.
import fs from 'node:fs';
import { parseCSV } from './lib/csv.mjs';

const rows = parseCSV(fs.readFileSync('data-raw/hsk_hsk30-grammar.csv', 'utf8'));
const byLevel = {};
for (const r of rows) {
  const lv = r.Level === '7-9' ? 7 : Number(r.Level);
  (byLevel[lv] ||= []).push({ no: Number(r.No), level: lv, group: r.Group, category: r.Category, details: r.Details, content: r.Content });
}
for (const [lv, list] of Object.entries(byLevel)) console.log('level', lv, list.length);

const chunks = {
  'L1': byLevel[1], 'L2': byLevel[2], 'L3': byLevel[3], 'L4': byLevel[4], 'L5': byLevel[5], 'L6': byLevel[6],
  'L7a': byLevel[7].slice(0, 74), 'L7b': byLevel[7].slice(74),
};
for (const [k, v] of Object.entries(chunks)) fs.writeFileSync(`content/_input/grammar-${k}.json`, JSON.stringify(v, null, 1));
