import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isCorrect, type Display, type Exercise } from '../lib/exercises';
import { normPinyin, samePinyin, splitSyllables, stripTones } from '../lib/pinyin';
import { levenshtein, speak } from '../lib/speech';
import { recordMistakes, undoMistake, update, useProgress } from '../lib/store';
import PronunciationTrainer from './Pronunciation';
import { HanziBox, Pinyin, SpeakButton, ZhText } from './Han';

type Answer = unknown;
export interface QuizResult { score: number; correct: number; total: number; wrong: Exercise[]; answers: Record<string, Answer>; secs: number; firstTry: Record<string, boolean> }

/** Runs a list of exercises. practice = instant feedback + retry wrong ones; test = answer all, then grade. */
export function QuizRunner({ exercises, mode = 'practice', timeLimit, title, passScore = 80, onFinish, extraActions, resultBelow, trackMistakes = true, source }: {
  exercises: Exercise[]; mode?: 'practice' | 'test'; timeLimit?: number; title?: string; passScore?: number;
  /** Keep the wrong-answer notebook up to date with these answers (default on). */
  trackMistakes?: boolean;
  /** Where these questions come from, as shown in the notebook (defaults to the title). */
  source?: string;
  onFinish?: (r: QuizResult) => void; extraActions?: (r: QuizResult) => ReactNode;
  /** Extra content shown under the result card (e.g. score history). */
  resultBelow?: (r: QuizResult) => ReactNode;
}) {
  const [queue, setQueue] = useState<Exercise[]>(exercises);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<Answer>(undefined);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [firstTry, setFirstTry] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [left, setLeft] = useState(timeLimit || 0);
  const requeued = useRef(new Set<string>());
  const startedAt = useRef(Date.now());
  const ex = queue[pos];

  useEffect(() => { setQueue(exercises); setPos(0); setAnswer(undefined); setChecked(false); setAnswers({}); setFirstTry({}); setResult(null); setLeft(timeLimit || 0); requeued.current.clear(); startedAt.current = Date.now(); }, [exercises, timeLimit]);

  const finish = (fa: Record<string, boolean>, ans: Record<string, Answer>) => {
    const scored = exercises.filter(e => fa[e.id] !== undefined);
    const correct = scored.filter(e => fa[e.id]).length;
    const total = scored.length || 1;
    const r: QuizResult = { score: Math.round((100 * correct) / total), correct, total: scored.length, wrong: exercises.filter(e => fa[e.id] === false), answers: ans, secs: Math.round((Date.now() - startedAt.current) / 1000), firstTry: fa };
    // Tests record the notebook at the end (recording live would reveal right/wrong through the nav badge).
    if (trackMistakes && mode === 'test') recordMistakes(scored.filter(e => e.id in ans).map(e => ({ ex: e, ok: fa[e.id] })), source || title || 'Kiểm tra', window.location.hash.slice(1) || '/');
    setResult(r); onFinish?.(r);
  };

  // countdown for tests
  useEffect(() => {
    if (!timeLimit || result) return;
    const t = setInterval(() => setLeft(l => {
      if (l <= 1) { clearInterval(t); const fa = { ...firstTry }; exercises.forEach(e => { if (fa[e.id] === undefined) fa[e.id] = false; }); finish(fa, answers); return 0; }
      return l - 1;
    }), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLimit, result, firstTry, answers]);

  if (result) return <>
    <ResultView result={result} passScore={passScore} mode={mode} onRetry={() => { setQueue(exercises.slice()); setPos(0); setAnswer(undefined); setChecked(false); setAnswers({}); setFirstTry({}); setResult(null); setLeft(timeLimit || 0); requeued.current.clear(); startedAt.current = Date.now(); }} extra={extraActions?.(result)} />
    {resultBelow?.(result)}
  </>;
  if (!ex) return <div className="card p-6 text-stone-500">Chưa có bài tập cho phần này.</div>;

  const graded = (a: Answer) => (a === null ? null : isCorrect(ex, a));
  const submit = (a: Answer = answer) => {
    if (a === undefined) return;
    const ok = graded(a);
    const nextAns = { ...answers, [ex.id]: a };
    const fa = { ...firstTry };
    if (fa[ex.id] === undefined && ok !== null) {
      fa[ex.id] = ok;
      // Practice: record at once, so leaving half-way does not lose the mistakes.
      if (trackMistakes && mode === 'practice') recordMistakes([{ ex, ok }], source || title || 'Luyện tập', window.location.hash.slice(1) || '/');
    }
    setAnswers(nextAns); setFirstTry(fa);
    if (mode === 'test') { advance(fa, nextAns); return; }
    setAnswer(a); setChecked(true);
  };
  const advance = (fa = firstTry, ans = answers) => {
    let q = queue;
    if (mode === 'practice' && checked && graded(answer) === false && !requeued.current.has(ex.id)) {
      requeued.current.add(ex.id); q = [...queue, { ...ex }]; setQueue(q);
    }
    if (pos + 1 >= q.length) { finish(fa, ans); return; }
    setPos(pos + 1); setAnswer(undefined); setChecked(false);
  };
  const ok = checked ? graded(answer) : undefined;
  const autoSubmit = ex.kind === 'choice' || ex.kind === 'judge' || ex.kind === 'typePinyin' || ex.kind === 'dictation' || ex.kind === 'write' || ex.kind === 'speak';

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-4">
        {title && <div className="font-semibold text-stone-700 truncate">{title}</div>}
        <div className="flex-1 h-2.5 bg-stone-200 rounded-full overflow-hidden"><div className="h-full bg-brand transition-all" style={{ width: `${(100 * pos) / queue.length}%` }} /></div>
        <div className="text-sm text-stone-500 tabular-nums">{pos + 1}/{queue.length}</div>
        <PinyinToggle />
        {timeLimit ? <div className={`chip tabular-nums ${left < 60 ? 'bg-red-100 text-red-700' : 'bg-stone-100 text-stone-700'}`}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div> : null}
      </div>
      <div key={ex.id + pos} className="card p-5 sm:p-7 pop">
        {ex.section && <div className="text-xs text-stone-400 mb-1">{ex.section}</div>}
        <div className="text-sm font-semibold text-brand mb-4">{ex.instr}</div>
        <ExerciseView ex={ex} answer={answer} setAnswer={a => { if (checked) return; setAnswer(a); if (autoSubmit && (mode === 'practice' || ex.kind !== 'choice')) submit(a); }} checked={checked} />
        {mode === 'test' && ex.kind === 'choice' && (
          <div className="mt-5 flex justify-end"><button className="btn btn-primary" disabled={answer === undefined} onClick={() => submit()}>Câu tiếp ›</button></div>
        )}
        {!checked && !autoSubmit && (
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn btn-primary" disabled={answer === undefined || answer === ''} onClick={() => submit()}>{mode === 'test' ? 'Câu tiếp ›' : 'Kiểm tra'}</button>
          </div>
        )}
        {checked && <Feedback ex={ex} ok={ok} onNext={() => advance()} onOverride={ex.kind === 'order' && ok === false ? () => { const fa = { ...firstTry, [ex.id]: true }; setFirstTry(fa); setAnswer(ex.answer); if (trackMistakes) undoMistake(ex); } : undefined} />}
      </div>
    </div>
  );
}

