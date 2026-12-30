// Pronunciation assessment: aligns target and recognised syllables, explains errors with tips for Vietnamese speakers.
import { pinyin } from 'pinyin-pro';
import { stripTones, toneOf } from './pinyin';

const INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
export function splitInitial(base: string) { const i = INITIALS.find(x => base.startsWith(x)) || ''; return { ini: i, fin: base.slice(i.length) }; }

export const TONE_TIPS: Record<number, string> = {
  1: 'Thanh 1: giữ giọng CAO và NGANG đều từ đầu đến cuối (cao hơn thanh ngang tiếng Việt). Đừng hạ giọng ở cuối.',
  2: 'Thanh 2: giọng đi từ trung lên cao, giống thanh sắc nhưng kéo dài và đi lên mượt, không ngắt.',
  3: 'Thanh 3: hạ giọng xuống THẤP rồi mới hơi lên (giống thanh hỏi nhưng xuống sâu hơn). Đứng trước âm tiết khác thì chỉ đọc nửa đầu: thấp, trầm.',
  4: 'Thanh 4: rơi MẠNH từ cao xuống thấp, dứt khoát — như thanh huyền nhưng bắt đầu cao hơn và ngắn hơn, không bị tắc như thanh nặng.',
  5: 'Thanh nhẹ: đọc ngắn, nhẹ, không nhấn; cao độ phụ thuộc âm tiết đứng trước.',
};

const INITIAL_TIPS: Record<string, string> = {
  zh: 'zh: uốn đầu lưỡi lên chạm ngạc cứng (giống "tr" nhưng lưỡi cong hơn), KHÔNG bật hơi.',
  ch: 'ch: uốn lưỡi như zh nhưng BẬT HƠI mạnh (đặt tay trước miệng thấy luồng hơi).',
  sh: 'sh: uốn lưỡi, để hơi lách ra (giống "s" nặng của miền Bắc phát âm chuẩn "s").',
  r: 'r: uốn lưỡi như sh nhưng rung dây thanh, gần "r" nhẹ — không phải "l" hay "z" của tiếng Việt.',
  z: 'z: đầu lưỡi thẳng chạm sau răng trên, đọc gần "ch" nhẹ + "x" (ts), KHÔNG bật hơi.',
  c: 'c: như z nhưng BẬT HƠI mạnh (ts + hơi) — không đọc thành "c/k" tiếng Việt.',
  s: 's: đầu lưỡi thẳng, giống "x" tiếng Việt.',
  j: 'j: mặt lưỡi áp ngạc cứng, môi dẹt, gần "ch" tiếng Việt nhưng mềm hơn, KHÔNG bật hơi.',
  q: 'q: như j nhưng BẬT HƠI (gần "ch" + hơi) — không đọc là "qu".',
  x: 'x: mặt lưỡi áp ngạc cứng, hơi lách ra, gần "x" nhưng môi dẹt sang hai bên.',
  b: 'b: không bật hơi, gần "p" tiếng Việt (không rung như "b" tiếng Việt).',
  p: 'p: BẬT HƠI mạnh.',
  d: 'd: không bật hơi, gần "t" tiếng Việt.',
  t: 't: BẬT HƠI, gần "th" tiếng Việt.',
  g: 'g: không bật hơi, gần "c/k" tiếng Việt.',
  k: 'k: BẬT HƠI, gần "kh" nhưng hơi bật ra mạnh, không cọ xát.',
  h: 'h: hơi cọ xát ở cuống họng, gần "kh" tiếng Việt hơn là "h".',
  n: 'n: đầu lưỡi chạm lợi, hơi ra đằng mũi — đừng lẫn với l.',
  l: 'l: đầu lưỡi chạm lợi, hơi ra hai bên lưỡi — đừng lẫn với n.',
  f: 'f: răng trên chạm môi dưới (giống "ph").',
};
const FINAL_TIPS: [RegExp, string][] = [
  [/ü|^(u|ue|un|uan)$/, 'ü: tròn môi như "u" nhưng lưỡi đặt như "i" (sau j, q, x, y viết là u nhưng đọc ü).'],
  [/ng$/, '-ng: kết thúc bằng âm mũi sau (lưỡi lùi về sau), giống "-ng" tiếng Việt; đừng lẫn với -n.'],
  [/n$/, '-n: kết thúc bằng đầu lưỡi chạm lợi trên (âm mũi trước); đừng đọc thành -ng.'],
  [/^e$|^en$|^eng$/, 'e: gần "ơ" tiếng Việt (miệng hơi mở, không tròn môi) — không phải "e".'],
  [/^er$/, 'er: đọc "ơ" rồi uốn lưỡi lên.'],
  [/^(i)$/, 'Sau z/c/s/zh/ch/sh/r, "i" không đọc là "i" mà giữ nguyên vị trí lưỡi của phụ âm (gần "ư").'],
  [/ian$/, 'ian đọc gần "iên" (không phải "ian").'],
  [/ong$/, 'ong đọc gần "ung" tiếng Việt.'],
  [/uo$/, 'uo đọc gần "ua" kéo sang "o".'],
  [/ou$/, 'ou đọc gần "âu".'],
  [/ie$/, 'ie đọc gần "iê".'],
  [/ui$/, 'ui thực chất là uei: đọc gần "uây".'],
  [/iu$/, 'iu thực chất là iou: đọc gần "iêu".'],
];
export function finalTip(fin: string) { return FINAL_TIPS.find(([re]) => re.test(fin))?.[1]; }
export const initialTip = (ini: string) => INITIAL_TIPS[ini];

