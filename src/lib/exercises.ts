// Exercise model + generators (vocabulary, sentences, grammar, reading, listening).
import { pick, shuffle } from './data';
import { markSyllable, splitSyllables, stripTones, toneOf } from './pinyin';
import type { GrammarPoint, Reading, ReadingLine, Sentence, Word } from './types';

/** noPy: never show pinyin above the characters (when the pinyin is what is being asked). */
export interface Display { zh?: string; py?: string; text?: string; big?: boolean; note?: string; noPy?: boolean }
interface Base { id: string; instr: string; tag?: { word?: string; grammar?: string; reading?: string }; section?: string; context?: { title?: string; lines: { sp?: string; zh: string }[]; audioOnly?: boolean } }
export type Exercise = Base & (
  | { kind: 'choice'; prompt?: Display; audio?: string; options: Display[]; answer: number; explain?: string }
  | { kind: 'fill'; q: string; vi?: string; answer: string[]; explain?: string }
  | { kind: 'order'; pieces: string[]; answer: string; vi?: string; explain?: string }
  | { kind: 'judge'; q: string; answer: boolean; explain: string }
  | { kind: 'typePinyin'; zh: string; answer: string; vi?: string }
  | { kind: 'write'; char: string; py: string; vi?: string }
  | { kind: 'speak'; zh: string; vi?: string }
  | { kind: 'dictation'; zh: string; py?: string[]; vi?: string }
);

let seq = 0;
const nid = (p: string) => `${p}-${++seq}`;
const viShort = (w: Word) => w.vi.slice(0, 2).join('; ');
const isHan = (c: string) => /\p{Script=Han}/u.test(c);

/** Distractor words: same length & POS preferred, distinct form and meaning. */
export function distractors(target: Word, pool: Word[], n = 3, key: (w: Word) => string = w => w.s) {
  const seen = new Set([key(target), target.s]);
  const scored = shuffle(pool.filter(w => w.id !== target.id))
    .map(w => ({ w, s: (w.s.length === target.s.length ? 2 : 0) + (w.pos === target.pos ? 1 : 0) + Math.random() }))
    .sort((a, b) => b.s - a.s);
  const out: Word[] = [];
  for (const { w } of scored) {
    const k = key(w);
    if (!k || seen.has(k) || seen.has(w.s)) continue;
    seen.add(k); seen.add(w.s); out.push(w);
    if (out.length >= n) break;
  }
  return out;
}

function choice(instr: string, prompt: Display | undefined, correct: Display, wrong: Display[], extra: Partial<Exercise> = {}): Exercise {
  const opts = shuffle([correct, ...wrong]);
  return { id: nid('c'), kind: 'choice', instr, prompt, options: opts, answer: opts.indexOf(correct), ...extra } as Exercise;
}

/** Pinyin distractors by changing tones of one or more syllables. */
function pinyinVariants(py: string, n = 3) {
  const syl = splitSyllables(py.split(/[|,]/)[0]);
  const out = new Set<string>();
  for (let tries = 0; out.size < n && tries < 40; tries++) {
    const v = syl.map(s => {
      if (Math.random() < 0.6 || syl.length === 1) { const base = stripTones(s); const t = toneOf(s); let nt = 1 + Math.floor(Math.random() * 4); if (nt === t) nt = (nt % 4) + 1; return markSyllable(base, nt); }
      return s;
    }).join('');
    if (v !== syl.join('')) out.add(v);
  }
  return [...out];
}

