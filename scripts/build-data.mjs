// Builds all static JSON data for the web app into public/data from data-raw/ and content/.
// Run: node scripts/build-data.mjs   (from the project root)
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { pinyin } from 'pinyin-pro';
import { parseCSV } from './lib/csv.mjs';
import { modernTone } from './lib/vi.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const RAW = path.join(ROOT, 'data-raw');
const OUT = path.join(ROOT, 'public', 'data');
fs.mkdirSync(OUT, { recursive: true });
const read = f => fs.readFileSync(path.join(RAW, f), 'utf8');
const write = (f, data) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(data));
const LEVELS = [1, 2, 3, 4, 5, 6, 7];
const isHan = ch => /\p{Script=Han}/u.test(ch);

// ---------- Pinyin helpers ----------
const TONE = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
function numToMark(syl) {
  const m = syl.match(/^([a-zA-ZüÜv:]+)([1-5])$/);
  if (!m) return syl.replace(/u:|v/g, 'ü');
  let [, s, t] = m; s = s.replace(/u:|v/g, 'ü').replace(/U:|V/g, 'Ü'); const tone = +t;
  if (tone === 5) return s;
  const low = s.toLowerCase();
  let idx = low.indexOf('a'); if (idx < 0) idx = low.indexOf('e');
  if (idx < 0 && low.includes('ou')) idx = low.indexOf('o');
  if (idx < 0) { for (let k = low.length - 1; k >= 0; k--) if ('iouü'.includes(low[k])) { idx = k; break; } }
  if (idx < 0) return s;
  const v = low[idx]; const mark = TONE[v][tone - 1];
  return s.slice(0, idx) + (s[idx] === s[idx].toUpperCase() && v !== 'ü' ? mark.toUpperCase() : mark) + s.slice(idx + 1);
}
const pyNumToMarks = p => p.split(' ').map(numToMark).join(' ');
const pyChars = text => pinyin(text, { type: 'all' }).map(x => (x.isZh ? x.pinyin : ''));

// ---------- Unihan: Hán Việt + simplified/traditional variants ----------
const cp = u => String.fromCodePoint(parseInt(u.slice(2), 16));
const hanViet = new Map();
for (const line of read('Unihan_Readings.txt').split('\n')) {
  const p = line.split('\t');
  if (p[0].startsWith('U+') && p[1] === 'kVietnamese') hanViet.set(cp(p[0]), p[2].trim().split(/\s+/));
}
const toSimp = new Map(), toTrad = new Map();
for (const line of read('Unihan_Variants.txt').split('\n')) {
  const p = line.split('\t');
  if (!p[0].startsWith('U+')) continue;
  if (p[1] === 'kSimplifiedVariant') { const v = cp(p[2].split(/\s+/)[0].split('<')[0]); if (v !== cp(p[0])) toSimp.set(cp(p[0]), v); }
  if (p[1] === 'kTraditionalVariant') toTrad.set(cp(p[0]), p[2].split(/\s+/).map(x => cp(x.split('<')[0])));
}
const toSimplified = s => [...s].map(c => toSimp.get(c) || c).join('');
// Priority: Wiktionary (CC BY-SA) → hand-checked supplement → Unihan kVietnamese; each also via traditional form.
const loadJson = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const wikt = loadJson(path.join(RAW, 'hanviet-wikt.json'), { chars: {}, words: {} });
const supplement = loadJson(path.join(ROOT, 'content', 'hanviet-supplement.json'), {});
const overrides = loadJson(path.join(ROOT, 'content', 'hanviet-overrides.json'), {});
const hvSources = [c => overrides[c], c => wikt.chars[c] || wikt.voted?.[c], c => supplement[c], c => hanViet.get(c)];
const hvOf = ch => {
  for (const src of hvSources) { const r = src(ch) || (toTrad.get(ch) || []).map(src).find(Boolean); if (r?.length) return [...new Set(r.map(modernTone))]; }
  return [];
};
const viOverrides = loadJson(path.join(ROOT, 'content', 'vi-overrides.json'), {});
// Hand-reviewed learner meanings (HSK 1–4) and word-level Hán Việt fixes, keyed by HSK word id.
const viReviewed = loadJson(path.join(ROOT, 'content', 'vi-reviewed.json'), {});
const hvWordFix = loadJson(path.join(ROOT, 'content', 'hanviet-words.json'), {});
const wordHv = new Map(Object.entries(wikt.words).map(([han, r]) => [toSimplified(han), r]));

