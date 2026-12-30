// Sino-Vietnamese ↔ pinyin correspondences, computed from the character data (no hand-made numbers).
import type { CharInfo } from './types';

const TONE_MARK: Record<string, VnTone> = { '\u0301': 'sắc', '\u0300': 'huyền', '\u0309': 'hỏi', '\u0303': 'ngã', '\u0323': 'nặng' };
export type VnTone = 'ngang' | 'huyền' | 'sắc' | 'hỏi' | 'ngã' | 'nặng';
/** Strip everything to plain ASCII-ish letters (đ kept). */
export const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase();
/** Remove only the tone mark; keep vowel quality (â ă ê ô ơ ư). */
const noTone = (s: string) => s.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC').toLowerCase();

export function vnTone(hv: string): VnTone {
  const d = hv.normalize('NFD');
  for (const [m, t] of Object.entries(TONE_MARK)) if (d.includes(m)) return t;
  return 'ngang';
}
export function pyTone(py: string): number {
  const d = py.normalize('NFD');
  return d.includes('\u0304') ? 1 : d.includes('\u0301') ? 2 : d.includes('\u030c') ? 3 : d.includes('\u0300') ? 4 : 5;
}

const ONSETS = ['ngh', 'ng', 'nh', 'ch', 'tr', 'th', 'kh', 'ph', 'gi', 'qu', 'gh', 'b', 'c', 'k', 'd', 'đ', 'g', 'h', 'l', 'm', 'n', 'r', 's', 't', 'v', 'x'];
/** Initial consonant of a Sino-Vietnamese syllable ('' = starts with a vowel). */
export function vnOnset(hv: string) { const p = noTone(hv); return ONSETS.find(o => p.startsWith(o)) || ''; }
/** Rhyme (vần) of a Sino-Vietnamese syllable, tone removed. qu- counts its u as part of the rhyme. */
export function vnRhyme(hv: string) {
  const p = noTone(hv), o = vnOnset(hv);
  let r = p.slice(o.length);
  if (o === 'qu') r = 'u' + r;
  if (o === 'gi' && !/^[aăâeêoôơuưy]/.test(r)) r = 'i' + r;
  return r;
}
/** Sonorant initials: their level/entering tones behave differently (historically voiced). */
export const SONORANT = new Set(['m', 'n', 'nh', 'ng', 'ngh', 'l', 'v', 'd']);
/** "Entering tone" syllables end in a stop: -p -t -c -ch. Mandarin lost these endings. */
export const isEntering = (hv: string) => /(p|t|c|ch)$/.test(bare(hv));

const PY_INITIALS = ['zh', 'ch', 'sh', 'r', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'z', 'c', 's', 'y', 'w'];
export function pyInitial(py: string) { const s = bare(py).replace(/ü/g, 'v'); return PY_INITIALS.find(i => s.startsWith(i)) || ''; }
/** Pinyin final in its usual textbook form (ian, ui, iu, un, ü, üan…), independent of y/w spelling. */
export function pyFinal(py: string) {
  // Remove tone marks only; keep the diaeresis of ü (nǚ, lüè).
  const s = py.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC').toLowerCase().replace(/ü/g, 'v');
  const i = pyInitial(py);
  let f = s.slice(i.length);
  if (i === 'y') f = f.startsWith('u') ? 'v' + f.slice(1) : f.startsWith('i') ? f : 'i' + f;
  else if (i === 'w') f = f.startsWith('u') ? f : 'u' + f;
  else if (i === 'j' || i === 'q' || i === 'x') f = f.replace(/^u/, 'v');
  const canon: Record<string, string> = { iou: 'iu', uei: 'ui', uen: 'un', ieu: 'iu' };
  f = canon[f] || f;
  return f.replace(/v/g, 'ü');
}

/** Single-reading characters only, so each Hán Việt reading lines up with its pinyin. */
export function usable(chars: CharInfo[]) {
  return chars.filter(c => c.hv && !/[,;/ ]/.test(c.hv) && c.py && !/[,;/ ]/.test(c.py));
}

