// "hoà" → "hòa": modern Vietnamese tone placement for open oa/oe/uy syllables (not after q).
const TONE = '[\u0300\u0301\u0303\u0309\u0323]';
const OPEN = new RegExp(`^(.*?)([oO][aAeE]|[uU][yY])(${TONE})$`, 'u');
export const modernTone = s => s.normalize('NFD').split(/(\s+|[^\p{L}\p{M}]+)/u).map(tok => {
  const m = tok.match(OPEN);
  if (!m || /[qQ]$/.test(m[1])) return tok; // "quỷ", "quà": tone already on the main vowel
  return m[1] + m[2][0] + m[3] + m[2][1];
}).join('').normalize('NFC');