// ---------- CVDICT (Vietnamese meanings) ----------
const cvBySimp = new Map(), cvByKey = new Map(), dictLines = [];
for (const line of read('CVDICT.u8').split('\n')) {
  if (!line || line.startsWith('#')) continue;
  const m = line.match(/^(\S+) (\S+) \[([^\]]*)\] \/(.*)\/\s*$/);
  if (!m) continue;
  const [, trad, simp, py, defs] = m;
  // "LT:個|个[ge4],隻|只[zhi1]" (CC-CEDICT CL: lines) → "(lượng từ: 个, 只)"
  const mw = l => l.split(',').map(x => x.replace(/\[[^\]]*\]/g, '').split('|').pop().trim()).filter(Boolean).join(', ');
  const tidy = d => d.replace(/^\s*LT:\s*(.+)$/, (_, l) => `(lượng từ: ${mw(l)})`).replace(/\(LT:\s*([^)]*)\)/g, (_, l) => `(lượng từ: ${mw(l)})`);
  const e = { trad, simp, py: pyNumToMarks(py), pyNum: py, vi: defs.split('/').filter(Boolean).map(tidy) };
  cvByKey.set(`${trad}|${simp}[${py}]`, e);
  if (!cvBySimp.has(simp)) cvBySimp.set(simp, []);
  cvBySimp.get(simp).push(e);
  dictLines.push([simp, trad === simp ? '' : trad, e.py, e.vi.join(' / ')].join('\t'));
}
// (dict.tsv is written after HSK words are known, see below)

// ---------- Make Me a Hanzi (radical, decomposition) ----------
const mmah = new Map();
for (const line of read('mmah_dictionary.txt').split('\n')) {
  if (!line.trim()) continue;
  const o = JSON.parse(line); mmah.set(o.character, o);
}
const RADICAL_BASE = { '亻': '人', '氵': '水', '扌': '手', '忄': '心', '讠': '言', '钅': '金', '饣': '食', '纟': '糸', '艹': '艸', '辶': '辵', '阝': '阜', '礻': '示', '衤': '衣', '犭': '犬', '灬': '火', '冫': '冫', '罒': '网', '刂': '刀', '⺮': '竹', '𠂉': '人', '⺈': '刀', '⺌': '小', '⺊': '卜', '⺍': '小', '爫': '爪', '牜': '牛', '⺶': '羊', '⺧': '牛', '月': '月', '王': '玉', '耂': '老', '⻊': '足', '⻌': '辵', '⻏': '邑', '⻖': '阜', '⺗': '心', '⺡': '水', '⺘': '手', '⺅': '人', '⺨': '犬', '⺼': '肉', '⺳': '网', '⺲': '网', '⻗': '雨', '⻂': '衣', '⺤': '爪', '⺺': '聿', '⻀': '虫', '⻓': '長', '⻔': '門', '⻘': '青', '⻙': '韋', '⻚': '頁', '⻛': '風', '⻜': '飛', '⻢': '馬', '⻥': '魚', '⻦': '鳥', '⻨': '麥', '⻬': '齊', '⻮': '齒', '⻰': '龍', '⻳': '龜', '⺆': '冂', '⺄': '乙', '⺁': '厂', '⺇': '几', '⺋': '卩', '⺕': '彐', '⺝': '月', '⺩': '玉', '⺮': '竹', '⺾': '艸', '⻍': '辵', '⻎': '辵' };
const radicalHv = r => (hvOf(r)[0] || hvOf(RADICAL_BASE[r] || '')[0] || '');