function Feedback({ ex, ok, onNext, onOverride }: { ex: Exercise; ok: boolean | null | undefined; onNext: () => void; onOverride?: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const correctText = ex.kind === 'dictation' ? ex.zh : ex.kind === 'fill' ? ex.answer.join(' / ') : ex.kind === 'order' ? ex.answer : ex.kind === 'typePinyin' ? ex.answer : ex.kind === 'judge' ? (ex.answer ? 'Câu ĐÚNG' : 'Câu SAI') : null;
  const explain = 'explain' in ex ? ex.explain : undefined;
  return (
    <div className={`mt-5 rounded-xl p-4 ${ok === null ? 'bg-stone-100' : ok ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
      <div className="flex items-start gap-3">
        <div className="text-2xl">{ok === null ? '⏭' : ok ? '🎉' : '💡'}</div>
        <div className="flex-1 min-w-0">
          <div className={`font-bold ${ok ? 'text-green-700' : ok === null ? 'text-stone-600' : 'text-red-700'}`}>{ok === null ? 'Đã bỏ qua' : ok ? 'Chính xác!' : 'Chưa đúng'}</div>
          {!ok && correctText && <div className="mt-1">Đáp án: <span className="han text-lg font-semibold">{correctText}</span></div>}
          {explain && <div className="text-sm text-stone-700 mt-1">{explain}</div>}
          {'vi' in ex && ex.vi && ex.kind !== 'typePinyin' && <div className="text-sm text-stone-500 mt-1">Nghĩa: {ex.vi}</div>}
          {onOverride && <button className="text-xs text-stone-500 underline mt-1" onClick={onOverride}>Câu của tôi cũng đúng ngữ pháp (có thể có nhiều thứ tự đúng)</button>}
        </div>
        <button ref={ref} className="btn btn-primary shrink-0" onClick={onNext}>Tiếp ›</button>
      </div>
    </div>
  );
}

function ResultView({ result, passScore, mode, onRetry, extra }: { result: QuizResult; passScore: number; mode: string; onRetry: () => void; extra?: ReactNode }) {
  const pass = result.score >= passScore;
  const graded = passScore > 0;
  return (
    <div className="max-w-2xl mx-auto card p-6 sm:p-8 text-center pop">
      <div className="text-5xl mb-2">{!graded ? (result.score >= 80 ? '🌟' : '💪') : pass ? '🏆' : '📚'}</div>
      <div className="text-4xl font-bold tabular-nums">{result.score}<span className="text-xl text-stone-400">/100</span></div>
      <div className="text-stone-600 mt-1">Đúng {result.correct}/{result.total} câu{graded ? <> · {pass ? <b className="text-green-700">Đạt</b> : <b className="text-red-700">Chưa đạt (cần {passScore})</b>}</> : result.score >= 80 ? ' · Rất tốt!' : ' · Hãy luyện thêm nhé'}</div>
      <div className="flex flex-wrap gap-2 justify-center mt-6">
        <button className="btn btn-ghost" onClick={onRetry}>↻ Làm lại</button>
        {extra}
      </div>
      {mode === 'test' && result.wrong.length > 0 && (
        <div className="text-left mt-8">
          <div className="font-semibold mb-2">Xem lại các câu sai ({result.wrong.length})</div>
          <div className="space-y-2 max-h-[28rem] overflow-auto pr-1">
            {result.wrong.map(e => <ReviewItem key={e.id} ex={e} given={result.answers[e.id]} />)}
          </div>
        </div>
      )}
    </div>
  );
}

function disp(d?: Display) { return d ? [d.zh, d.text].filter(Boolean).join(' — ') : ''; }
function ReviewItem({ ex, given }: { ex: Exercise; given: unknown }) {
  let q = '', right = '', yours = '';
  switch (ex.kind) {
    case 'choice': q = disp(ex.prompt) || (ex.audio ? `🔊 ${ex.audio}` : ''); right = disp(ex.options[ex.answer]); yours = typeof given === 'number' ? disp(ex.options[given]) : '—'; break;
    case 'fill': q = ex.q; right = ex.answer.join(' / '); yours = String(given ?? '—'); break;
    case 'order': q = ex.vi || ''; right = ex.answer; yours = String(given ?? '—'); break;
    case 'judge': q = ex.q; right = ex.answer ? 'Đúng' : 'Sai'; yours = given === undefined ? '—' : given ? 'Đúng' : 'Sai'; break;
    case 'typePinyin': q = ex.zh; right = ex.answer; break;
    case 'write': q = ex.char; right = ex.py; break;
    case 'speak': q = ex.zh; break;
    case 'dictation': q = '🔊'; right = ex.zh; break;
  }
  return (
    <div className="border border-stone-200 rounded-xl p-3 text-sm">
      <div className="han text-base">{q}</div>
      {yours && <div className="text-red-700">Bạn chọn: {yours}</div>}
      <div className="text-green-700">Đáp án: <span className="han">{right}</span></div>
      {'explain' in ex && ex.explain && <div className="text-stone-500">{ex.explain}</div>}
    </div>
  );
}

function DisplayView({ d, big }: { d: Display; big?: boolean }) {
  return (
    <div>
      {d.zh && <div className={big || d.big ? 'text-center' : ''}><ZhText text={d.zh} size={big || d.big ? 'text-5xl' : 'text-2xl'} forcePinyin={d.noPy ? false : undefined} /></div>}
      {d.py && !d.zh && <Pinyin py={d.py} />}
      {d.text && <div className={`${d.zh ? 'text-stone-500 text-sm mt-1' : 'text-lg font-medium'}`}>{d.text}</div>}
      {d.note && <div className="text-xs text-stone-400 mt-1">{d.note}</div>}
    </div>
  );
}

export function ExerciseView({ ex, answer, setAnswer, checked }: { ex: Exercise; answer: unknown; setAnswer: (a: unknown) => void; checked: boolean }) {
  switch (ex.kind) {
    case 'choice': return <ChoiceView ex={ex} answer={answer as number} setAnswer={setAnswer} checked={checked} />;
    case 'judge': return (
      <div>
        <div className="text-center mb-5"><ZhText text={ex.q} size="text-3xl" /></div>
        <div className="grid grid-cols-2 gap-3">
          {[true, false].map(v => (
            <button key={String(v)} disabled={checked} onClick={() => setAnswer(v)}
              className={`opt text-center font-semibold ${checked && v === ex.answer ? 'correct' : checked && answer === v ? 'wrong' : answer === v ? 'selected' : ''}`}>{v ? '✓ Đúng' : '✗ Sai'}</button>
          ))}
        </div>
      </div>
    );
    case 'fill': return <FillView ex={ex} answer={answer as string} setAnswer={setAnswer} checked={checked} />;
    case 'order': return <OrderView key={ex.id} ex={ex} setAnswer={setAnswer} checked={checked} />;
    case 'typePinyin': return <TypePinyinView key={ex.id} ex={ex} setAnswer={setAnswer} checked={checked} />;
    case 'write': return <WriteView ex={ex} setAnswer={setAnswer} checked={checked} />;
    case 'speak': return <SpeakView ex={ex} setAnswer={setAnswer} checked={checked} />;
    case 'dictation': return <DictationView key={ex.id} ex={ex} setAnswer={setAnswer} checked={checked} />;
  }
}

function ChoiceView({ ex, answer, setAnswer, checked }: { ex: Extract<Exercise, { kind: 'choice' }>; answer: number; setAnswer: (a: unknown) => void; checked: boolean }) {
  const audioOnlyPrompt = ex.audio && !ex.prompt;
  useEffect(() => { if (audioOnlyPrompt) setTimeout(() => speak(ex.audio!), 250); }, [ex.id, ex.audio, audioOnlyPrompt]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { const n = Number(e.key); if (!checked && n >= 1 && n <= ex.options.length && !(e.target instanceof HTMLInputElement)) setAnswer(n - 1); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [ex, checked, setAnswer]);
  const short = ex.options.every(o => (o.zh?.length || 0) + (o.text?.length || 0) < 14);
  const showPy = useProgress().settings.showPinyin;
  return (
    <div>
      {ex.context && <ContextView ctx={ex.context} />}
      {audioOnlyPrompt && <div className="flex justify-center mb-5"><SpeakButton text={ex.audio!} size="lg" /></div>}
      {ex.prompt && (
        <div className="mb-5 flex items-center justify-center gap-3">
          <div className="flex-1"><DisplayView d={ex.prompt} /></div>
          {ex.audio && <SpeakButton text={ex.audio} />}
        </div>
      )}
      <div className={`grid gap-2.5 ${short ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {ex.options.map((o, i) => (
          <button key={i} disabled={checked} onClick={() => setAnswer(i)}
            className={`opt flex items-center gap-3 ${checked && i === ex.answer ? 'correct' : checked && answer === i ? 'wrong' : answer === i ? 'selected' : ''}`}>
            <span className="w-6 h-6 shrink-0 rounded-md bg-stone-100 text-stone-500 text-xs flex items-center justify-center">{i + 1}</span>
            <span className="min-w-0">
              {o.zh && <ZhText text={o.zh} py={pySyl(o.zh, o.py)} size="text-2xl" />}
              {o.py && checked && !showPy && <span className="ml-2 text-sm"><Pinyin py={o.py} /></span>}
              {o.text && <span className={o.zh ? 'block text-sm text-stone-500' : ''}>{o.text}</span>}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ContextView({ ctx }: { ctx: NonNullable<Exercise['context']> }) {
  const full = ctx.lines.map(l => l.zh).join('');
  const [reveal, setReveal] = useState(!ctx.audioOnly);
  return (
    <div className="mb-5 rounded-xl bg-amber-50/70 border border-amber-200 p-4">
      <div className="flex items-center gap-2 mb-2">
        {ctx.title && <div className="han font-semibold text-lg flex-1">{ctx.title}</div>}
        <SpeakButton text={full} size="sm" />
        {ctx.audioOnly && <button className="text-xs underline text-stone-500" onClick={() => setReveal(r => !r)}>{reveal ? 'Ẩn bài' : 'Xem bài'}</button>}
      </div>
      {reveal ? (
        <div className="max-h-72 overflow-auto space-y-1 pr-1">
          {ctx.lines.map((l, i) => <div key={i} className="han text-lg leading-relaxed">{l.sp && <b className="text-brand mr-1">{l.sp}:</b>}{l.zh}</div>)}
        </div>
      ) : <div className="text-sm text-stone-500">Bấm loa để nghe (có thể nghe nhiều lần).</div>}
    </div>
  );
}

function FillView({ ex, answer, setAnswer, checked }: { ex: Extract<Exercise, { kind: 'fill' }>; answer: string; setAnswer: (a: unknown) => void; checked: boolean }) {
  const [before, after] = ex.q.split('___');
  const ok = checked && isCorrect(ex, answer);
  return (
    <div>
      <div className="han text-3xl leading-loose text-center">
        <ZhText text={before} size="text-3xl" />
        <input autoFocus disabled={checked} value={answer ?? ''} onChange={e => setAnswer(e.target.value)}
          className={`han text-3xl w-28 text-center border-b-4 outline-none bg-transparent mx-1 ${checked ? (ok ? 'border-green-500 text-green-700' : 'border-red-500 text-red-700') : 'border-brand'}`} />
        <ZhText text={after ?? ''} size="text-3xl" />
      </div>
      {ex.vi && <div className="text-center text-stone-500 mt-2">{ex.vi}</div>}
      <div className="text-center text-xs text-stone-400 mt-3">Gõ chữ Hán bằng bộ gõ tiếng Trung (pinyin) của máy, rồi nhấn Kiểm tra.</div>
    </div>
  );
}

function OrderView({ ex, setAnswer, checked }: { ex: Extract<Exercise, { kind: 'order' }>; setAnswer: (a: unknown) => void; checked: boolean }) {
  const [chosen, setChosen] = useState<number[]>([]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setAnswer(chosen.length === ex.pieces.length ? chosen.map(i => ex.pieces[i]).join('') : undefined); }, [chosen]);
  return (
    <div>
      {ex.vi && <div className="text-center text-stone-600 mb-4">“{ex.vi}”</div>}
      <div className="min-h-16 border-b-2 border-dashed border-stone-300 flex flex-wrap gap-2 justify-center items-end pb-3 mb-4">
        {chosen.map((pi, k) => (
          <button key={k} disabled={checked} onClick={() => setChosen(c => c.filter((_, j) => j !== k))} className="px-3 py-0.5 rounded-lg bg-brand-soft border border-red-200"><ZhText text={ex.pieces[pi]} /></button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        {ex.pieces.map((p, i) => (
          <button key={i} data-piece disabled={checked || chosen.includes(i)} onClick={() => setChosen(c => [...c, i])}
            className={`px-3 py-0.5 rounded-lg border ${chosen.includes(i) ? 'opacity-25 border-stone-200' : 'bg-white border-stone-300 hover:border-stone-500'}`}><ZhText text={p} /></button>
        ))}
      </div>
    </div>
  );
}

function TypePinyinView({ ex, setAnswer, checked }: { ex: Extract<Exercise, { kind: 'typePinyin' }>; setAnswer: (a: unknown) => void; checked: boolean }) {
  const [val, setVal] = useState('');
  const [hint, setHint] = useState('');
  const check = () => {
    if (!val.trim()) return;
    const alts = ex.answer.split('|');
    const ok = alts.some(a => samePinyin(a, val));
    if (!ok && alts.some(a => stripTones(normPinyin(a)) === stripTones(normPinyin(val)))) setHint('Đúng âm nhưng sai thanh điệu.');
    setAnswer(ok);
  };
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-3"><ZhText text={ex.zh} size="text-5xl" forcePinyin={false} /><SpeakButton text={ex.zh} /></div>
      {ex.vi && <div className="text-stone-500 mt-1">{ex.vi}</div>}
      <form className="mt-5 flex gap-2 max-w-sm mx-auto" onSubmit={e => { e.preventDefault(); check(); }}>
        <input autoFocus disabled={checked} value={val} onChange={e => setVal(e.target.value)} placeholder="vd: ni3hao3 hoặc nǐhǎo" className="input text-center text-lg" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        {!checked && <button className="btn btn-primary">Kiểm tra</button>}
      </form>
      {val && <div className="text-sm text-stone-500 mt-2">Xem trước: <b>{normPinyin(val)}</b></div>}
      {checked && hint && <div className="text-amber-700 text-sm mt-1">{hint}</div>}
    </div>
  );
}

function WriteView({ ex, setAnswer, checked }: { ex: Extract<Exercise, { kind: 'write' }>; setAnswer: (a: unknown) => void; checked: boolean }) {
  const [mistakes, setMistakes] = useState<number | null>(null);
  return (
    <div className="text-center">
      <div className="mb-3"><Pinyin py={ex.py} className="text-xl" /> {ex.vi && <span className="text-stone-500">— {ex.vi}</span>}</div>
      <HanziBox char={ex.char} size={240} mode="quiz" onQuizDone={m => { setMistakes(m); setAnswer(m <= 3); }} />
      {mistakes !== null && <div className="text-sm mt-2 text-stone-600">Số lỗi nét: {mistakes}</div>}
      {!checked && <div className="mt-3 flex justify-center gap-2"><button className="btn btn-ghost" onClick={() => setAnswer(null)}>Bỏ qua</button></div>}
    </div>
  );
}

function SpeakView({ ex, setAnswer, checked }: { ex: Extract<Exercise, { kind: 'speak' }>; setAnswer: (a: unknown) => void; checked: boolean }) {
  const [last, setLast] = useState<number | null>(null);
  return (
    <div>
      <PronunciationTrainer text={ex.zh} vi={ex.vi} onResult={r => { setLast(r.score); if (r.score >= 70 && !checked) setAnswer(true); }} />
      {!checked && (
        <div className="mt-3 flex justify-center gap-3 text-sm">
          {last !== null && last < 70 && <button className="btn btn-ghost" onClick={() => setAnswer(false)}>Tiếp tục (chưa đạt)</button>}
          <button className="text-stone-500 underline" onClick={() => setAnswer(null)}>Bỏ qua (không có micro)</button>
        </div>
      )}
    </div>
  );
}

function DictationView({ ex, setAnswer, checked }: { ex: Extract<Exercise, { kind: 'dictation' }>; setAnswer: (a: unknown) => void; checked: boolean }) {
  const [val, setVal] = useState('');
  const [res, setRes] = useState<{ pct: number } | null>(null);
  useEffect(() => { setTimeout(() => speak(ex.zh), 250); }, [ex.zh]);
  const check = () => {
    if (!val.trim()) return;
    const han = (s: string) => [...s].filter(c => /\p{Script=Han}/u.test(c));
    const target = han(ex.zh);
    let pct: number;
    if (han(val).length) pct = 1 - levenshtein(target, han(val)) / Math.max(target.length, han(val).length);
    else {
      // pinyin answer: compare syllables ignoring spaces; tones count
      const tp = (ex.py && ex.py.length ? ex.py.filter(Boolean) : []).join('');
      pct = tp ? 1 - levenshtein([...normPinyin(tp)], [...normPinyin(val)]) / Math.max(normPinyin(tp).length, normPinyin(val).length) : 0;
    }
    const p = Math.round(pct * 100);
    setRes({ pct: p }); setAnswer(p >= 85);
  };
  return (
    <div className="text-center">
      <div className="flex justify-center gap-3 mb-4">
        <SpeakButton text={ex.zh} size="lg" />
        <button className="btn btn-ghost self-center" onClick={() => speak(ex.zh, { rate: 0.6 })}>🐢 Nghe chậm</button>
      </div>
      <form className="flex gap-2 max-w-lg mx-auto" onSubmit={e => { e.preventDefault(); check(); }}>
        <input autoFocus disabled={checked} value={val} onChange={e => setVal(e.target.value)} placeholder="Gõ chữ Hán hoặc pinyin (vd: wo3 xi3huan1…)" className="input han text-lg" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        {!checked && <button className="btn btn-primary">Kiểm tra</button>}
      </form>
      {checked && res && (
        <div className="mt-4">
          <div className="text-sm text-stone-500">Độ chính xác: <b>{res.pct}%</b> (đạt từ 85%)</div>
          <div className="mt-2"><ZhText text={ex.zh} py={ex.py} size="text-2xl" forcePinyin /></div>
          {ex.vi && <div className="text-stone-500 text-sm">{ex.vi}</div>}
        </div>
      )}
    </div>
  );
}

/** Per-character pinyin from a word's stored reading, when it lines up with the characters. */
function pySyl(zh: string, py?: string) {
  if (!py) return undefined;
  const syl = splitSyllables(py.split(/[|,]/)[0].trim());
  return syl.length === [...zh].length ? syl : undefined;
}

/** Quick on/off switch for ruby pinyin inside a quiz (same setting as the Cá nhân page). */
function PinyinToggle() {
  const on = useProgress().settings.showPinyin;
  return (
    <button type="button" title={on ? 'Ẩn pinyin trên chữ Hán' : 'Hiện pinyin trên chữ Hán'} aria-pressed={on}
      onClick={() => update(d => { d.settings.showPinyin = !d.settings.showPinyin; })}
      className={`chip shrink-0 border ${on ? 'bg-brand-soft text-brand border-red-200' : 'bg-white text-stone-500 border-stone-300'}`}>拼 Pinyin {on ? 'bật' : 'tắt'}</button>
  );
}