export interface SylResult { han: string; target: string; heard?: string; status: 'ok' | 'tone' | 'sound' | 'missing'; tips: string[] }

const toSyl = (text: string) => pinyin(text, { type: 'all' }).filter(x => x.isZh).map(x => ({ han: x.origin, py: x.pinyin }));

/** Compare target text with what the recogniser heard; returns per-syllable verdicts and an overall score. */
export function assess(target: string, heard: string, targetPy?: string[]) {
  const T = targetPy && targetPy.filter(Boolean).length === [...target].filter(c => /\p{Script=Han}/u.test(c)).length
    ? [...target].filter(c => /\p{Script=Han}/u.test(c)).map((han, i) => ({ han, py: targetPy.filter(Boolean)[i] }))
    : toSyl(target);
  const H = toSyl(heard);
  const base = (s: string) => stripTones(s).replace(/ü/g, 'v');
  const n = T.length, m = H.length;
  const dp = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const sub = (a: string, b: string) => (base(a) === base(b) ? (toneOf(a) === toneOf(b) ? 0 : 0.4) : 1);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + sub(T[i - 1].py, H[j - 1].py));
  const pairs: (number | null)[] = Array(n).fill(null);
  for (let i = n, j = m; i > 0 && j >= 0;) {
    if (j > 0 && dp[i][j] === dp[i - 1][j - 1] + sub(T[i - 1].py, H[j - 1].py)) { pairs[i - 1] = j - 1; i--; j--; }
    else if (dp[i][j] === dp[i - 1][j] + 1) { i--; }
    else if (j > 0) j--; else i--;
  }
  const res: SylResult[] = T.map((t, i) => {
    const hj = pairs[i]; const h = hj != null ? H[hj] : undefined;
    if (!h) return { han: t.han, target: t.py, status: 'missing', tips: ['Máy không nghe rõ âm tiết này — hãy đọc to, rõ và chậm hơn.'] };
    if (base(h.py) === base(t.py)) {
      const tt = toneOf(t.py), ht = toneOf(h.py);
      if (tt === ht || tt === 5) return { han: t.han, target: t.py, heard: h.py, status: 'ok', tips: [] };
      return { han: t.han, target: t.py, heard: h.py, status: 'tone', tips: [`Bạn đọc gần thanh ${ht === 5 ? 'nhẹ' : ht}, cần đọc thanh ${tt}.`, TONE_TIPS[tt]] };
    }
    const a = splitInitial(base(t.py)), b = splitInitial(base(h.py));
    const tips: string[] = [];
    if (a.ini !== b.ini && initialTip(a.ini)) tips.push(`Phụ âm đầu: cần "${a.ini}", máy nghe thành "${b.ini || 'không có'}". ${initialTip(a.ini)}`);
    if (a.fin !== b.fin) tips.push(`Vần: cần "${a.fin}", máy nghe thành "${b.fin}". ${finalTip(a.fin) || ''}`.trim());
    if (toneOf(t.py) !== toneOf(h.py) && toneOf(t.py) !== 5) tips.push(TONE_TIPS[toneOf(t.py)]);
    return { han: t.han, target: t.py, heard: h.py, status: 'sound', tips };
  });
  const score = Math.round(100 * res.reduce((s, r) => s + (r.status === 'ok' ? 1 : r.status === 'tone' ? 0.5 : r.status === 'sound' ? 0.2 : 0), 0) / Math.max(1, res.length));
  return { score, syllables: res };
}