// ---------- HSK words ----------
const hskRows = parseCSV(read('hsk_hsk30.csv'));
const words = [];
for (const r of hskRows) {
  const lv = Math.min(7, Number(r.Level) || 7);
  const forms = r.Simplified.split('|');
  const simp = forms[0];
  const trad = r.Traditional.split('|')[0];
  const py = r.Pinyin.split('|')[0];
  let vi = [];
  for (const key of (r.CEDICT || '').split(/[;\s]+/).filter(Boolean)) { const e = cvByKey.get(key); if (e) vi.push(...e.vi); }
  if (!vi.length) {
    const cands = cvBySimp.get(simp) || [];
    const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s/g, '').toLowerCase();
    const exact = cands.filter(c => c.py.replace(/\s/g, '').toLowerCase() === py.replace(/\s/g, '').toLowerCase());
    const loose = cands.filter(c => norm(c.py) === norm(py));
    vi = (exact.length ? exact : loose.length ? loose : cands.slice(0, 1)).flatMap(c => c.vi);
  }
  const cleanVi = a => [...new Set(a)].filter(d => !/^(biến thể|variant of|old variant|xem |see )/i.test(d));
  vi = cleanVi(vi);
  if (!vi.length) {
    // erhua / optional-part fallbacks: 一点儿 → 一点, 有（一）些 → 有一些 / 有些
    const alts = [simp.replace(/儿$/, ''), simp.replace(/儿(?=.)/, ''), simp.replace(/[上到过]$/, ''), simp.replace(/[（(）)]/g, ''), simp.replace(/（[^）]*）|\([^)]*\)/g, ''), ...forms.slice(1)];
    for (const a of alts) { const c = cvBySimp.get(a); if (c) { vi = cleanVi(c.slice(0, 2).flatMap(x => x.vi)); if (vi.length) break; } }
  }
  vi = [...new Set(vi)].filter(d => !/^(biến thể|variant of|old variant|xem |see )/i.test(d)).slice(0, 6);
  if (viOverrides[simp]) vi = viOverrides[simp];
  if (viReviewed[r.ID]) vi = viReviewed[r.ID];
  const hv = hvWordFix[r.ID] || modernTone(wordHv.get(simp) || '') || [...simp].map(c => (isHan(c) ? hvOf(c)[0] || '' : '')).filter(Boolean).join(' ');
  words.push({ id: r.ID, s: simp, alt: forms.slice(1), t: trad !== simp ? trad : undefined, py, pos: r.POS, lv, hv, vi });
}
{
  const hskLv = new Map(); for (const w of words) for (const f of [w.s, ...w.alt]) if (!hskLv.has(f)) hskLv.set(f, w.lv);
  // Reviewed meanings replace the machine-translated CVDICT gloss for the same word + reading.
  const pyKey = x => x.normalize('NFC').replace(/[\s·']/g, '').toLowerCase();
  const reviewed = new Map(words.filter(w => viReviewed[w.id]).map(w => [w.s + '|' + pyKey(w.py), w.vi.join(' / ')]));
  const lines = dictLines.map(l => {
    const f = l.split('\t'); const rv = reviewed.get(f[0] + '|' + pyKey(f[2]));
    if (rv) f[3] = rv;
    return `${f.join('\t')}\t${hskLv.get(f[0]) || ''}`;
  });
  fs.writeFileSync(path.join(OUT, 'dict.tsv'), lines.join('\n'));
  console.log('dict entries', lines.length);
}
const noVi = words.filter(w => !w.vi.length);
console.log('words', words.length, 'without Vietnamese meaning', noVi.length, noVi.slice(0, 15).map(w => w.s).join(' '));

// ---------- HSK characters ----------
const charRows = parseCSV(read('hsk_hsk30-chars.csv'));
const charLevel = new Map(charRows.map(r => [r.Hanzi, Math.min(7, Number(r.Level) || 7)]));
const chars = charRows.map(r => {
  const c = r.Hanzi; const m = mmah.get(c) || {};
  const comps = (m.decomposition || '').split('').filter(x => isHan(x) && x !== c);
  return {
    c, lv: charLevel.get(c), wlv: Number(r.WritingLevel) || undefined, t: r.Traditional !== c ? r.Traditional : undefined,
    py: (m.pinyin || []).join(', ') || pyChars(c)[0], hv: hvOf(c).join(', '),
    rad: m.radical, radHv: m.radical ? radicalHv(m.radical) : '',
    dec: m.decomposition, comps: comps.map(x => ({ c: x, hv: hvOf(x)[0] || radicalHv(x) || '' })),
    ety: m.etymology?.type, ex: r.Examples.split(' ').filter(Boolean).slice(0, 6),
  };
});
const noHv = chars.filter(c => !c.hv);
console.log('chars', chars.length, 'without Han-Viet', noHv.length, noHv.slice(0, 20).map(c => c.c).join(''));
write('chars.json', chars);

// ---------- Tatoeba example sentences ----------
const cmnRaw = new Map();
for (const line of read('cmn_sentences.tsv').split('\n')) {
  const [id, , text] = line.split('\t'); if (!text) continue;
  const zh = toSimplified(text.trim());
  if (zh.length < 3 || zh.length > 30 || /[a-zA-Z0-9]/.test(zh)) continue;
  cmnRaw.set(id, zh);
}
const vieText = new Map(read('vie_sentences.tsv').split('\n').map(l => l.split('\t')).filter(p => p[2]).map(p => [p[0], p[2].trim()]));
const viLink = new Map();
for (const l of read('cmn-vie_links.tsv').split('\n')) { const [a, b] = l.split('\t'); if (cmnRaw.has(a) && vieText.has(b?.trim()) && !viLink.has(a)) viLink.set(a, vieText.get(b.trim())); }
const enLinkId = new Map();
for (const l of read('cmn-eng_links.tsv').split('\n')) { const [a, b] = l.split('\t'); if (cmnRaw.has(a) && b && !enLinkId.has(a)) enLinkId.set(a, b.trim()); }
const needEn = new Set(enLinkId.values());
const engText = new Map();
const ENG = process.env.ENG_SENTENCES || path.join(RAW, 'eng_sentences.tsv');
if (fs.existsSync(ENG)) {
  const rl = readline.createInterface({ input: fs.createReadStream(ENG), crlfDelay: Infinity });
  for await (const line of rl) { const t1 = line.indexOf('\t'); const id = line.slice(0, t1); if (needEn.has(id)) engText.set(id, line.slice(line.indexOf('\t', t1 + 1) + 1)); }
} else console.warn('eng_sentences.tsv not found; English translations skipped');

// Edited Vietnamese translations of the Tatoeba sentences the site uses (content/sentences-vi/*.json, id → vi).
const sentVi = {};
for (const f of fs.existsSync(path.join(ROOT, 'content', 'sentences-vi')) ? fs.readdirSync(path.join(ROOT, 'content', 'sentences-vi')) : []) if (f.endsWith('.json')) Object.assign(sentVi, JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'sentences-vi', f), 'utf8')));
// Sentences unsuitable for learners: listed ids + a keyword filter (profanity, sexual content, insults).
const excludeIds = new Set(loadJson(path.join(ROOT, 'content', 'sentences-exclude.json'), { ids: [] }).ids.map(String));
const BAD = /操你|肏|他妈(?!妈)|(?<!妈)妈的|你妈(?!妈)|屌|鸡巴|屄|傻逼|牛逼|婊|(?<!异)性交(?!往)|做爱|性爱|强奸|色情|裸体|阴茎|阴道|嫖|妓|去死|主权|台独|总统|滚蛋|王八蛋|混蛋|淫|春药|伟哥|自慰|勃起|射精/;
// Deduplicate sentences and keep those with a translation.
const sentences = []; const seenZh = new Set();
for (const [id, zh] of cmnRaw) {
  const key = zh.replace(/[，。！？、,.!?\s]/g, '');
  if (seenZh.has(key) || excludeIds.has(id) || BAD.test(zh)) continue;
  const vi = sentVi[id] || viLink.get(id); const en = engText.get(enLinkId.get(id));
  if (!vi && !en) continue;
  seenZh.add(key);
  // sentence level = max level of its Han characters (unknown chars → 8)
  const lv = Math.max(1, ...[...zh].filter(isHan).map(c => charLevel.get(c) || 8));
  sentences.push({ id: Number(id), zh, vi, en, lv });
}
console.log('sentences with translation', sentences.length, 'with Vietnamese', sentences.filter(s => s.vi).length);

