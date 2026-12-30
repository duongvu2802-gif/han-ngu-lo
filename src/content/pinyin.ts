// Level 0: pinyin, tones, strokes and radicals — authored for Vietnamese learners.
import { shuffle } from '../lib/data';
import type { Exercise } from '../lib/exercises';
import { toneExercises } from '../lib/exercises';
import { markSyllable } from '../lib/pinyin';

export interface PinyinItem { label: string; play?: string; note?: string }
/** art: ids of sounds (content/articulation) to show with an animated mouth diagram. */
export interface PinyinSection { title: string; text: string; items?: PinyinItem[]; art?: string[] }
export interface PinyinLesson { id: string; title: string; goal: string; sections: PinyinSection[]; build: (syl: Record<string, string>) => Exercise[] }

let n = 0; const id = () => `py${++n}`;
const S = (base: string, tone = 1) => `${base}${tone}`;

/** "Hear and pick the syllable" among confusable options. */
function discriminate(syl: Record<string, string>, groups: string[][], count: number, tone?: number): Exercise[] {
  const out: Exercise[] = [];
  for (let k = 0; k < count * 3 && out.length < count; k++) {
    const g = groups[Math.floor(Math.random() * groups.length)];
    const t = tone || 1 + Math.floor(Math.random() * 4);
    const avail = g.filter(b => syl[S(b, t)]);
    if (avail.length < 2) continue;
    const target = avail[Math.floor(Math.random() * avail.length)];
    const opts = shuffle(avail.slice(0, 4));
    out.push({ id: id(), kind: 'choice', instr: 'Nghe và chọn âm tiết đúng', audio: syl[S(target, t)], options: opts.map(b => ({ text: markSyllable(b.replace('v', 'ü'), t) })), answer: opts.indexOf(target), explain: `${syl[S(target, t)]} = ${markSyllable(target.replace('v', 'ü'), t)}` });
  }
  return out;
}
const mcq = (q: string, options: string[], answer: number, explain?: string): Exercise => ({ id: id(), kind: 'choice', instr: 'Chọn đáp án đúng', prompt: { text: q }, options: options.map(o => ({ text: o })), answer, explain });
const speakItems = (items: [string, string][]): Exercise[] => items.map(([zh, vi]) => ({ id: id(), kind: 'speak', instr: 'Nghe mẫu rồi đọc theo', zh, vi }));
const typeItems = (items: [string, string, string?][]): Exercise[] => items.map(([zh, py, vi]) => ({ id: id(), kind: 'typePinyin', instr: 'Gõ pinyin (có thể dùng số: ma1)', zh, answer: py, vi }));

