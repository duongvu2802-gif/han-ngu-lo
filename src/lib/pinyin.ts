// Pinyin utilities: tone detection, numeric ↔ tone-mark conversion, answer comparison.
const MARKS: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
const TONED: Record<string, [string, number]> = {};
for (const [v, s] of Object.entries(MARKS)) [...s].forEach((m, i) => { TONED[m] = [v, i + 1]; });

export function toneOf(syl: string): number {
  for (const ch of syl) if (TONED[ch]) return TONED[ch][1];
  const m = syl.match(/[1-5]$/); return m ? Number(m[0]) : 5;
}
export const stripTones = (s: string) => [...s].map(c => (TONED[c] ? TONED[c][0] : c)).join('');

export function markSyllable(base: string, tone: number) {
  let s = base.toLowerCase().replace(/v|u:/g, 'ü');
  if (tone < 1 || tone > 4) return s;
  let idx = s.indexOf('a'); if (idx < 0) idx = s.indexOf('e');
  if (idx < 0 && s.includes('ou')) idx = s.indexOf('o');
  if (idx < 0) for (let k = s.length - 1; k >= 0; k--) if ('iouü'.includes(s[k])) { idx = k; break; }
  if (idx < 0) return s;
  s = s.slice(0, idx) + MARKS[s[idx]][tone - 1] + s.slice(idx + 1);
  return s;
}
/** "ni3 hao3" / "ni3hao3" → "nǐhǎo" */
export function numericToMarks(input: string) {
  return input.replace(/([a-zA-Züv:]+)([1-5])/g, (_, b, t) => markSyllable(b, Number(t)));
}
/** Normalise any pinyin input for comparison (tone marks kept, spaces/apostrophes/case removed). */
export const normPinyin = (s: string) => numericToMarks(s.trim().toLowerCase()).replace(/[\s'’·-]/g, '').replace(/v/g, 'ü');
export const samePinyin = (a: string, b: string) => normPinyin(a) === normPinyin(b);

/** Split a multi-syllable pinyin word ("nǐhǎo") into syllables for tone colouring. */
export function splitSyllables(py: string): string[] {
  const out: string[] = [];
  for (const part of py.split(/\s+/)) {
    const re = /(?:[bpmfdtnlgkhjqxrzcsyw]|zh|ch|sh)?[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+(?:ng|n(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|r(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]))?/gi;
    const m = part.match(re);
    if (m && m.join('').length >= part.replace(/['’-]/g, '').length - 1) out.push(...m); else out.push(part);
  }
  return out;
}
export const TONE_CLASS = ['text-t5', 'text-t1', 'text-t2', 'text-t3', 'text-t4', 'text-t5'];
export const TONE_NAMES = ['', 'Thanh 1 (ngang)', 'Thanh 2 (sắc)', 'Thanh 3 (hỏi/luyến)', 'Thanh 4 (huyền-nặng)', 'Thanh nhẹ'];