/** Greedy max-match segmentation into known words (for ordering exercises). */
export function segment(text: string, known: Set<string>, maxLen = 4) {
  const out: string[] = [];
  for (let i = 0; i < text.length;) {
    let len = Math.min(maxLen, text.length - i);
    while (len > 1 && !known.has(text.slice(i, i + len))) len--;
    out.push(text.slice(i, i + len)); i += len;
  }
  return out;
}
function orderPieces(zh: string, known: Set<string>) {
  const core = zh.replace(/[，。！？、,.!?；：“”"…\s]/g, '');
  let segs = segment(core, known);
  // merge single characters into neighbours until 3..7 pieces
  while (segs.length > 7) {
    let k = 0, best = Infinity;
    for (let i = 0; i < segs.length - 1; i++) { const l = segs[i].length + segs[i + 1].length; if (l < best) { best = l; k = i; } }
    segs = [...segs.slice(0, k), segs[k] + segs[k + 1], ...segs.slice(k + 2)];
  }
  if (segs.length < 3) return null;
  let shuffled = shuffle(segs); let tries = 0;
  while (shuffled.join('') === core && tries++ < 5) shuffled = shuffle(segs);
  return { pieces: shuffled, answer: core };
}

export interface VocabOpts { sentences?: Record<string, Sentence>; known?: Set<string>; types?: string[]; speak?: boolean }

/** Exercises for a set of words. Each word gets 1-2 exercises of varied types. */
export function vocabExercises(words: Word[], pool: Word[], opts: VocabOpts = {}): Exercise[] {
  const types = opts.types || ['meaning', 'hanzi', 'listen', 'pinyin', 'type', 'cloze', 'order', 'write'];
  const out: Exercise[] = [];
  for (const w of words) {
    const tag = { word: w.id };
    const avail = types.filter(t => {
      if (t === 'cloze' || t === 'order') return !!(opts.sentences && w.ex.some(id => opts.sentences![id]));
      if (t === 'write') return w.s.length <= 2 && [...w.s].every(isHan);
      return true;
    });
    for (const t of pick(avail, 2)) {
      const d = distractors(w, pool);
      if (d.length < 3) continue;
      switch (t) {
        case 'meaning':
          out.push(choice('Chọn nghĩa đúng của từ', { zh: w.s, py: w.py, big: true }, { text: viShort(w) }, d.map(x => ({ text: viShort(x) })), { tag, audio: w.s }));
          break;
        case 'hanzi':
          out.push(choice('Chọn từ tiếng Trung có nghĩa', { text: viShort(w), note: w.hv ? `Hán Việt: ${w.hv}` : undefined }, { zh: w.s }, d.map(x => ({ zh: x.s })), { tag }));
          break;
        case 'listen':
          out.push(choice('Nghe và chọn từ bạn nghe được', undefined, { zh: w.s, py: w.py }, d.map(x => ({ zh: x.s, py: x.py })), { tag, audio: w.s }));
          break;
        case 'pinyin': {
          const v = pinyinVariants(w.py);
          if (v.length >= 3) out.push(choice('Chọn phiên âm (pinyin) đúng', { zh: w.s, big: true, noPy: true }, { text: w.py.split('|')[0] }, v.map(x => ({ text: x })), { tag }));
          break;
        }
        case 'type':
          out.push({ id: nid('t'), kind: 'typePinyin', instr: 'Gõ pinyin của từ (có thể gõ số thanh: ni3hao3)', zh: w.s, answer: w.py.split('|')[0], vi: viShort(w), tag });
          break;
        case 'cloze': {
          const sid = w.ex.find(id => opts.sentences![id]?.zh.includes(w.s));
          const s = sid != null ? opts.sentences![sid] : undefined;
          if (!s) break;
          out.push(choice('Chọn từ thích hợp điền vào chỗ trống', { zh: s.zh.replace(w.s, '＿＿'), text: s.vi || s.en, note: s.vi ? undefined : '(dịch tiếng Anh)' }, { zh: w.s }, d.map(x => ({ zh: x.s })), { tag }));
          break;
        }
        case 'order': {
          const s = w.ex.map(id => opts.sentences![id]).find(Boolean);
          const o = s && orderPieces(s.zh, opts.known || new Set(pool.map(x => x.s)));
          if (s && o) out.push({ id: nid('o'), kind: 'order', instr: 'Sắp xếp thành câu đúng', pieces: o.pieces, answer: o.answer, vi: s.vi || s.en, tag });
          break;
        }
        case 'write':
          out.push({ id: nid('w'), kind: 'write', instr: 'Viết chữ Hán theo đúng thứ tự nét', char: [...w.s][0], py: w.py, vi: viShort(w), tag });
          break;
      }
    }
    if (opts.speak) out.push({ id: nid('s'), kind: 'speak', instr: 'Đọc to từ này', zh: w.s, vi: viShort(w), tag });
  }
  return out;
}

export function grammarExercises(points: GrammarPoint[], max = 99): Exercise[] {
  const out: Exercise[] = [];
  for (const g of points) {
    const tag = { grammar: `${g.level}-${g.no}` };
    for (const e of g.exercises) {
      const base = { id: nid('g'), tag, section: g.title };
      if (e.type === 'mcq') {
        const opts = e.options.map(o => ({ zh: o }));
        const order = shuffle(opts.map((_, i) => i));
        out.push({ ...base, kind: 'choice', instr: 'Chọn đáp án đúng', prompt: { zh: e.q, text: e.vi }, options: order.map(i => opts[i]), answer: order.indexOf(e.answer), explain: e.explain });
      } else if (e.type === 'fill') out.push({ ...base, kind: 'fill', instr: 'Điền vào chỗ trống', q: e.q, vi: e.vi, answer: e.answer, explain: e.explain });
      else if (e.type === 'order') out.push({ ...base, kind: 'order', instr: 'Sắp xếp thành câu đúng', pieces: shuffle(e.words), answer: e.answer.replace(/[，。！？、,.!?\s]/g, ''), vi: e.vi, explain: e.explain });
      else if (e.type === 'judge') out.push({ ...base, kind: 'judge', instr: 'Câu sau đúng hay sai ngữ pháp?', q: e.q, answer: e.answer, explain: e.explain });
    }
  }
  return pick(out, max);
}

export function readingExercises(r: Reading, audioOnly = false): Exercise[] {
  return r.questions.map(q => {
    const order = shuffle(q.options.map((_, i) => i));
    return {
      id: nid('r'), kind: 'choice', instr: audioOnly ? 'Nghe đoạn hội thoại/bài nói và trả lời' : 'Đọc và trả lời câu hỏi', tag: { reading: r.id },
      context: { title: r.titleZh, lines: r.lines.map(l => ({ sp: l.sp, zh: l.zh })), audioOnly },
      prompt: { zh: q.q, text: q.vi }, options: order.map(i => ({ zh: q.options[i] })), answer: order.indexOf(q.answer),
    } as Exercise;
  });
}

/** Listening: hear a sentence, choose its meaning. */
export function listeningSentenceExercises(ids: number[], sentences: Record<string, Sentence>, n: number): Exercise[] {
  const withTr = ids.map(id => ({ id, s: sentences[id] })).filter(x => x.s && (x.s.vi || x.s.en));
  const chosen = pick(withTr, n);
  return chosen.map(({ s }) => {
    const others = pick(withTr.filter(x => x.s !== s), 3).map(x => ({ text: x.s.vi || x.s.en }));
    return choice('Nghe câu và chọn nghĩa đúng', undefined, { text: s.vi || s.en }, others, { audio: s.zh, explain: `${s.zh}` });
  });
}

/** Sentence ordering from the sentence pool. */
export function orderSentenceExercises(ids: number[], sentences: Record<string, Sentence>, known: Set<string>, n: number): Exercise[] {
  const out: Exercise[] = [];
  for (const id of shuffle(ids)) {
    const s = sentences[id]; if (!s) continue;
    const o = orderPieces(s.zh, known);
    if (o) out.push({ id: nid('o'), kind: 'order', instr: 'Sắp xếp thành câu đúng', pieces: o.pieces, answer: o.answer, vi: s.vi || s.en });
    if (out.length >= n) break;
  }
  return out;
}

export function isCorrect(ex: Exercise, ans: unknown): boolean {
  switch (ex.kind) {
    case 'choice': return ans === ex.answer;
    case 'judge': return ans === ex.answer;
    case 'fill': { const a = String(ans ?? '').replace(/\s/g, ''); return ex.answer.some(x => x.replace(/\s/g, '') === a); }
    case 'order': return String(ans ?? '') === ex.answer;
    case 'typePinyin': return ans === true;
    case 'write': return ans === true;
    case 'speak': return ans === true;
    case 'dictation': return ans === true;
  }
}

/** Dictation: hear a sentence/word and type it (Chinese characters or pinyin accepted). */
export function dictationExercises(items: { zh: string; py?: string[]; vi?: string }[], n: number): Exercise[] {
  return pick(items, n).map(it => ({ id: nid('d'), kind: 'dictation', instr: 'Nghe và viết lại (gõ chữ Hán hoặc pinyin)', zh: it.zh, py: it.py, vi: it.vi }) as Exercise);
}

/** Shadowing: listen then repeat a sentence aloud. */
export function shadowExercises(items: { zh: string; vi?: string }[], n: number): Exercise[] {
  return pick(items, n).map(it => ({ id: nid('sh'), kind: 'speak', instr: 'Nghe mẫu rồi đọc lại (nói nhại)', zh: it.zh, vi: it.vi }) as Exercise);
}

/** Tone drills: hear a syllable, pick its tone. syllables = { "ma1": "妈", ... } */
export function toneExercises(syllables: Record<string, string>, n: number, bases?: string[]): Exercise[] {
  const byBase = new Map<string, Record<number, string>>();
  for (const [k, ch] of Object.entries(syllables)) { const base = k.slice(0, -1), t = Number(k.slice(-1)); if (t > 4) continue; if (bases && !bases.includes(base)) continue; if (!byBase.has(base)) byBase.set(base, {}); byBase.get(base)![t] = ch; }
  const cands = [...byBase.entries()].filter(([, m]) => Object.keys(m).length >= 3);
  const out: Exercise[] = [];
  for (const [base, m] of pick(cands, n)) {
    const tones = Object.keys(m).map(Number); const t = tones[Math.floor(Math.random() * tones.length)];
    const options = [1, 2, 3, 4].map(x => ({ text: markSyllable(base.replace('v', 'ü'), x) }));
    out.push({ id: nid('tone'), kind: 'choice', instr: 'Nghe và chọn thanh điệu đúng', audio: m[t], options, answer: t - 1, explain: `${m[t]} đọc là ${markSyllable(base.replace('v', 'ü'), t)}` });
  }
  return out;
}

// ---------- Extra exercise types (HSK-style formats) ----------
const sentList = (ids: number[], sentences: Record<string, Sentence>) =>
  [...new Set(ids)].map(id => ({ id, s: sentences[id] })).filter((x): x is { id: number; s: Sentence } => !!x.s?.vi);
/** Distractor sentences of similar length (so length doesn't give the answer away). */
function similarSentences(target: Sentence, all: { s: Sentence }[], n = 3) {
  const others = shuffle(all.filter(x => x.s.zh !== target.zh && x.s.vi !== target.vi));
  others.sort((a, b) => Math.abs(a.s.zh.length - target.zh.length) - Math.abs(b.s.zh.length - target.zh.length));
  return others.slice(0, n).map(x => x.s);
}

/** Hán Việt: choose the Sino-Vietnamese reading of a word — links new words to Vietnamese vocabulary. */
export function hanVietExercises(words: Word[], pool: Word[], n: number): Exercise[] {
  const ok = (w: Word) => !!w.hv && [...w.s].every(isHan) && w.hv.split(' ').length === [...w.s].length;
  return pick(words.filter(ok), n).flatMap(w => {
    const d = distractors(w, pool.filter(ok), 3, x => x.hv);
    return d.length < 3 ? [] : [choice('Chọn âm Hán Việt của từ', { zh: w.s, py: w.py, big: true }, { text: w.hv }, d.map(x => ({ text: x.hv })), { tag: { word: w.id }, explain: `${w.s} — ${viShort(w)}` })];
  });
}

/** Reading: what does the marked word mean in this sentence? */
export function contextMeaningExercises(words: Word[], pool: Word[], sentences: Record<string, Sentence>, n: number): Exercise[] {
  const out: Exercise[] = [];
  for (const w of shuffle(words)) {
    const s = w.ex.map(id => sentences[id]).find(x => x?.zh.includes(w.s) && x.zh.length > w.s.length + 2);
    const d = distractors(w, pool);
    if (!s || d.length < 3) continue;
    out.push(choice('Từ trong 【 】 có nghĩa là gì?', { zh: s.zh.replace(w.s, `【${w.s}】`) }, { text: viShort(w) }, d.map(x => ({ text: viShort(x) })), { tag: { word: w.id }, explain: s.vi }));
    if (out.length >= n) break;
  }
  return out;
}

/** Listening true/false (HSK 1–2 style): does the sentence you hear match the Vietnamese statement? */
export function listenJudgeExercises(ids: number[], sentences: Record<string, Sentence>, n: number): Exercise[] {
  const all = sentList(ids, sentences);
  return pick(all, n).map(({ s }) => {
    const match = Math.random() < 0.5;
    const shown = match ? s.vi! : (similarSentences(s, all, 1)[0]?.vi ?? s.vi!);
    const answer = shown === s.vi ? 0 : 1;
    return { id: nid('lj'), kind: 'choice', instr: 'Nghe câu tiếng Trung. Nội dung có giống câu tiếng Việt dưới đây không?', audio: s.zh,
      prompt: { text: `“${shown}”` }, options: [{ text: '✔ Giống' }, { text: '✘ Không giống' }], answer, explain: `${s.zh} — ${s.vi}` } as Exercise;
  });
}

/** Vietnamese → Chinese: choose the Chinese sentence with the given meaning. */
export function translateChoiceExercises(ids: number[], sentences: Record<string, Sentence>, n: number): Exercise[] {
  const all = sentList(ids, sentences);
  return pick(all, n).flatMap(({ s }) => {
    const d = similarSentences(s, all);
    return d.length < 3 ? [] : [choice('Chọn câu tiếng Trung có nghĩa', { text: s.vi }, { zh: s.zh }, d.map(x => ({ zh: x.zh })), { explain: s.vi })];
  });
}

/** Reading: read a Chinese sentence, choose its meaning. */
export function readSentenceExercises(ids: number[], sentences: Record<string, Sentence>, n: number): Exercise[] {
  const all = sentList(ids, sentences);
  return pick(all, n).flatMap(({ s }) => {
    const d = similarSentences(s, all);
    return d.length < 3 ? [] : [choice('Đọc câu và chọn nghĩa đúng', { zh: s.zh }, { text: s.vi! }, d.map(x => ({ text: x.vi! })), { audio: s.zh })];
  });
}

/** Choose the right reply to a question, using question → answer turns of the dialogues. */
export function responseExercises(readings: Reading[], n: number, listening = false): Exercise[] {
  const pairs: { q: ReadingLine; a: ReadingLine; r: string }[] = [];
  for (const r of readings) if (r.type === 'dialogue') for (let i = 0; i + 1 < r.lines.length; i++) {
    const q = r.lines[i], a = r.lines[i + 1];
    if (/[？?]$/.test(q.zh) && a.sp !== q.sp && a.zh.length <= 40) pairs.push({ q, a, r: r.id });
  }
  return pick(pairs, n).flatMap(({ q, a, r }) => {
    const d = shuffle(pairs.filter(p => p.r !== r && p.a.zh !== a.zh)).slice(0, 3).map(p => ({ zh: p.a.zh }));
    if (d.length < 3) return [];
    return [choice(listening ? 'Nghe câu hỏi và chọn câu đáp lại phù hợp' : 'Chọn câu đáp lại phù hợp',
      listening ? undefined : { zh: q.zh, text: q.vi }, { zh: a.zh }, d, { audio: q.zh, explain: `${q.zh} — ${a.zh} (${a.vi})` })];
  });
}
