// Extracts Hán Việt readings from the kaikki.org Vietnamese Wiktionary dump (CC BY-SA).
// Usage: node scripts/extract-hanviet-wiktionary.mjs <path-to-kaikki-Vietnamese.jsonl>
// Output: data-raw/hanviet-wikt.json  { chars: {char: [readings]}, words: {hanWord: "reading"} }
import fs from 'node:fs';
import readline from 'node:readline';

const src = process.argv[2];
const isHan = ch => /\p{Script=Han}/u.test(ch);
const chars = {}; const voted = {}; const words = {}; const votes = new Map();
const vote = (c, r) => { if (!votes.has(c)) votes.set(c, new Map()); const m = votes.get(c); m.set(r, (m.get(r) || 0) + 1); };
const addWord = (han, roman) => {
  han = han.trim(); roman = roman.trim().toLowerCase();
  const hc = [...han]; const syl = roman.split(/\s+/);
  if (hc.length < 2 || !hc.every(isHan) || syl.length !== hc.length) return;
  if (!syl.every(s => /^[\p{Ll}]+$/u.test(s))) return;
  words[han] ||= roman;
  hc.forEach((c, i) => vote(c, syl[i]));
};

const rl = readline.createInterface({ input: fs.createReadStream(src), crlfDelay: Infinity });
for await (const line of rl) {
  const e = JSON.parse(line);
  if (e.pos === 'character' && [...e.word].length === 1) {
    const hv = (e.related || []).filter(r => r.tags?.includes('han-viet-reading')).map(r => r.word.toLowerCase());
    if (hv.length) chars[e.word] = [...new Set(hv)];
  }
  for (const s of e.senses || []) for (const d of s.derived || []) if (d.roman && d.word) addWord(d.word, d.roman);
  for (const d of e.derived || []) if (d.roman && d.word) addWord(d.word, d.roman);
  for (const t of e.etymology_templates || []) if (t.name === 'vi-etym-sino' && t.args?.['1'] && /^[\p{Ll}\s]+$/u.test(e.word)) addWord(t.args['1'], e.word);
}
// characters that only appear inside words: take the dominant reading. Kept separate (`voted`):
// derived-term romanisations mix in Nôm (native) readings such as 灯 "đèn", so they rank below
// tagged Hán Việt readings, the hand-checked supplement and Unihan.
for (const [c, m] of votes) {
  if (chars[c]) continue;
  const sorted = [...m.entries()].sort((a, b) => b[1] - a[1]);
  voted[c] = sorted.filter(([, v]) => v >= sorted[0][1] * 0.3).map(([r]) => r).slice(0, 3);
}
fs.writeFileSync('data-raw/hanviet-wikt.json', JSON.stringify({ chars, voted, words }));
console.log('chars', Object.keys(chars).length, 'voted', Object.keys(voted).length, 'words', Object.keys(words).length);
for (const c of '爱愛爸帮幫北菜蛋電电饿餓兒饭飯告很鸡雞假净就米面您跑的了是我你他们們学學生国國家中文汉漢语語') console.log(c, chars[c]?.join(',') || '-');