// Word frequency proxy = number of Tatoeba sentences containing the word.
const freq = new Map(words.map(w => [w.id, 0]));
const bySimp = new Map(); for (const w of words) { if (!bySimp.has(w.s)) bySimp.set(w.s, []); bySimp.get(w.s).push(w); }
for (const s of sentences) for (let i = 0; i < s.zh.length; i++) for (let L = 1; L <= 4 && i + L <= s.zh.length; L++) { const ws = bySimp.get(s.zh.slice(i, i + L)); if (ws) ws.forEach(w => freq.set(w.id, freq.get(w.id) + 1)); }

// Pick up to 3 example sentences per word: level <= word level (+1 for L1), prefer Vietnamese, medium length.
const sentIndex = new Map();
for (const s of sentences) for (let i = 0; i < s.zh.length; i++) for (let L = 1; L <= 4; L++) { const k = s.zh.slice(i, i + L); if (bySimp.has(k)) { if (!sentIndex.has(k)) sentIndex.set(k, new Set()); sentIndex.get(k).add(s); } }
const usedSent = new Map(); // id -> sentence
for (const w of words) {
  const cands = [...(sentIndex.get(w.s) || [])].filter(s => s.lv <= Math.max(w.lv, 2));
  cands.sort((a, b) => (b.vi ? 1 : 0) - (a.vi ? 1 : 0) || Math.abs(a.zh.length - 10) - Math.abs(b.zh.length - 10));
  w.ex = cands.slice(0, 3).map(s => { usedSent.set(s.id, s); return s.id; });
}
console.log('words with examples', words.filter(w => w.ex.length).length, '/', words.length, 'example sentences', usedSent.size);

