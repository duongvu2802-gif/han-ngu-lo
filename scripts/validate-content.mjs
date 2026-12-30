// Validates authored content in content/grammar and content/readings against content/SCHEMA.md.
// Usage: node scripts/validate-content.mjs [CHUNK ...]   (e.g. L1 L7a). Exit code 1 on errors.
import fs from 'node:fs';
import path from 'node:path';

const only = process.argv.slice(2);
let errors = 0, warnings = 0;
const err = (f, m) => { errors++; console.log(`ERROR ${f}: ${m}`); };
const warn = (f, m) => { warnings++; console.log(`warn  ${f}: ${m}`); };
const isStr = s => typeof s === 'string' && s.trim().length > 0;
const hasLatinPinyin = s => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(s);
// Vietnamese/Latin letters inside Chinese text (e.g. a stray "người") — allowed: short ASCII words like brand names.
const viInZh = s => typeof s === 'string' && /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i.test(s);
const charsSorted = s => [...s.replace(/[\s，。！？、,.!?；;：:“”"'‘’（）()…—]/g, '')].sort().join('');

function checkOptions(f, where, options, answer) {
  if (!Array.isArray(options) || options.length < 3 || options.length > 4) err(f, `${where}: options must have 3-4 items`);
  else if (new Set(options).size !== options.length) err(f, `${where}: duplicate options`);
  if (!Number.isInteger(answer) || answer < 0 || answer >= (options?.length ?? 0)) err(f, `${where}: answer index out of range`);
}

function checkExercise(f, where, ex) {
  switch (ex.type) {
    case 'mcq':
      if (!isStr(ex.q)) err(f, `${where}: q missing`);
      checkOptions(f, where, ex.options, ex.answer);
      break;
    case 'fill':
      if (!isStr(ex.q) || (ex.q.match(/___/g) || []).length !== 1) err(f, `${where}: fill q must contain exactly one ___`);
      if (!Array.isArray(ex.answer) || !ex.answer.length || !ex.answer.every(isStr)) err(f, `${where}: fill answer must be non-empty string array`);
      break;
    case 'order':
      if (!Array.isArray(ex.words) || ex.words.length < 3 || ex.words.length > 8) err(f, `${where}: order words must be 3-8 pieces`);
      else if (!isStr(ex.answer)) err(f, `${where}: order answer missing`);
      else if (charsSorted(ex.words.join('')) !== charsSorted(ex.answer)) err(f, `${where}: order words do not match answer characters`);
      else if (ex.words.join('') === ex.answer.replace(/[，。！？]/g, '')) warn(f, `${where}: order words are not shuffled`);
      break;
    case 'judge':
      if (!isStr(ex.q)) err(f, `${where}: q missing`);
      if (typeof ex.answer !== 'boolean') err(f, `${where}: judge answer must be boolean`);
      if (!isStr(ex.explain)) err(f, `${where}: judge explain required`);
      break;
    default:
      err(f, `${where}: unknown exercise type ${ex.type}`);
  }
  for (const k of ['q', 'answer']) if (typeof ex[k] === 'string' && hasLatinPinyin(ex[k])) warn(f, `${where}: contains tone-marked pinyin in ${k}`);
  if (ex.type === 'order' && ex.words?.some(viInZh)) err(f, `${where}: Vietnamese letters in order pieces`);
}

function validateGrammar(file, chunk) {
  const f = path.basename(file);
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return err(f, `invalid JSON: ${e.message}`); }
  if (!Array.isArray(data)) return err(f, 'must be an array');
  const inputFile = `content/_input/grammar-${chunk}.json`;
  if (fs.existsSync(inputFile)) {
    const want = JSON.parse(fs.readFileSync(inputFile, 'utf8')).map(x => x.no);
    const have = new Set(data.map(x => x.no));
    const missing = want.filter(n => !have.has(n));
    if (missing.length) err(f, `missing grammar no: ${missing.join(',')}`);
    const extra = [...have].filter(n => !want.includes(n));
    if (extra.length) err(f, `unexpected grammar no: ${extra.join(',')}`);
  }
  const seen = new Set();
  for (const g of data) {
    const w = `no ${g.no}`;
    if (seen.has(g.no)) err(f, `${w}: duplicate`); seen.add(g.no);
    for (const k of ['title', 'pattern', 'explain']) if (!isStr(g[k])) err(f, `${w}: ${k} missing`);
    if (!Number.isInteger(g.level)) err(f, `${w}: level missing`);
    if (!Array.isArray(g.examples) || g.examples.length < 3) err(f, `${w}: need >=3 examples`);
    else g.examples.forEach((e, i) => { if (!isStr(e.zh) || !isStr(e.vi)) err(f, `${w} example ${i}: zh/vi missing`); if (viInZh(e.zh)) err(f, `${w} example ${i}: Vietnamese letters in zh: ${e.zh}`); });
    if (!Array.isArray(g.exercises) || g.exercises.length < 4) err(f, `${w}: need >=4 exercises`);
    else {
      g.exercises.forEach((ex, i) => checkExercise(f, `${w} ex ${i}`, ex));
      const types = new Set(g.exercises.map(e => e.type));
      if (types.size < 3) err(f, `${w}: need at least 3 exercise types`);
    }
  }
  console.log(`ok    ${f}: ${data.length} grammar points`);
}

function validateReadings(file) {
  const f = path.basename(file);
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return err(f, `invalid JSON: ${e.message}`); }
  if (!Array.isArray(data)) return err(f, 'must be an array');
  const ids = new Set();
  for (const r of data) {
    const w = r.id || '(no id)';
    if (!isStr(r.id) || ids.has(r.id)) err(f, `${w}: id missing or duplicate`); ids.add(r.id);
    for (const k of ['title', 'titleZh']) if (!isStr(r[k])) err(f, `${w}: ${k} missing`);
    if (!['dialogue', 'passage'].includes(r.type)) err(f, `${w}: bad type`);
    if (!Array.isArray(r.lines) || r.lines.length < 4) err(f, `${w}: need >=4 lines`);
    else r.lines.forEach((l, i) => {
      if (!isStr(l.zh) || !isStr(l.vi)) err(f, `${w} line ${i}: zh/vi missing`);
      if (viInZh(l.zh)) err(f, `${w} line ${i}: Vietnamese letters in zh: ${l.zh}`);
      if (r.type === 'dialogue' && !isStr(l.sp)) err(f, `${w} line ${i}: sp missing`);
    });
    if (!Array.isArray(r.questions) || r.questions.length < 4) err(f, `${w}: need >=4 questions`);
    else r.questions.forEach((q, i) => { if (!isStr(q.q)) err(f, `${w} q${i}: q missing`); checkOptions(f, `${w} q${i}`, q.options, q.answer); });
  }
  console.log(`ok    ${f}: ${data.length} readings`);
}

for (const dir of ['grammar', 'readings']) {
  const d = `content/${dir}`;
  if (!fs.existsSync(d)) continue;
  for (const name of fs.readdirSync(d).filter(n => n.endsWith('.json'))) {
    const chunk = name.replace('.json', '');
    if (only.length && !only.includes(chunk)) continue;
    dir === 'grammar' ? validateGrammar(`${d}/${name}`, chunk) : validateReadings(`${d}/${name}`);
  }
}
console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