export interface ToneRule { id: string; when: string; tone: number | null; test: (hv: string) => boolean }
/** Rules in order; the first matching rule applies. tone null = no reliable prediction. */
export const TONE_RULES: ToneRule[] = [
  { id: 'ent-sac', when: 'Dấu sắc, tận cùng -p/-t/-c/-ch', tone: null, test: h => isEntering(h) && vnTone(h) === 'sắc' },
  { id: 'ent-nang-son', when: 'Dấu nặng, tận cùng -p/-t/-c/-ch, phụ âm đầu m/n/nh/ng/l/v/d', tone: 4, test: h => isEntering(h) && vnTone(h) === 'nặng' && SONORANT.has(vnOnset(h)) },
  { id: 'ent-nang', when: 'Dấu nặng, tận cùng -p/-t/-c/-ch, phụ âm đầu khác', tone: 2, test: h => isEntering(h) && vnTone(h) === 'nặng' },
  { id: 'ngang-son', when: 'Thanh ngang, phụ âm đầu m/n/nh/ng/l/v/d', tone: 2, test: h => vnTone(h) === 'ngang' && SONORANT.has(vnOnset(h)) },
  { id: 'ngang', when: 'Thanh ngang, phụ âm đầu khác', tone: 1, test: h => vnTone(h) === 'ngang' },
  { id: 'huyen', when: 'Dấu huyền', tone: 2, test: h => vnTone(h) === 'huyền' },
  { id: 'hoi', when: 'Dấu hỏi', tone: 3, test: h => vnTone(h) === 'hỏi' },
  { id: 'nga-son', when: 'Dấu ngã, phụ âm đầu m/n/nh/ng/l/v/d', tone: 3, test: h => vnTone(h) === 'ngã' && SONORANT.has(vnOnset(h)) },
  { id: 'nga', when: 'Dấu ngã, phụ âm đầu khác', tone: 4, test: h => vnTone(h) === 'ngã' },
  { id: 'sac', when: 'Dấu sắc', tone: 4, test: h => vnTone(h) === 'sắc' },
  { id: 'nang', when: 'Dấu nặng', tone: 4, test: h => vnTone(h) === 'nặng' },
];
export const toneRuleOf = (hv: string) => TONE_RULES.find(r => r.test(hv))!;

export interface Dist { key: string; n: number; pct: number; ex: CharInfo[] }
export interface Row { key: string; n: number; dist: Dist[] }
/** Group characters by `rowKey`, then show how `valKey` is distributed within each group. */
export function crossTab(chars: CharInfo[], rowKey: (c: CharInfo) => string, valKey: (c: CharInfo) => string, top = 4, examples = 3): Row[] {
  const rows = new Map<string, Map<string, CharInfo[]>>();
  for (const c of chars) {
    const r = rowKey(c), v = valKey(c);
    if (!rows.has(r)) rows.set(r, new Map());
    const m = rows.get(r)!; if (!m.has(v)) m.set(v, []); m.get(v)!.push(c);
  }
  // Examples: the most basic characters (lowest HSK level) first.
  return [...rows.entries()].map(([key, m]) => {
    const n = [...m.values()].reduce((a, b) => a + b.length, 0);
    const dist = [...m.entries()].map(([k, cs]) => ({ key: k, n: cs.length, pct: Math.round((100 * cs.length) / n), ex: [...cs].sort((a, b) => a.lv - b.lv).slice(0, examples) }))
      .sort((a, b) => b.n - a.n).slice(0, top);
    return { key, n, dist };
  }).sort((a, b) => b.n - a.n);
}

/** Share of characters whose tone the rules predict correctly (rules with a prediction only). */
export function toneAccuracy(chars: CharInfo[]) {
  let ok = 0, n = 0;
  for (const c of chars) { const r = toneRuleOf(c.hv); if (r.tone == null) continue; n++; if (pyTone(c.py) === r.tone) ok++; }
  return { ok, n, pct: n ? Math.round((100 * ok) / n) : 0 };
}

/**
 * Words whose Sino-Vietnamese reading is a Vietnamese word with a different meaning.
 * Curated by hand; meanings follow standard Chinese–Vietnamese dictionaries.
 */
