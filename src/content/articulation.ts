// How each pinyin sound is made: animated steps for the mouth diagram + notes for Vietnamese learners.
import { POSE, withLips, type Flow, type Pose, type Pt, type Step } from '../lib/mouth';

export interface Sound {
  id: string;
  label: string;
  /** Example character spoken by the player, and its pinyin. */
  ex: string;
  py: string;
  group: string;
  place: string;
  manner: string;
  vi: string;
  mistake?: string;
  steps: Step[];
  /** Step shown when the clip is not playing. */
  still: number;
}

const AT: Record<string, Pt> = {
  lips: [36, 151], labiodental: [57, 151], alveolar: [70, 121], dental: [63, 138], retroflex: [96, 112],
  palatal: [104, 109], velar: [178, 110], velarNasal: [186, 122],
};
const REST: Step = { pose: POSE.rest, ms: 450, cap: 'Thả lỏng, chuẩn bị.' };

/** Consonant clip: rest → hold the closure/narrowing → release into the example's vowel. */
function cons(o: {
  hold: Pose; at: Pt; vowel: Pose; kind: 'stop' | 'aff' | 'fric' | 'nasal' | 'lat';
  asp?: boolean; voiced?: boolean; release?: Pose; capHold: string; capRel?: string; capV?: string;
}): { steps: Step[]; still: number } {
  const hold = withLips(o.hold, o.vowel);
  const voice: Flow[] = o.voiced ? ['voice'] : [];
  const steps: Step[] = [REST];
  if (o.kind === 'fric') {
    steps.push({ pose: hold, ms: 1300, cap: o.capHold, at: o.at, flow: ['fric', ...voice], say: true });
  } else if (o.kind === 'nasal') {
    steps.push({ pose: { ...hold, velum: 1 }, ms: 1100, cap: o.capHold, at: o.at, flow: ['nasal', 'voice'], say: true });
  } else if (o.kind === 'lat') {
    steps.push({ pose: hold, ms: 1100, cap: o.capHold, at: o.at, flow: ['side', 'voice'], say: true });
  } else {
    steps.push({ pose: hold, ms: 1000, cap: o.capHold, at: o.at });
    if (o.kind === 'aff') steps.push({ pose: withLips(o.release!, o.vowel), ms: 650, cap: o.capRel!, at: o.at, flow: o.asp ? ['puff', 'fric'] : ['fric'], say: true });
  }
  if (o.kind === 'stop') steps.push({ pose: o.vowel, ms: 1100, cap: o.capRel!, flow: [o.asp ? 'puff' : 'air', 'voice'], say: true });
  else steps.push({ pose: o.vowel, ms: 1000, cap: o.capV || 'Mở sang nguyên âm, dây thanh rung.', flow: ['air', 'voice'] });
  return { steps, still: 1 };
}

const S = (s: Omit<Sound, 'steps' | 'still'>, clip: { steps: Step[]; still: number }): Sound => ({ ...s, ...clip });
const vowel = (steps: Step[], still = steps.length - 1) => ({ steps, still });

