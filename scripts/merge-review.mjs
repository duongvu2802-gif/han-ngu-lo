// Merges the hand-review outputs in content/_review/ into the content files used by build-data.mjs.
//   vi-reviewed-{1..5}.json   → content/vi-reviewed.json      (id → learner meanings, HSK 1–4)
//   hv-words.json + fixes     → content/hanviet-words.json    (id → word Hán Việt, frozen for reviewed words)
//   hv-chars-fixes-{1..3}.json, hv-supplement-fixes.json → content/hanviet-overrides.json (char → readings)
// Usage: node scripts/merge-review.mjs
import fs from 'node:fs';
import path from 'node:path';
import { modernTone } from './lib/vi.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const C = p => path.join(ROOT, 'content', p);
const R = p => path.join(ROOT, 'content', '_review', p);
const load = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const save = (p, o) => fs.writeFileSync(p, JSON.stringify(o, null, 0).replace(/^\{/, '{\n').replace(/\],"/g, '],\n"').replace(/","(?=[^,]*":)/g, '",\n"').replace(/\}$/, '\n}'));

let problems = 0;
// ---- meanings
const viReviewed = {};
for (let i = 1; i <= 5; i++) {
  const input = load(R(`vi-batch-${i}.json`), []); const out = load(R(`vi-reviewed-${i}.json`), null);
  if (!out) { console.log(`vi-reviewed-${i}.json missing`); problems++; continue; }
  const ids = new Set(input.map(x => x.id));
  const missing = [...ids].filter(id => !out[id]); const extra = Object.keys(out).filter(id => !ids.has(id));
  if (missing.length || extra.length) { console.log(`batch ${i}: missing ${missing.length}, extra ${extra.length}`); problems++; }
  for (const [id, v] of Object.entries(out)) if (ids.has(id) && Array.isArray(v) && v.length) viReviewed[id] = v.map(s => s.trim()).filter(Boolean);
}
// brand name learners know by its English name
// loanwords Vietnamese writes as-is
for (const id of Object.keys(viReviewed)) viReviewed[id] = viReviewed[id].map(m => m.replace(/in-tơ-nét/gi, 'Internet'));
for (const id of Object.keys(viReviewed)) if (/^Vi Tín/.test(viReviewed[id][0])) viReviewed[id][0] = 'WeChat (Vi Tín) — ứng dụng nhắn tin, mạng xã hội';
save(C('vi-reviewed.json'), viReviewed);
console.log('vi-reviewed', Object.keys(viReviewed).length);

// ---- word Hán Việt: freeze every reviewed polyphone word (fixed or confirmed)
const hvWords = {};
const wordFix = load(R('hv-words-fixes.json'), {});
for (const w of load(R('hv-words.json'), [])) hvWords[w.id] = modernTone(wordFix[w.id] || w.hv);
save(C('hanviet-words.json'), hvWords);
console.log('hanviet-words', Object.keys(hvWords).length, 'fixed', Object.keys(wordFix).length);

// ---- character readings
const overrides = load(C('hanviet-overrides.json'), {});
const charFix = { ...load(R('hv-supplement-fixes.json'), {}) };
for (let i = 1; i <= 3; i++) {
  const f = load(R(`hv-chars-fixes-${i}.json`), null);
  if (!f) { console.log(`hv-chars-fixes-${i}.json missing`); problems++; continue; }
  Object.assign(charFix, f);
}
// final manual decisions on items the reviewers flagged as uncertain
Object.assign(charFix, { 苹: ['bình', 'tần'], 潮: ['triều', 'trào'], 担: ['đảm', 'đam'] });
for (const [c, r] of Object.entries(charFix)) {
  const list = [...new Set((Array.isArray(r) ? r : [r]).map(s => modernTone(String(s).trim().toLowerCase())).filter(s => /^[\p{L}]+$/u.test(s)))];
  if (list.length) overrides[c] = list;
}
save(C('hanviet-overrides.json'), overrides);
console.log('hanviet-overrides', Object.keys(overrides).length, '(char fixes', Object.keys(charFix).length + ')');
if (problems) { console.log('problems:', problems); process.exitCode = 1; }