export const FALSE_FRIENDS: { zh: string; py: string; hv: string; vnMeaning: string; zhMeaning: string; note?: string }[] = [
  { zh: '困难', py: 'kùnnan', hv: 'khốn nạn', vnMeaning: 'đê tiện, tồi tệ (lời mắng)', zhMeaning: 'khó khăn', note: 'Câu 我有困难 là "tôi gặp khó khăn", hoàn toàn không có ý xấu.' },
  { zh: '大家', py: 'dàjiā', hv: 'đại gia', vnMeaning: 'người giàu có, nhà giàu', zhMeaning: 'mọi người, cả nhà', note: '大家好 = Chào mọi người. Nghĩa "bậc thầy" chỉ gặp trong từ ghép như 书法大家.' },
  { zh: '老婆', py: 'lǎopo', hv: 'lão bà', vnMeaning: 'bà già', zhMeaning: 'vợ (khẩu ngữ, thân mật)', note: 'Bà già là 老太太 lǎotàitai.' },
  { zh: '东西', py: 'dōngxi', hv: 'đông tây', vnMeaning: 'phương đông và phương tây', zhMeaning: 'đồ, đồ vật, thứ', note: 'Đọc dōngxī (thanh 1) mới là "đông và tây". 买东西 = mua đồ.' },
  { zh: '生气', py: 'shēngqì', hv: 'sinh khí', vnMeaning: 'sức sống', zhMeaning: 'tức giận, giận', note: 'Nghĩa "sức sống" vẫn còn trong thành ngữ 生气勃勃.' },
  { zh: '意思', py: 'yìsi', hv: 'ý tứ', vnMeaning: 'tế nhị, giữ ý', zhMeaning: 'ý nghĩa, ý muốn nói', note: '有意思 = thú vị; 不好意思 = ngại quá, xin lỗi.' },
  { zh: '工作', py: 'gōngzuò', hv: 'công tác', vnMeaning: 'đi công tác; nhiệm vụ', zhMeaning: 'công việc; làm việc', note: '"Đi công tác" trong tiếng Trung là 出差 chūchāi.' },
  { zh: '地方', py: 'dìfang', hv: 'địa phương', vnMeaning: 'vùng, địa phương', zhMeaning: 'nơi, chỗ', note: 'Đọc dìfāng mới là "địa phương" (đối lập với trung ương).' },
  { zh: '手段', py: 'shǒuduàn', hv: 'thủ đoạn', vnMeaning: 'mánh khóe xấu', zhMeaning: 'biện pháp, cách thức', note: 'Thường trung tính (经济手段 = biện pháp kinh tế), chỉ đôi khi mang nghĩa xấu.' },
  { zh: '表情', py: 'biǎoqíng', hv: 'biểu tình', vnMeaning: 'tuần hành, phản đối', zhMeaning: 'nét mặt, biểu cảm', note: '"Biểu tình" trong tiếng Trung là 示威 shìwēi hoặc 游行 yóuxíng.' },
  { zh: '方便', py: 'fāngbiàn', hv: 'phương tiện', vnMeaning: 'xe cộ, công cụ', zhMeaning: 'thuận tiện, tiện', note: '"Phương tiện giao thông" là 交通工具.' },
  { zh: '点心', py: 'diǎnxin', hv: 'điểm tâm', vnMeaning: 'bữa sáng nhẹ', zhMeaning: 'bánh ngọt, đồ ăn vặt', note: 'Bữa sáng là 早饭 / 早餐.' },
  { zh: '文章', py: 'wénzhāng', hv: 'văn chương', vnMeaning: 'văn học nói chung', zhMeaning: 'bài văn, bài viết', note: 'Văn học là 文学 wénxué.' },
  { zh: '书记', py: 'shūji', hv: 'thư ký', vnMeaning: 'người làm công việc giấy tờ', zhMeaning: 'bí thư (của tổ chức Đảng, Đoàn)', note: 'Ngược lại, 秘书 mìshū (bí thư) mới là "thư ký".' },
  { zh: '走', py: 'zǒu', hv: 'tẩu', vnMeaning: 'chạy trốn (tẩu thoát)', zhMeaning: 'đi, đi bộ; rời đi', note: 'Chạy là 跑 pǎo.' },
  { zh: '爱人', py: 'àiren', hv: 'ái nhân', vnMeaning: 'người yêu', zhMeaning: 'vợ hoặc chồng', note: 'Người yêu thường nói 男朋友 / 女朋友 hoặc 恋人.' },
  { zh: '事故', py: 'shìgù', hv: 'sự cố', vnMeaning: 'trục trặc, hỏng hóc', zhMeaning: 'tai nạn', note: 'Trục trặc kỹ thuật là 故障 gùzhàng.' },
  { zh: '单位', py: 'dānwèi', hv: 'đơn vị', vnMeaning: 'đơn vị đo; đơn vị tổ chức', zhMeaning: 'cơ quan, nơi làm việc (cũng là đơn vị đo)', note: '你在哪个单位工作？ = Anh làm ở cơ quan nào?' },
  { zh: '先生', py: 'xiānsheng', hv: 'tiên sinh', vnMeaning: 'thầy (cách gọi cổ)', zhMeaning: 'ông, ngài; chồng (cách gọi)', note: '王先生 = ông Vương; 我先生 = chồng tôi.' },
  { zh: '认识', py: 'rènshi', hv: 'nhận thức', vnMeaning: 'sự hiểu biết, nhận thức', zhMeaning: 'quen biết, nhận ra', note: '认识你很高兴 = Rất vui được làm quen với bạn. Nghĩa "nhận thức" cũng có nhưng ít gặp ở sơ cấp.' },
];