export const SOUNDS: Sound[] = [
  // ---- lips
  S({ id: 'b', label: 'b', ex: '八', py: 'bā', group: 'Âm môi', place: 'Hai môi', manner: 'Âm tắc, KHÔNG bật hơi, dây thanh không rung', vi: 'Gần "p" trong "pin" nhưng nhẹ; không phải "b" tiếng Việt (b Việt hơi "nuốt" vào).', mistake: 'Đọc thành "b" tiếng Việt (có rung cổ họng). Hãy đọc nhẹ, gọn như "pa" không có hơi.' },
    cons({ hold: POSE.closedLips, at: AT.lips, vowel: POSE.a, kind: 'stop', capHold: 'Hai môi khép kín, hơi bị chặn lại phía sau.', capRel: 'Mở môi nhẹ nhàng — hơi ra ít, tờ giấy trước miệng gần như không động.' })),
  S({ id: 'p', label: 'p', ex: '怕', py: 'pà', group: 'Âm môi', place: 'Hai môi', manner: 'Âm tắc, BẬT HƠI', vi: 'Như "p" + một luồng hơi mạnh (gần "ph" đọc thật nhanh, nhưng môi vẫn khép rồi bật).', mistake: 'Không bật hơi nên nghe giống b. Đặt tờ giấy trước miệng: đọc p giấy phải bay.' },
    cons({ hold: POSE.closedLips, at: AT.lips, vowel: POSE.a, kind: 'stop', asp: true, capHold: 'Hai môi khép kín, dồn hơi phía sau.', capRel: 'Bật mở môi, đẩy MẠNH một luồng hơi ra ngoài rồi mới vào nguyên âm.' })),
  S({ id: 'm', label: 'm', ex: '妈', py: 'mā', group: 'Âm môi', place: 'Hai môi', manner: 'Âm mũi, dây thanh rung', vi: 'Giống "m" tiếng Việt.' },
    cons({ hold: POSE.closedLips, at: AT.lips, vowel: POSE.a, kind: 'nasal', capHold: 'Khép môi, hạ ngạc mềm: hơi đi ra đường MŨI, cổ họng rung.' })),
  S({ id: 'f', label: 'f', ex: '发', py: 'fā', group: 'Âm môi', place: 'Răng trên – môi dưới', manner: 'Âm xát, không rung', vi: 'Giống "ph" tiếng Việt.' },
    cons({ hold: POSE.labiodental, at: AT.labiodental, vowel: POSE.a, kind: 'fric', capHold: 'Răng trên đặt nhẹ lên môi dưới, thổi hơi qua khe hẹp (tiếng "ffff").' })),
  // ---- tongue tip on the gum ridge
  S({ id: 'd', label: 'd', ex: '大', py: 'dà', group: 'Đầu lưỡi – lợi', place: 'Đầu lưỡi chạm lợi trên (sau răng cửa)', manner: 'Âm tắc, KHÔNG bật hơi', vi: 'Gần "t" tiếng Việt (không phải "đ").', mistake: 'Đọc thành "đ" tiếng Việt. Chinese d không rung cổ họng.' },
    cons({ hold: POSE.alveolar, at: AT.alveolar, vowel: POSE.a, kind: 'stop', capHold: 'Đầu lưỡi áp vào lợi trên, chặn hơi.', capRel: 'Hạ lưỡi xuống nhẹ, hơi ra ít.' })),
  S({ id: 't', label: 't', ex: '他', py: 'tā', group: 'Đầu lưỡi – lợi', place: 'Đầu lưỡi chạm lợi trên', manner: 'Âm tắc, BẬT HƠI', vi: 'Gần "th" tiếng Việt.' },
    cons({ hold: POSE.alveolar, at: AT.alveolar, vowel: POSE.a, kind: 'stop', asp: true, capHold: 'Đầu lưỡi áp chặt vào lợi trên.', capRel: 'Bật lưỡi xuống, đẩy mạnh luồng hơi ra.' })),
  S({ id: 'n', label: 'n', ex: '你', py: 'nǐ', group: 'Đầu lưỡi – lợi', place: 'Đầu lưỡi chạm lợi trên', manner: 'Âm mũi', vi: 'Giống "n" tiếng Việt.', mistake: 'Người một số vùng miền Bắc hay lẫn n ↔ l. Với n, hơi phải ra MŨI (bịt mũi lại sẽ không đọc được).' },
    cons({ hold: POSE.alveolar, at: AT.alveolar, vowel: POSE.i, kind: 'nasal', capHold: 'Đầu lưỡi chạm lợi trên, hạ ngạc mềm: hơi ra đường mũi.', capV: 'Hạ lưỡi sang nguyên âm i.' })),
  S({ id: 'l', label: 'l', ex: '来', py: 'lái', group: 'Đầu lưỡi – lợi', place: 'Đầu lưỡi chạm lợi trên', manner: 'Âm bên: hơi đi hai bên lưỡi', vi: 'Giống "l" tiếng Việt.', mistake: 'Lẫn với n. Với l, hơi đi qua MIỆNG ở hai bên lưỡi, không qua mũi.' },
    cons({ hold: POSE.alveolar, at: AT.alveolar, vowel: POSE.a, kind: 'lat', capHold: 'Đầu lưỡi chạm lợi trên nhưng hai bên lưỡi hạ xuống: hơi thoát ra hai bên, ngạc mềm nâng (không ra mũi).' })),
  // ---- back of the tongue
  S({ id: 'g', label: 'g', ex: '哥', py: 'gē', group: 'Cuống lưỡi', place: 'Cuống lưỡi chạm ngạc mềm', manner: 'Âm tắc, KHÔNG bật hơi', vi: 'Gần "c/k" tiếng Việt (cá, kê).', mistake: 'Đọc thành "g" tiếng Việt (gà) — g Việt là âm xát, còn g Trung là âm tắc như "c".' },
    cons({ hold: POSE.velar, at: AT.velar, vowel: POSE.e, kind: 'stop', capHold: 'Nâng cuống lưỡi áp vào ngạc mềm, chặn hơi.', capRel: 'Hạ cuống lưỡi, hơi ra nhẹ.' })),
  S({ id: 'k', label: 'k', ex: '可', py: 'kě', group: 'Cuống lưỡi', place: 'Cuống lưỡi chạm ngạc mềm', manner: 'Âm tắc, BẬT HƠI', vi: 'Như "c/k" + luồng hơi mạnh. KHÔNG phải "kh" tiếng Việt.', mistake: 'Đọc thành "kh" (khô). k là âm tắc rồi bật hơi, lưỡi phải chạm hẳn ngạc mềm.' },
    cons({ hold: POSE.velar, at: AT.velar, vowel: POSE.e, kind: 'stop', asp: true, capHold: 'Cuống lưỡi áp chặt vào ngạc mềm.', capRel: 'Bật cuống lưỡi xuống, đẩy mạnh hơi ra.' })),
  S({ id: 'h', label: 'h', ex: '喝', py: 'hē', group: 'Cuống lưỡi', place: 'Cuống lưỡi gần ngạc mềm (không chạm)', manner: 'Âm xát', vi: 'Giống "kh" tiếng Việt (khá), không phải "h" nhẹ.', mistake: 'Đọc thành "h" tiếng Việt (quá nhẹ, hơi ra từ cổ họng).' },
    cons({ hold: POSE.velarGap, at: AT.velar, vowel: POSE.e, kind: 'fric', capHold: 'Nâng cuống lưỡi sát ngạc mềm, chừa khe hẹp, hơi cọ xát (tiếng "khhh").' })),
  // ---- front of the tongue on the hard palate
  S({ id: 'j', label: 'j', ex: '鸡', py: 'jī', group: 'Mặt lưỡi', place: 'Mặt lưỡi áp ngạc cứng, đầu lưỡi tì sau răng dưới', manner: 'Âm tắc xát, KHÔNG bật hơi', vi: 'Gần "ch" tiếng Việt nhưng mềm hơn, môi dẹt (cười nhẹ).', mistake: 'Cong đầu lưỡi lên như zh. Với j q x, đầu lưỡi luôn hạ, tì vào chân răng dưới.' },
    cons({ hold: POSE.palatal, at: AT.palatal, vowel: POSE.i, kind: 'aff', release: POSE.palatalGap, capHold: 'Đầu lưỡi tì sau răng cửa dưới, mặt lưỡi áp vào ngạc cứng.', capRel: 'Hé mặt lưỡi ra một chút, hơi cọ xát nhẹ.', capV: 'Vào nguyên âm i, môi dẹt.' })),
  S({ id: 'q', label: 'q', ex: '七', py: 'qī', group: 'Mặt lưỡi', place: 'Mặt lưỡi áp ngạc cứng', manner: 'Âm tắc xát, BẬT HƠI', vi: 'Như j + luồng hơi mạnh, gần "ch" bật hơi. Tuyệt đối không đọc "qu" (q-u).', mistake: 'Đọc q như "qu/c" tiếng Việt.' },
    cons({ hold: POSE.palatal, at: AT.palatal, vowel: POSE.i, kind: 'aff', asp: true, release: POSE.palatalGap, capHold: 'Đầu lưỡi tì răng dưới, mặt lưỡi áp chặt ngạc cứng.', capRel: 'Hé lưỡi, đẩy MẠNH hơi ra.', capV: 'Vào nguyên âm i, môi dẹt.' })),
  S({ id: 'x', label: 'x', ex: '西', py: 'xī', group: 'Mặt lưỡi', place: 'Mặt lưỡi gần ngạc cứng', manner: 'Âm xát', vi: 'Gần "x" tiếng Việt nhưng mặt lưỡi nâng cao, môi dẹt — nghe "mềm" hơn s.', mistake: 'Đọc như s tiếng Việt với đầu lưỡi nâng; hãy hạ đầu lưỡi xuống răng dưới.' },
    cons({ hold: POSE.palatalGap, at: AT.palatal, vowel: POSE.i, kind: 'fric', capHold: 'Đầu lưỡi tì răng dưới, mặt lưỡi sát ngạc cứng, hơi cọ xát qua khe hẹp.' })),
  // ---- retroflex
  S({ id: 'zh', label: 'zh', ex: '知', py: 'zhī', group: 'Uốn lưỡi', place: 'Đầu lưỡi cong lên chạm phần trước ngạc cứng', manner: 'Âm tắc xát, KHÔNG bật hơi', vi: 'Gần "tr" tiếng Việt (giọng miền Nam/miền Trung), lưỡi cong rõ.', mistake: 'Không cong lưỡi nên nghe thành z hoặc j.' },
    cons({ hold: POSE.retroflex, at: AT.retroflex, vowel: POSE.iRetro, kind: 'aff', release: POSE.retroflexGap, capHold: 'Cong đầu lưỡi lên, chạm phía sau lợi trên (phần trước ngạc cứng).', capRel: 'Hé lưỡi ra một chút, hơi cọ xát.', capV: 'Giữ lưỡi gần như vậy, cho thanh âm vang (âm "i" ở đây đọc gần "ư").' })),
  S({ id: 'ch', label: 'ch', ex: '吃', py: 'chī', group: 'Uốn lưỡi', place: 'Đầu lưỡi cong lên chạm phần trước ngạc cứng', manner: 'Âm tắc xát, BẬT HƠI', vi: 'Như zh + luồng hơi mạnh.', mistake: 'Đọc thành "ch" tiếng Việt (lưỡi phẳng).' },
    cons({ hold: POSE.retroflex, at: AT.retroflex, vowel: POSE.iRetro, kind: 'aff', asp: true, release: POSE.retroflexGap, capHold: 'Cong đầu lưỡi lên chạm phía sau lợi trên.', capRel: 'Hé lưỡi, đẩy MẠNH hơi ra.', capV: 'Giữ lưỡi gần vị trí cũ, đọc "i" như "ư".' })),
  S({ id: 'sh', label: 'sh', ex: '是', py: 'shì', group: 'Uốn lưỡi', place: 'Đầu lưỡi cong, gần phần trước ngạc cứng (không chạm)', manner: 'Âm xát', vi: 'Gần "s" uốn lưỡi tiếng Việt (giọng miền Nam: "sông").', mistake: 'Đọc thành "x" (lưỡi phẳng) → 是 shì nghe như 四 sì.' },
    cons({ hold: POSE.retroflexGap, at: AT.retroflex, vowel: POSE.iRetro, kind: 'fric', capHold: 'Cong đầu lưỡi lên sát ngạc cứng, chừa khe hẹp, thổi hơi (tiếng "sh").', capV: 'Giữ lưỡi gần vị trí cũ, đọc "i" như "ư".' })),
  S({ id: 'r', label: 'r', ex: '日', py: 'rì', group: 'Uốn lưỡi', place: 'Đầu lưỡi cong, gần ngạc cứng', manner: 'Âm xát/âm tiếp cận, dây thanh RUNG', vi: 'Gần "r" nhẹ, giống sh nhưng cổ họng rung. Không rung đầu lưỡi như "r" miền Nam.', mistake: 'Đọc thành "l" hoặc "d/gi" tiếng Việt.' },
    cons({ hold: POSE.retroflexGap, at: AT.retroflex, vowel: POSE.iRetro, kind: 'fric', voiced: true, capHold: 'Lưỡi như sh nhưng cho dây thanh rung (đặt tay lên cổ thấy rung).', capV: 'Giữ lưỡi, đọc "i" như "ư".' })),
  // ---- tongue tip behind the upper teeth
  S({ id: 'z', label: 'z', ex: '字', py: 'zì', group: 'Đầu lưỡi – răng', place: 'Đầu lưỡi thẳng, tì sau răng cửa trên', manner: 'Âm tắc xát, KHÔNG bật hơi', vi: 'Giống "ts" đọc liền (như "ch" nhưng đầu lưỡi đặt sau răng).', mistake: 'Đọc thành "d/z" tiếng Việt. z Trung có chữ "t" ở đầu: t-s.' },
    cons({ hold: POSE.dental, at: AT.dental, vowel: POSE.iDental, kind: 'aff', release: POSE.dentalGap, capHold: 'Đầu lưỡi thẳng, tì vào mặt sau răng cửa trên.', capRel: 'Hé lưỡi ra, hơi rít qua khe (t→s).', capV: 'Giữ lưỡi, đọc "i" như "ư".' })),
  S({ id: 'c', label: 'c', ex: '次', py: 'cì', group: 'Đầu lưỡi – răng', place: 'Đầu lưỡi thẳng, tì sau răng cửa trên', manner: 'Âm tắc xát, BẬT HƠI', vi: 'Như "ts" + luồng hơi mạnh. KHÔNG đọc là "c/k".', mistake: 'Đọc c như "c" tiếng Việt (cá) — sai hoàn toàn.' },
    cons({ hold: POSE.dental, at: AT.dental, vowel: POSE.iDental, kind: 'aff', asp: true, release: POSE.dentalGap, capHold: 'Đầu lưỡi tì sau răng cửa trên.', capRel: 'Hé lưỡi, đẩy MẠNH hơi rít ra.', capV: 'Giữ lưỡi, đọc "i" như "ư".' })),
  S({ id: 's', label: 's', ex: '四', py: 'sì', group: 'Đầu lưỡi – răng', place: 'Đầu lưỡi gần sau răng cửa trên', manner: 'Âm xát', vi: 'Giống "x" tiếng Việt.', mistake: 'Cong lưỡi khiến s nghe thành sh (四 sì ↔ 是 shì).' },
    cons({ hold: POSE.dentalGap, at: AT.dental, vowel: POSE.iDental, kind: 'fric', capHold: 'Đầu lưỡi thẳng, sát sau răng trên, thổi hơi qua khe hẹp (tiếng "xxx").', capV: 'Giữ lưỡi, đọc "i" như "ư".' })),
  // ---- vowels
  S({ id: 'a', label: 'a', ex: '啊', py: 'ā', group: 'Nguyên âm', place: 'Lưỡi hạ thấp, miệng mở rộng', manner: 'Nguyên âm, không tròn môi', vi: 'Như "a" tiếng Việt.' },
    vowel([REST, { pose: POSE.a, ms: 1400, cap: 'Hạ hàm, mở miệng rộng, lưỡi nằm thấp.', flow: ['air', 'voice'], say: true }])),
  S({ id: 'o', label: 'o', ex: '喔', py: 'ō', group: 'Nguyên âm', place: 'Lưỡi lùi sau, nâng vừa', manner: 'Nguyên âm tròn môi', vi: 'Gần "ô" tròn môi; sau b p m f đọc lướt "ua" (bo ≈ "pua").' },
    vowel([REST, { pose: POSE.o, ms: 1400, cap: 'Lùi lưỡi về sau, môi tròn vừa phải.', flow: ['air', 'voice'], say: true }])),
  S({ id: 'e', label: 'e', ex: '饿', py: 'è', group: 'Nguyên âm', place: 'Lưỡi lùi sau, nâng vừa', manner: 'Nguyên âm KHÔNG tròn môi', vi: 'Gần "ơ" nhưng lưỡi lùi sâu hơn, nghe hơi giống "ưa" đọc liền.', mistake: 'Đọc thành "e" tiếng Việt. Chữ e trong pinyin không phải "e".' },
    vowel([REST, { pose: POSE.e, ms: 1400, cap: 'Lùi lưỡi về sau như khi đọc "o" nhưng môi KHÔNG tròn (dẹt tự nhiên).', flow: ['air', 'voice'], say: true }])),
  S({ id: 'i', label: 'i', ex: '一', py: 'yī', group: 'Nguyên âm', place: 'Mặt lưỡi nâng cao về phía trước', manner: 'Nguyên âm môi dẹt', vi: 'Như "i" tiếng Việt.' },
    vowel([REST, { pose: POSE.i, ms: 1400, cap: 'Nâng mặt lưỡi lên sát ngạc cứng, môi dẹt như đang cười.', flow: ['air', 'voice'], say: true }])),
  S({ id: 'u', label: 'u', ex: '五', py: 'wǔ', group: 'Nguyên âm', place: 'Cuống lưỡi nâng cao về phía sau', manner: 'Nguyên âm tròn môi', vi: 'Như "u" tiếng Việt, môi chu tròn hơn.' },
    vowel([REST, { pose: POSE.u, ms: 1400, cap: 'Nâng cuống lưỡi về phía ngạc mềm, môi chu tròn ra trước.', flow: ['air', 'voice'], say: true }])),
  S({ id: 'yu', label: 'ü', ex: '鱼', py: 'yú', group: 'Nguyên âm', place: 'Lưỡi như "i", môi như "u"', manner: 'Nguyên âm tròn môi (không có trong tiếng Việt)', vi: 'Không có trong tiếng Việt: đọc "i" rồi giữ nguyên lưỡi và chu tròn môi.', mistake: 'Đọc thành "uy" hoặc "u". Lưỡi phải giữ ở vị trí "i" suốt.' },
    vowel([REST,
      { pose: POSE.i, ms: 1200, cap: 'Bước 1: đọc "i" — lưỡi nâng cao phía trước, môi dẹt.', flow: ['air', 'voice'], say: '一' },
      { pose: POSE.yu, ms: 1500, cap: 'Bước 2: GIỮ NGUYÊN lưỡi, chỉ chu tròn môi → ü.', flow: ['air', 'voice'], say: true }])),
  S({ id: 'i2', label: '-i (zi, zhi)', ex: '字', py: 'zì', group: 'Nguyên âm', place: 'Lưỡi giữ ở vị trí phụ âm đứng trước', manner: 'Nguyên âm đầu lưỡi', vi: 'Sau z c s và zh ch sh r, chữ "i" đọc gần "ư" — không đọc "i".', mistake: 'Đọc 四 sì thành "xi", 是 shì thành "si".' },
    vowel([REST,
      { pose: POSE.iDental, ms: 1500, cap: 'Sau z c s: lưỡi thẳng, gần răng trên, cho thanh âm vang → zi, ci, si.', flow: ['air', 'voice'], at: AT.dental, say: '字' },
      { pose: POSE.iRetro, ms: 1500, cap: 'Sau zh ch sh r: lưỡi cong lên, cho thanh âm vang → zhi, chi, shi, ri.', flow: ['air', 'voice'], at: AT.retroflex, say: '知' }], 1)),
  S({ id: 'er', label: 'er', ex: '二', py: 'èr', group: 'Nguyên âm', place: 'Đọc e rồi cong đầu lưỡi', manner: 'Nguyên âm uốn lưỡi', vi: 'Không có trong tiếng Việt: đọc "ơ" trong khi cong đầu lưỡi lên.', mistake: 'Đọc thành "ơ" hoặc "ơ-rờ" hai âm.' },
    vowel([REST,
      { pose: POSE.e, ms: 700, cap: 'Bắt đầu như "e" (gần "ơ").', flow: ['air', 'voice'], say: true },
      { pose: POSE.er, ms: 1300, cap: 'Đồng thời cong đầu lưỡi lên phía ngạc cứng → er.', flow: ['air', 'voice'] }])),
  // ---- nasal endings
  S({ id: 'n-end', label: '-n (an, en, in)', ex: '安', py: 'ān', group: 'Âm mũi cuối', place: 'Kết thúc: đầu lưỡi chạm lợi trên', manner: 'Âm mũi trước', vi: 'Giống "-n" cuối tiếng Việt (an, ăn).', mistake: 'Đọc -n thành -ng (an ↔ ang, in ↔ ing).' },
    vowel([REST,
      { pose: POSE.a, ms: 700, cap: 'Bắt đầu bằng nguyên âm (a).', flow: ['air', 'voice'], say: true },
      { pose: POSE.alveolarNasal, ms: 1300, cap: 'Kết thúc: ĐẦU lưỡi đưa lên chạm lợi trên, hạ ngạc mềm, hơi ra mũi.', flow: ['nasal', 'voice'], at: AT.alveolar }], 2)),
  S({ id: 'ng-end', label: '-ng (ang, eng, ing, ong)', ex: '昂', py: 'áng', group: 'Âm mũi cuối', place: 'Kết thúc: cuống lưỡi chạm ngạc mềm', manner: 'Âm mũi sau', vi: 'Giống "-ng" cuối tiếng Việt (ang, ông). Đầu lưỡi KHÔNG nâng.', mistake: 'Đọc -ng thành -n.' },
    vowel([REST,
      { pose: POSE.a, ms: 700, cap: 'Bắt đầu bằng nguyên âm (a).', flow: ['air', 'voice'], say: true },
      { pose: POSE.velarNasal, ms: 1300, cap: 'Kết thúc: CUỐNG lưỡi nâng chạm ngạc mềm (đã hạ xuống), hơi ra mũi; đầu lưỡi nằm yên.', flow: ['nasal', 'voice'], at: AT.velarNasal }], 2)),
];

export const SOUND = Object.fromEntries(SOUNDS.map(s => [s.id, s])) as Record<string, Sound>;
export const SOUND_GROUPS = [...new Set(SOUNDS.map(s => s.group))];

/** Pairs/triples worth comparing side by side. */
export const CONTRASTS: { title: string; ids: string[] }[] = [
  { title: 'Bật hơi hay không: b – p', ids: ['b', 'p'] },
  { title: 'd – t', ids: ['d', 't'] },
  { title: 'n – l (người Bắc hay lẫn)', ids: ['n', 'l'] },
  { title: 'g – k – h', ids: ['g', 'k', 'h'] },
  { title: 'Ba vị trí lưỡi: z – zh – j', ids: ['z', 'zh', 'j'] },
  { title: 'c – ch – q', ids: ['c', 'ch', 'q'] },
  { title: 's – sh – x', ids: ['s', 'sh', 'x'] },
  { title: 'i – ü – u', ids: ['i', 'yu', 'u'] },
  { title: '-n – -ng', ids: ['n-end', 'ng-end'] },
];