export const PINYIN_LESSONS: PinyinLesson[] = [
  {
    id: 'p1', title: 'Tổng quan & 4 thanh điệu', goal: 'Hiểu cấu tạo âm tiết và phân biệt 4 thanh',
    sections: [
      { title: 'Âm tiết tiếng Trung', text: 'Mỗi chữ Hán đọc thành **một âm tiết**. Âm tiết gồm **thanh mẫu** (phụ âm đầu), **vận mẫu** (vần) và **thanh điệu**. Ví dụ: mā = m + a + thanh 1. Pinyin là hệ thống chữ Latin để ghi cách đọc.' },
      { title: '4 thanh điệu + thanh nhẹ', text: 'Tiếng Trung phổ thông có 4 thanh chính và 1 thanh nhẹ. Thanh điệu làm thay đổi nghĩa: mā (妈 mẹ), má (麻 gai), mǎ (马 ngựa), mà (骂 mắng). Bấm vào từng ô để nghe.', items: [
        { label: 'ā — thanh 1', play: '妈', note: 'Cao, ngang, đều (cao hơn thanh ngang tiếng Việt)' },
        { label: 'á — thanh 2', play: '麻', note: 'Đi lên từ trung lên cao (gần thanh sắc)' },
        { label: 'ǎ — thanh 3', play: '马', note: 'Xuống thấp rồi hơi lên (gần thanh hỏi, sâu hơn)' },
        { label: 'à — thanh 4', play: '骂', note: 'Rơi mạnh từ cao xuống thấp (gần thanh huyền + dứt khoát)' },
        { label: 'a — thanh nhẹ', play: '吗', note: 'Ngắn, nhẹ, không dấu' },
      ] },
      { title: 'Mẹo cho người Việt', text: 'Lỗi hay gặp: đọc thanh 1 quá thấp (như thanh ngang tiếng Việt), đọc thanh 4 thành thanh nặng (bị tắc), đọc thanh 3 thành thanh hỏi ngắn. Hãy dùng phần **Luyện phát âm** để xem đường cao độ giọng mình so với chuẩn.' },
    ],
    build: syl => [...toneExercises(syl, 10, ['ma', 'ba', 'yi', 'wu', 'da', 'tang', 'shi', 'ji', 'mai', 'wen', 'hao', 'zhu']), ...speakItems([['妈', 'mẹ'], ['马', 'ngựa'], ['骂', 'mắng']])],
  },
  {
    id: 'p2', title: 'Vận mẫu đơn: a o e i u ü', goal: 'Phát âm chuẩn 6 nguyên âm cơ bản',
    sections: [
      { title: '6 vận mẫu đơn', text: 'Chú ý **e** đọc gần "ơ" và **ü** là "u" tròn môi nhưng lưỡi ở vị trí "i" (không có trong tiếng Việt).', items: [
        { label: 'a', play: '啊', note: 'như "a"' }, { label: 'o', play: '喔', note: 'như "ô" hơi tròn môi (thường đi với b p m f: bo = "pua")' },
        { label: 'e', play: '饿', note: 'gần "ơ", lưỡi lùi sau' }, { label: 'i (yi)', play: '一', note: 'như "i", môi dẹt' },
        { label: 'u (wu)', play: '五', note: 'như "u", môi tròn chụm' }, { label: 'ü (yu)', play: '鱼', note: 'môi tròn như "u", lưỡi như "i"' },
      ], art: ['a', 'o', 'e', 'i', 'u', 'yu'] },
    ],
    build: syl => [...discriminate(syl, [['yi', 'yu', 'wu'], ['e', 'a'], ['bo', 'ba', 'bi', 'bu'], ['nv', 'nu', 'ni'], ['lv', 'lu', 'li']], 10), ...toneExercises(syl, 4, ['yi', 'wu', 'yu', 'e']), ...speakItems([['鱼', 'cá'], ['一', 'một'], ['五', 'năm'], ['饿', 'đói']])],
  },
  {
    id: 'p3', title: 'Thanh mẫu: b p m f · d t n l', goal: 'Phân biệt âm bật hơi và không bật hơi',
    sections: [
      { title: 'Bật hơi hay không?', text: 'Tiếng Trung phân biệt **không bật hơi** (b, d, g, j, zh, z) và **bật hơi** (p, t, k, q, ch, c). Đặt tờ giấy trước miệng: âm bật hơi làm giấy rung mạnh. **b** gần "p" tiếng Việt, **p** là "p" + luồng hơi; **d** gần "t", **t** gần "th".', items: [
        { label: 'b', play: '八', note: 'bā — gần "p", không bật hơi' }, { label: 'p', play: '怕', note: 'pà — bật hơi' }, { label: 'm', play: '妈', note: 'như "m"' }, { label: 'f', play: '发', note: 'như "ph"' },
        { label: 'd', play: '大', note: 'dà — gần "t", không bật hơi' }, { label: 't', play: '他', note: 'tā — gần "th", bật hơi' }, { label: 'n', play: '你', note: 'như "n"' }, { label: 'l', play: '来', note: 'như "l" — đừng lẫn với n' },
      ], art: ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l'] },
    ],
    build: syl => [...discriminate(syl, [['ba', 'pa'], ['bo', 'po'], ['bu', 'pu'], ['bi', 'pi'], ['da', 'ta'], ['du', 'tu'], ['de', 'te'], ['na', 'la'], ['nu', 'lu'], ['ni', 'li'], ['fa', 'ha'], ['fu', 'hu']], 12), ...typeItems([['八', 'bā', 'tám'], ['他', 'tā', 'anh ấy'], ['你', 'nǐ', 'bạn'], ['来', 'lái', 'đến']]), ...speakItems([['爸爸', 'bố'], ['朋友', 'bạn bè'], ['大', 'to'], ['他', 'anh ấy']])],
  },
  {
    id: 'p4', title: 'Thanh mẫu: g k h · j q x', goal: 'Phát âm đúng nhóm ngạc mềm và ngạc cứng',
    sections: [
      { title: 'g k h', text: '**g** gần "c/k" (không bật hơi), **k** bật hơi mạnh, **h** cọ xát ở cuống họng, gần "kh" tiếng Việt.', items: [{ label: 'g', play: '哥' }, { label: 'k', play: '可' }, { label: 'h', play: '喝' }], art: ['g', 'k', 'h'] },
      { title: 'j q x', text: 'Mặt lưỡi áp vào ngạc cứng, môi dẹt. **j** gần "ch" mềm, **q** là j bật hơi (KHÔNG đọc "qu"), **x** gần "x" môi dẹt. Sau j q x chỉ có i hoặc ü (ü viết thành u: ju, qu, xu).', items: [{ label: 'j', play: '鸡' }, { label: 'q', play: '七' }, { label: 'x', play: '西' }, { label: 'ju', play: '句', note: 'đọc là jü' }, { label: 'qu', play: '去', note: 'đọc là qü' }, { label: 'xu', play: '需', note: 'đọc là xü' }], art: ['j', 'q', 'x', 'yu'] },
    ],
    build: syl => [...discriminate(syl, [['ga', 'ka', 'ha'], ['gu', 'ku', 'hu'], ['ge', 'ke', 'he'], ['ji', 'qi', 'xi'], ['jia', 'qia', 'xia'], ['jiu', 'qiu', 'xiu'], ['ju', 'qu', 'xu'], ['jian', 'qian', 'xian']], 12), mcq('Chữ 去 (đi) có pinyin "qù". Chữ u ở đây đọc là gì?', ['u (như tiếng Việt)', 'ü (u tròn môi, lưỡi như i)', 'ư', 'uy'], 1, 'Sau j, q, x, y thì u luôn đọc là ü.'), ...speakItems([['去', 'đi'], ['七', 'bảy'], ['喝', 'uống'], ['谢谢', 'cảm ơn']])],
  },
  {
    id: 'p5', title: 'Thanh mẫu: zh ch sh r · z c s', goal: 'Phân biệt âm uốn lưỡi và đầu lưỡi thẳng',
    sections: [
      { title: 'Âm uốn lưỡi zh ch sh r', text: 'Cong đầu lưỡi lên chạm ngạc cứng. **zh** gần "tr" (không bật hơi), **ch** gần "tr" bật hơi, **sh** gần "s" nặng, **r** gần "r" nhẹ. Sau các âm này, **i** đọc gần "ư" (zhi, chi, shi, ri).', items: [{ label: 'zh', play: '知' }, { label: 'ch', play: '吃' }, { label: 'sh', play: '是' }, { label: 'r', play: '日' }], art: ['zh', 'ch', 'sh', 'r', 'i2'] },
      { title: 'Âm đầu lưỡi z c s', text: 'Đầu lưỡi thẳng, chạm sau răng trên. **z** ≈ "ts" không bật hơi, **c** ≈ "ts" bật hơi (không đọc là "c/k"!), **s** ≈ "x". Sau z c s, **i** cũng đọc gần "ư" (zi, ci, si).', items: [{ label: 'z', play: '字' }, { label: 'c', play: '次' }, { label: 's', play: '四' }], art: ['z', 'c', 's'] },
      { title: 'Cặp dễ nhầm', text: 'shí (十 mười) ≠ sì (四 bốn) · zhū ≠ zū · chī ≠ cī · rè (热 nóng) ≠ lè (乐). Bấm "Đặt cạnh nhau" để so vị trí lưỡi của 3 nhóm.', art: ['z', 'zh', 'j'] },
    ],
    build: syl => [...discriminate(syl, [['zhi', 'zi', 'ji'], ['chi', 'ci', 'qi'], ['shi', 'si', 'xi'], ['zhu', 'zu', 'ju'], ['chu', 'cu', 'qu'], ['shu', 'su', 'xu'], ['re', 'le'], ['zhang', 'zang'], ['chang', 'cang'], ['shang', 'sang']], 14), ...speakItems([['十', 'mười'], ['四', 'bốn'], ['吃饭', 'ăn cơm'], ['老师', 'thầy cô giáo'], ['热', 'nóng']])],
  },
  {
    id: 'p6', title: 'Vận mẫu kép', goal: 'ai ei ao ou · ia ie ua uo üe · iao iou uai uei',
    sections: [
      { title: 'Vận mẫu kép', text: 'Đọc lướt từ nguyên âm đầu sang nguyên âm sau, liền một hơi.', items: [
        { label: 'ai', play: '爱', note: '≈ "ai"' }, { label: 'ei', play: '黑', note: '≈ "ây"' }, { label: 'ao', play: '好', note: '≈ "ao"' }, { label: 'ou', play: '狗', note: '≈ "âu"' },
        { label: 'ia', play: '家', note: '≈ "ia"' }, { label: 'ie', play: '谢', note: '≈ "iê"' }, { label: 'ua', play: '花', note: '≈ "oa"' }, { label: 'uo', play: '我', note: '≈ "ua→ô"' },
        { label: 'üe', play: '学', note: 'ü + ê' }, { label: 'iao', play: '小', note: '≈ "eo"/"iêu"' }, { label: 'iou → iu', play: '六', note: '≈ "iêu"' }, { label: 'uei → ui', play: '水', note: '≈ "uây"' },
      ] },
    ],
    build: syl => [...discriminate(syl, [['bai', 'bei', 'bao'], ['mai', 'mei', 'mao', 'mou'], ['gou', 'gao', 'gai', 'gei'], ['xie', 'xia', 'xiao', 'xue'], ['hua', 'huo', 'hui', 'huai'], ['liu', 'lie', 'liao'], ['dui', 'duo', 'dou']], 12), ...typeItems([['好', 'hǎo', 'tốt'], ['谢', 'xiè', 'cảm ơn'], ['学', 'xué', 'học'], ['小', 'xiǎo', 'nhỏ']]), ...speakItems([['你好', 'xin chào'], ['学习', 'học tập'], ['水', 'nước']])],
  },
  {
    id: 'p7', title: 'Vận mẫu mũi: -n và -ng', goal: 'Phân biệt âm mũi trước và sau',
    sections: [
      { title: '-n và -ng', text: '**-n**: kết thúc bằng đầu lưỡi chạm lợi trên. **-ng**: lưỡi lùi về sau như "-ng" tiếng Việt. Lỗi rất phổ biến: đọc **an/ang**, **en/eng**, **in/ing** giống nhau.', items: [
        { label: 'an', play: '安' }, { label: 'ang', play: '昂' }, { label: 'en', play: '恩' }, { label: 'eng', play: '冷' },
        { label: 'in', play: '今' }, { label: 'ing', play: '京' }, { label: 'ong', play: '中', note: '≈ "ung"' }, { label: 'ian', play: '天', note: '≈ "iên"' },
        { label: 'uan', play: '晚' }, { label: 'un (uen)', play: '问' }, { label: 'üan', play: '远' }, { label: 'ün', play: '云' },
      ], art: ['n-end', 'ng-end'] },
    ],
    build: syl => [...discriminate(syl, [['fan', 'fang'], ['man', 'mang'], ['chen', 'cheng'], ['men', 'meng'], ['jin', 'jing'], ['xin', 'xing'], ['lin', 'ling'], ['shan', 'shang'], ['tian', 'tiang', 'tan'], ['yuan', 'yun', 'yan']], 14), ...speakItems([['中国', 'Trung Quốc'], ['今天', 'hôm nay'], ['朋友', 'bạn'], ['电影', 'phim']])],
  },
  {
    id: 'p8', title: 'Quy tắc viết pinyin & đánh dấu thanh', goal: 'Đọc – viết pinyin đúng quy tắc',
    sections: [
      { title: 'y và w', text: 'Âm tiết bắt đầu bằng i, u, ü thì viết: i → **yi**, ia → **ya**, ie → **ye**; u → **wu**, ua → **wa**, uo → **wo**; ü → **yu**, üe → **yue**, üan → **yuan**.' },
      { title: 'Viết gọn', text: 'iou → **iu** (liù), uei → **ui** (shuǐ), uen → **un** (wèn → lùn). Sau **j q x y**, ü bỏ hai chấm: ju, qu, xu, yu. Sau **n l** vẫn giữ: nǚ (女), lǜ (绿).' },
      { title: 'Đặt dấu thanh', text: 'Đặt trên **a** nếu có; không có a thì đặt trên **o** hoặc **e**; với **iu/ui** đặt trên chữ cái sau (liù, shuǐ). Dấu cách âm **\'** dùng khi âm tiết sau bắt đầu bằng a, o, e: Xī\'ān (西安) ≠ xiān (先).' },
    ],
    build: () => shuffle([
      mcq('j + ü viết thế nào?', ['jü', 'ju', 'jv', 'jiu'], 1, 'Sau j q x, ü viết thành u.'),
      mcq('n + ü (女 phụ nữ) viết thế nào?', ['nu', 'nü', 'niu', 'nv'], 1, 'Sau n, l phải giữ hai chấm để phân biệt với nu, lu.'),
      mcq('Vận mẫu "iou" đứng sau l (số 6) viết thế nào?', ['liou', 'liu', 'lyu', 'lio'], 1),
      mcq('Âm tiết chỉ có "uei" (vị, 为) viết thế nào?', ['uei', 'wei', 'ui', 'wui'], 1),
      mcq('Dấu thanh 3 trong "shui" đặt ở đâu?', ['shǔi', 'shuǐ', 'shǔǐ', 'shui3'], 1, 'Với ui, dấu đặt trên chữ cái sau.'),
      mcq('Dấu thanh 4 trong "xiao" đặt ở đâu?', ['xìao', 'xiào', 'xiaò', 'xiāo'], 1, 'Có a thì đặt trên a.'),
      mcq('西安 (Tây An) viết pinyin thế nào?', ['xiān', 'Xī\'ān', 'Xiān', 'Xi an'], 1),
      mcq('Âm "ü" đứng một mình (鱼 cá) viết là?', ['ü', 'yu', 'wu', 'yü'], 1),
      ...typeItems([['六', 'liù', 'sáu'], ['水', 'shuǐ', 'nước'], ['女', 'nǚ', 'nữ'], ['月', 'yuè', 'tháng']]),
    ]),
  },
  {
    id: 'p9', title: 'Biến điệu & thanh nhẹ', goal: 'Đọc tự nhiên như người bản ngữ',
    sections: [
      { title: 'Thanh 3 + thanh 3', text: 'Hai thanh 3 đứng liền nhau, thanh 3 thứ nhất đọc thành **thanh 2**: nǐ hǎo → **ní hǎo**; hěn hǎo → **hén hǎo**. (Pinyin vẫn viết dấu gốc.)', items: [{ label: 'nǐ hǎo', play: '你好' }, { label: 'hěn hǎo', play: '很好' }, { label: 'shuǐguǒ', play: '水果' }] },
      { title: 'Nửa thanh 3', text: 'Thanh 3 đứng trước thanh 1, 2, 4 hoặc thanh nhẹ chỉ đọc **nửa đầu** (thấp, trầm, không lên lại): hǎochī, lǎoshī, kěyǐ…' },
      { title: 'Biến điệu của 不 và 一', text: '**不 bù** trước thanh 4 đọc **bú**: bú shì (不是), bú qù (不去). **一 yī** trước thanh 4 đọc **yí** (一个 yí ge), trước thanh 1, 2, 3 đọc **yì** (一天 yì tiān); khi đếm số, đứng cuối thì giữ yī.', items: [{ label: 'bú shì', play: '不是' }, { label: 'bù hǎo', play: '不好' }, { label: 'yí ge', play: '一个' }, { label: 'yì tiān', play: '一天' }] },
      { title: 'Thanh nhẹ & 儿化', text: 'Thanh nhẹ: trợ từ (吗, 呢, 的, 了), âm lặp (妈妈, 爸爸)… đọc ngắn và nhẹ. **儿化**: thêm "r" uốn lưỡi cuối âm tiết: 一点儿 yìdiǎnr, 哪儿 nǎr.', art: ['er'] },
    ],
    build: () => shuffle([
      mcq('你好 thực tế đọc là?', ['nǐ hǎo', 'ní hǎo', 'nì hǎo', 'nǐ háo'], 1, 'Thanh 3 + thanh 3 → thanh 2 + thanh 3.'),
      mcq('不是 thực tế đọc là?', ['bù shì', 'bú shì', 'bū shì', 'bǔ shì'], 1, '不 trước thanh 4 đọc thanh 2.'),
      mcq('一个 thực tế đọc là?', ['yī ge', 'yí ge', 'yì ge', 'yǐ ge'], 1, '一 trước thanh 4 (个 gè) đọc thanh 2.'),
      mcq('一天 thực tế đọc là?', ['yī tiān', 'yí tiān', 'yì tiān', 'yǐ tiān'], 2, '一 trước thanh 1 đọc thanh 4.'),
      mcq('不好 thực tế đọc là?', ['bú hǎo', 'bù hǎo', 'bū hǎo', 'bǔ hǎo'], 1, '不 trước thanh 3 giữ nguyên thanh 4.'),
      mcq('Từ nào có thanh nhẹ ở âm tiết thứ hai?', ['妈妈', '老师', '中国', '电话'], 0),
      ...speakItems([['你好', 'xin chào'], ['很好', 'rất tốt'], ['不是', 'không phải'], ['一个', 'một cái'], ['可以', 'có thể']]),
    ]),
  },
  {
    id: 'p10', title: 'Nét cơ bản & quy tắc viết chữ', goal: 'Viết chữ Hán đúng thứ tự nét',
    sections: [
      { title: '8 nét cơ bản', text: 'Chữ Hán được tạo từ các nét: **横** ngang (一), **竖** sổ (丨), **撇** phẩy (丿), **点** chấm (丶), **捺** mác (㇏), **提** hất (㇀), **折** gập (𠃍), **钩** móc (亅).' },
      { title: 'Quy tắc thứ tự nét', text: '1. Ngang trước sổ sau (十). 2. Phẩy trước mác sau (人, 八). 3. Trên trước dưới sau (三). 4. Trái trước phải sau (你). 5. Ngoài trước trong sau (月). 6. Vào nhà trước, đóng cửa sau (日, 国). 7. Giữa trước hai bên sau (小, 水).' },
    ],
    build: () => ['一', '二', '三', '十', '人', '大', '口', '日', '月', '木', '水', '小'].map(c => ({ id: id(), kind: 'write', instr: 'Viết theo đúng thứ tự nét', char: c, py: '', vi: undefined } as Exercise)).map((e, i) => ({ ...e, py: ['yī', 'èr', 'sān', 'shí', 'rén', 'dà', 'kǒu', 'rì', 'yuè', 'mù', 'shuǐ', 'xiǎo'][i], vi: ['một', 'hai', 'ba', 'mười', 'người', 'to', 'miệng', 'mặt trời', 'mặt trăng', 'cây', 'nước', 'nhỏ'][i] } as Exercise)),
  },
  {
    id: 'p11', title: 'Bộ thủ thường gặp', goal: 'Đoán nghĩa chữ qua bộ thủ',
    sections: [
      { title: 'Bộ thủ là gì?', text: 'Phần lớn chữ Hán là **chữ hình thanh**: một phần (bộ thủ) gợi **nghĩa**, phần còn lại gợi **âm**. Ví dụ 妈 = 女 (nữ – phụ nữ) + 马 (mǎ – gợi âm) → "mẹ". Biết bộ thủ giúp đoán nghĩa và nhớ chữ nhanh hơn — người Việt còn có lợi thế âm Hán Việt.' },
      { title: '24 bộ thủ phổ biến', text: 'Bấm để nghe chữ đại diện.', items: [
        { label: '亻 nhân', play: '人', note: 'người: 你 他 住' }, { label: '氵 thủy', play: '水', note: 'nước: 河 海 洗' }, { label: '扌 thủ', play: '手', note: 'tay: 打 找 拿' }, { label: '口 khẩu', play: '口', note: 'miệng: 吃 喝 叫' },
        { label: '艹 thảo', play: '草', note: 'cỏ: 花 茶 菜' }, { label: '木 mộc', play: '木', note: 'cây: 树 桌 椅' }, { label: '讠 ngôn', play: '言', note: 'lời: 说 话 语' }, { label: '女 nữ', play: '女', note: 'nữ: 妈 姐 好' },
        { label: '忄/心 tâm', play: '心', note: 'tim, cảm xúc: 想 忙 快' }, { label: '日 nhật', play: '日', note: 'mặt trời: 明 早 晚' }, { label: '月 nguyệt/nhục', play: '月', note: 'trăng, cơ thể: 朋 脸 脚' }, { label: '宀 miên', play: '家', note: 'mái nhà: 家 室 安' },
        { label: '土 thổ', play: '土', note: 'đất: 地 场 坐' }, { label: '辶 sước', play: '这', note: 'đi lại: 这 还 远' }, { label: '纟 mịch', play: '红', note: 'tơ: 红 给 绿' }, { label: '钅 kim', play: '金', note: 'kim loại: 钱 银 铁' },
        { label: '门 môn', play: '门', note: 'cửa: 问 间 闻' }, { label: '足 túc', play: '足', note: 'chân: 跑 路 跳' }, { label: '目 mục', play: '目', note: 'mắt: 看 眼 睡' }, { label: '火/灬 hỏa', play: '火', note: 'lửa: 热 点 烧' },
        { label: '刂 đao', play: '刀', note: 'dao: 别 到 刻' }, { label: '饣 thực', play: '饭', note: 'ăn: 饭 饿 饺' }, { label: '疒 nạch', play: '病', note: 'bệnh: 病 疼 瘦' }, { label: '雨 vũ', play: '雨', note: 'mưa: 雪 雷 零' },
      ] },
    ],
    build: () => shuffle([
      mcq('Chữ 河 (sông) có bộ gì?', ['氵 thủy (nước)', '扌 thủ (tay)', '口 khẩu', '木 mộc'], 0),
      mcq('Chữ 打 (đánh) có bộ gì?', ['亻 nhân', '扌 thủ (tay)', '讠 ngôn', '忄 tâm'], 1),
      mcq('Chữ nào có liên quan đến lời nói?', ['说', '树', '跑', '饭'], 0, '说 có bộ 讠 ngôn.'),
      mcq('Chữ nào có liên quan đến ăn uống?', ['饿', '钱', '问', '眼'], 0, '饿 có bộ 饣 thực.'),
      mcq('Chữ 跑 (chạy) có bộ gì?', ['足 túc (chân)', '目 mục', '土 thổ', '火 hỏa'], 0),
      mcq('Chữ 想 (nghĩ, nhớ) có bộ gì?', ['日 nhật', '心 tâm', '木 mộc', '目 mục'], 1),
      mcq('Chữ nào liên quan đến cây cối?', ['桌', '妈', '病', '这'], 0, '桌 (bàn) có bộ 木 mộc.'),
      mcq('Bộ 疒 (nạch) thường mang nghĩa gì?', ['bệnh tật', 'nước', 'cây', 'lời nói'], 0),
      mcq('Chữ 钱 (tiền) có bộ gì?', ['钅 kim (kim loại)', '纟 mịch', '饣 thực', '讠 ngôn'], 0),
      mcq('Chữ 花 (hoa) có bộ gì?', ['艹 thảo (cỏ)', '宀 miên', '雨 vũ', '女 nữ'], 0),
    ]),
  },
  {
    id: 'p12', title: 'Câu chào hỏi đầu tiên', goal: 'Nói được những câu giao tiếp đầu tiên',
    sections: [
      { title: 'Câu giao tiếp cơ bản', text: 'Bấm để nghe, rồi luyện nói ở phần bài tập.', items: [
        { label: '你好！Xin chào', play: '你好' }, { label: '谢谢！Cảm ơn', play: '谢谢' }, { label: '不客气。Không có gì', play: '不客气' }, { label: '对不起。Xin lỗi', play: '对不起' },
        { label: '没关系。Không sao', play: '没关系' }, { label: '再见！Tạm biệt', play: '再见' }, { label: '我叫…… Tôi tên là…', play: '我叫小明' }, { label: '我是越南人。Tôi là người Việt Nam', play: '我是越南人' },
      ] },
    ],
    build: () => [...speakItems([['你好', 'Xin chào'], ['谢谢', 'Cảm ơn'], ['不客气', 'Không có gì'], ['对不起', 'Xin lỗi'], ['没关系', 'Không sao'], ['再见', 'Tạm biệt'], ['我是越南人', 'Tôi là người Việt Nam']]), ...typeItems([['你好', 'nǐhǎo', 'xin chào'], ['谢谢', 'xièxie', 'cảm ơn'], ['再见', 'zàijiàn', 'tạm biệt']])],
  },
];