// Extra sentence pool per level (for listening/ordering exercises and tests).
const pool = {}; for (const lv of LEVELS) pool[lv] = [];
for (const s of sentences) { const lv = Math.min(7, s.lv); if (s.lv <= 7 && s.zh.length >= 4 && s.zh.length <= 22) pool[lv].push(s); }
for (const lv of LEVELS) { pool[lv].sort((a, b) => (b.vi ? 1 : 0) - (a.vi ? 1 : 0) || a.id - b.id); pool[lv] = pool[lv].slice(0, 1500); pool[lv].forEach(s => usedSent.set(s.id, s)); }

const sentOut = {}; for (const lv of LEVELS) sentOut[lv] = {};
for (const s of usedSent.values()) sentOut[Math.min(7, s.lv)][s.id] = { zh: s.zh, py: pyChars(s.zh), vi: s.vi, en: s.vi ? undefined : s.en };
for (const lv of LEVELS) { write(`sentences-L${lv}.json`, { sentences: sentOut[lv], pool: pool[lv].map(s => s.id) }); }

// ---------- Course: order words and split into lessons ----------
const grammarAll = loadContent('grammar');
const readingsAll = loadContent('readings');
const LESSON_SIZE = { 1: 12, 2: 15, 3: 15, 4: 15, 5: 15, 6: 15, 7: 20 };
const course = [];
for (const lv of LEVELS) {
  const lw = words.filter(w => w.lv === lv);
  // frequent words first, but keep words whose characters are all "known" earlier.
  lw.sort((a, b) => freq.get(b.id) - freq.get(a.id) || a.s.length - b.s.length);
  const size = LESSON_SIZE[lv];
  const lessons = [];
  for (let i = 0; i < lw.length; i += size) lessons.push({ words: lw.slice(i, i + size).map(w => w.id), grammar: [] });
  const gl = grammarAll.filter(g => g.level === lv).sort((a, b) => a.no - b.no);
  gl.forEach((g, i) => lessons[Math.floor(i * lessons.length / Math.max(gl.length, 1))].grammar.push(g.no));
  lessons.forEach((l, i) => { l.id = `L${lv}-${String(i + 1).padStart(3, '0')}`; l.idx = i + 1; });
  course.push({ level: lv, lessons, readings: readingsAll.filter(r => r.level === lv).map(r => r.id), grammarCount: gl.length });
  write(`words-L${lv}.json`, lw.map(w => ({ ...w, f: freq.get(w.id) })));
}
write('course.json', course);
console.log('lessons per level', course.map(c => `${c.level}:${c.lessons.length}`).join(' '));

// ---------- Grammar & readings with generated pinyin ----------
for (const lv of LEVELS) {
  const g = grammarAll.filter(x => x.level === lv).sort((a, b) => a.no - b.no)
    .map(x => ({ ...x, examples: x.examples.map(e => ({ ...e, py: pyChars(e.zh) })) }));
  write(`grammar-L${lv}.json`, g);
  const r = readingsAll.filter(x => x.level === lv).map(x => ({ ...x, lines: x.lines.map(l => ({ ...l, py: pyChars(l.zh) })) }));
  write(`readings-L${lv}.json`, r);
}
console.log('grammar points', grammarAll.length, 'readings', readingsAll.length);

// ---------- Pinyin syllable → example character (for tone drills) ----------
const syl = {};
for (const ch of charRows.map(r => r.Hanzi)) {
  for (const p of (mmah.get(ch)?.pinyin || []).slice(0, 1)) {
    const plain = p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v');
    const toneCh = p.normalize('NFD').match(/[\u0304\u0301\u030c\u0300]/);
    const tone = toneCh ? { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 }[toneCh[0]] : 5;
    const k = plain.toLowerCase() + tone; if (!syl[k]) syl[k] = ch;
  }
}
write('syllables.json', syl);
console.log('syllable examples', Object.keys(syl).length);

function loadContent(kind) {
  const dir = path.join(ROOT, 'content', kind); if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.json')).flatMap(f => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { console.warn('skip', f, e.message); return []; } });
}
