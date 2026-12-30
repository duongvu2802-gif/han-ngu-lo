// Mines character → Hán Việt readings from CVDICT proper-noun entries (e.g. 北京 → "Bắc Kinh")
// and merges them with Unihan kVietnamese. Output: data-raw/hanviet-mined.json { char: [readings by votes] }
import fs from 'node:fs';

const lines = fs.readFileSync('data-raw/CVDICT.u8', 'utf8').split('\n');
const isHan = ch => /\p{Script=Han}/u.test(ch);
const votes = new Map(); // char -> Map(reading -> count)
const vote = (c, r) => { if (!votes.has(c)) votes.set(c, new Map()); const m = votes.get(c); m.set(r, (m.get(r) || 0) + 1); };
const VI_SYL = /^[A-ZĐÂĂÊÔƠƯÁÀẢÃẠẤẦẨẪẬẮẰẲẴẶÉÈẺẼẸẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌỐỒỔỖỘỚỜỞỠỢÚÙỦŨỤỨỪỬỮỰÝỲỶỸỴ][a-zđâăêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]*$/;

for (const line of lines) {
  const m = line.match(/^(\S+) (\S+) \[([^\]]*)\] \/(.*)\/\s*$/);
  if (!m) continue;
  const [, trad, simp, py, defs] = m;
  const chars = [...simp];
  if (!chars.every(isHan)) continue;
  const n = chars.length;
  const proper = /^[A-Z]/.test(py);
  for (const def of defs.split('/')) {
    // surname entries: "họ Ái"
    if (n === 1) { const s = def.match(/^họ ([A-ZĐÂĂÊÔƠƯ\p{Lu}][\p{Ll}]+)$/u); if (s) { vote(simp, s[1].toLowerCase()); vote(trad, s[1].toLowerCase()); } continue; }
    if (!proper) continue;
    // find a run of n capitalised Vietnamese syllables
    const toks = def.replace(/[(),;:.]/g, ' ').split(/\s+/).filter(Boolean);
    for (let i = 0; i + n <= toks.length; i++) {
      const run = toks.slice(i, i + n);
      if (!run.every(t => VI_SYL.test(t))) continue;
      if (i + n < toks.length && VI_SYL.test(toks[i + n])) continue; // run must end exactly
      if (i > 0 && VI_SYL.test(toks[i - 1])) continue;
      run.forEach((t, k) => { vote(chars[k], t.toLowerCase()); if ([...trad][k] !== chars[k]) vote([...trad][k], t.toLowerCase()); });
      break;
    }
  }
}

const out = {};
for (const [c, m] of votes) {
  const sorted = [...m.entries()].sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((s, x) => s + x[1], 0);
  // keep readings with >=2 votes and >=15% share (or the single reading of a surname entry)
  const keep = sorted.filter(([, v]) => (v >= 2 && v / total >= 0.15) || (total === 1 && v === 1)).map(([r]) => r);
  if (keep.length) out[c] = keep.slice(0, 3);
}
fs.writeFileSync('data-raw/hanviet-mined.json', JSON.stringify(out));
console.log('mined chars', Object.keys(out).length);
for (const c of '爱爸帮北菜蛋电饿儿饭告很鸡假净就米面您跑的了是我你他们学生国家中文汉语') console.log(c, out[c]?.join(',') || '-');
