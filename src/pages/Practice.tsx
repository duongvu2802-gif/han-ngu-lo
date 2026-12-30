import { useMemo, useState } from 'react';
import { getChars, getGrammar, getReadings, getSentences, getWords, levelName, pick, shuffle, useData } from '../lib/data';
import { grammarExercises, orderSentenceExercises, vocabExercises, type Exercise } from '../lib/exercises';
import { addXp, recordBest, useProgress } from '../lib/store';
import { speak } from '../lib/speech';
import { Loading, SpeakButton, ZhText } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { QuizRunner } from '../components/Quiz';
import PronunciationTrainer, { MicPermission } from '../components/Pronunciation';
import { LevelPicker } from './Listening';
import type { Reading } from '../lib/types';

const MODES = [
  { k: 'pron-words', t: 'Phát âm từ vựng', d: 'Ghi âm từng từ, chấm điểm, chỉ ra lỗi thanh/âm', i: '🎤' },
  { k: 'shadow', t: 'Nói nhại câu (shadowing)', d: 'Nghe câu mẫu → đọc lại → so đường thanh điệu', i: '🔁' },
  { k: 'roleplay', t: 'Đóng vai hội thoại', d: 'Máy đọc vai A, bạn nói vai B', i: '🎭' },
  { k: 'write', t: 'Luyện viết chữ Hán', d: 'Viết theo thứ tự nét, có gợi ý khi sai', i: '✍️' },
  { k: 'type', t: 'Gõ pinyin', d: 'Nhìn chữ, gõ phiên âm có thanh điệu', i: '⌨️' },
  { k: 'translate', t: 'Dịch Việt → Trung', d: 'Ghép các mảnh thành câu tiếng Trung đúng', i: '🔀' },
] as const;
type Mode = typeof MODES[number]['k'];

export default function Practice() {
  const p = useProgress();
  const [lv, setLv] = useState(1);
  const [mode, setMode] = useState<Mode | null>(null);
  const [round, setRound] = useState(0);
  const { data } = useData(async () => ({ words: await getWords(lv), sent: await getSentences(lv), grammar: await getGrammar(lv), readings: await getReadings(lv), chars: (await getChars()).filter(c => c.lv === lv) }), [lv]);

  const quiz = useMemo<Exercise[]>(() => {
    if (!data || !mode) return [];
    const known = new Set(data.words.map(w => w.s));
    if (mode === 'write') return pick(data.chars, 10).map((c, i) => ({ id: `w${round}-${i}`, kind: 'write', instr: 'Viết chữ Hán theo đúng thứ tự nét', char: c.c, py: c.py.split(',')[0], vi: c.hv ? `Hán Việt: ${c.hv}` : undefined }));
    if (mode === 'type') return vocabExercises(pick(data.words, 12), data.words, { types: ['type'] }).slice(0, 12);
    if (mode === 'translate') {
      const withVi = data.sent.pool.filter(id => data.sent.sentences[id]?.vi);
      const rest = data.sent.pool.filter(id => !data.sent.sentences[id]?.vi);
      return shuffle([...orderSentenceExercises([...withVi, ...rest], data.sent.sentences, known, 6), ...grammarExercises(data.grammar, 40).filter(e => e.kind === 'order').slice(0, 4)]);
    }
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, mode, round]);

  const back = <button className="text-sm text-stone-500 mb-3" onClick={() => setMode(null)}>‹ Chọn bài thực hành khác</button>;
  if (mode && data) {
    const title = `${MODES.find(m => m.k === mode)!.t} · ${levelName(lv)}`;
    if (mode === 'pron-words') return <div>{back}<PronSeries title={title} items={pick(data.words, 10).map(w => ({ zh: w.s, vi: w.vi.slice(0, 2).join('; ') }))} id={`pron-words-${lv}`} /></div>;
    if (mode === 'shadow') {
      const items = pick(data.sent.pool.map(id => data.sent.sentences[id]).filter(s => s && s.zh.length <= (lv <= 2 ? 10 : 18)), 8).map(s => ({ zh: s.zh, py: s.py, vi: s.vi || s.en }));
      return <div>{back}<PronSeries title={title} items={items} id={`shadow-${lv}`} /></div>;
    }
    if (mode === 'roleplay') return <div>{back}<RolePlay readings={data.readings.filter(r => r.type === 'dialogue')} /></div>;
    return (
      <div>{back}
        <QuizRunner key={`${mode}-${round}`} exercises={quiz} mode="practice" passScore={0} title={title}
          onFinish={r => { addXp(5 + Math.round(r.score / 10)); recordBest('tests', `practice-${mode}-${lv}`, r.score); }}
          extraActions={() => <button className="btn btn-primary" onClick={() => setRound(x => x + 1)}>Bài mới ›</button>} />
      </div>
    );
  }
  return (
    <div>
      <PageTitle title="Thực hành" sub="Luyện nói có chấm điểm phát âm, đóng vai hội thoại, luyện viết, gõ pinyin và dịch câu — chọn cấp độ rồi chọn dạng bài." />
      <div className="mb-4"><LevelPicker lv={lv} setLv={setLv} /></div>
      <div className="mb-5"><MicPermission /></div>
      {!data ? <Loading /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MODES.map(m => (
            <button key={m.k} onClick={() => setMode(m.k)} className="card p-5 text-left hover:border-brand transition">
              <div className="text-3xl">{m.i}</div><div className="font-bold mt-2">{m.t}</div><div className="text-sm text-stone-500">{m.d}</div>
              {p.tests[`practice-${m.k}-${lv}`] !== undefined && <div className="text-xs text-emerald-700 mt-2">Điểm cao nhất: {p.tests[`practice-${m.k}-${lv}`]}</div>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A series of pronunciation items with averaged score. */
function PronSeries({ title, items, id }: { title: string; items: { zh: string; py?: string[]; vi?: string }[]; id: string }) {
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<Record<number, number>>({});
  const avg = Object.values(scores).length ? Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / Object.values(scores).length) : null;
  const done = i >= items.length;
  if (done) return (
    <div className="card p-8 text-center max-w-lg mx-auto pop">
      <div className="text-5xl">🎙️</div><div className="text-2xl font-bold mt-2">Điểm phát âm trung bình: {avg ?? '—'}</div>
      <div className="text-stone-600 mt-1">{Object.keys(scores).length}/{items.length} câu đã ghi âm</div>
      <button className="btn btn-primary mt-4" onClick={() => { setI(0); setScores({}); }}>Luyện lại</button>
    </div>
  );
  const it = items[i];
  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <div className="font-semibold text-stone-700">{title}</div>
        <div className="flex-1 h-2.5 bg-stone-200 rounded-full overflow-hidden"><div className="h-full bg-brand" style={{ width: `${(100 * i) / items.length}%` }} /></div>
        <div className="text-sm text-stone-500">{i + 1}/{items.length}</div>
      </div>
      <div className="card p-5 sm:p-7">
        <PronunciationTrainer key={i} text={it.zh} py={it.py} vi={it.vi} onResult={r => setScores(s => ({ ...s, [i]: Math.max(s[i] || 0, r.score) }))} />
        <div className="flex justify-between mt-5">
          <button className="btn btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>‹ Trước</button>
          <button className="btn btn-primary" onClick={() => { const n = i + 1; setI(n); if (n >= items.length) { const v = Object.values({ ...scores }); if (v.length) { const a = Math.round(v.reduce((x, y) => x + y, 0) / v.length); recordBest('tests', id, a); addXp(5 + Math.round(a / 10)); } } }}>{i + 1 >= items.length ? 'Xem kết quả' : 'Tiếp ›'}</button>
        </div>
      </div>
    </div>
  );
}

/** Role-play: the computer speaks one role, the learner speaks the other with pronunciation scoring. */
function RolePlay({ readings }: { readings: Reading[] }) {
  const [r, setR] = useState<Reading | null>(null);
  const [role, setRole] = useState<string>('');
  const [step, setStep] = useState(0);
  const [hide, setHide] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  if (!readings.length) return <div className="card p-6 text-stone-500">Chưa có hội thoại cho cấp này — hãy chọn cấp khác.</div>;
  if (!r) return (
    <div className="grid sm:grid-cols-2 gap-3">
      {readings.map(x => {
        const sps = [...new Set(x.lines.map(l => l.sp).filter(Boolean))] as string[];
        return (
          <div key={x.id} className="card p-4">
            <div className="han text-xl">{x.titleZh}</div><div className="text-stone-600 mb-3">{x.title}</div>
            <div className="flex gap-2 flex-wrap">{sps.map(sp => <button key={sp} className="btn btn-soft !py-1.5" onClick={() => { setR(x); setRole(sp); setStep(0); setScores([]); }}>Tôi đóng vai {sp}</button>)}</div>
          </div>
        );
      })}
    </div>
  );
  const line = r.lines[step];
  const mine = line?.sp === role;
  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-3">
        <button className="text-sm text-stone-500" onClick={() => setR(null)}>‹ Đổi hội thoại</button>
        <div className="flex-1 han font-semibold">{r.titleZh}</div>
        <label className="text-sm flex items-center gap-1"><input type="checkbox" checked={hide} onChange={e => setHide(e.target.checked)} /> Ẩn lời thoại của tôi</label>
      </div>
      <div className="card p-4 space-y-2 mb-4 max-h-80 overflow-auto">
        {r.lines.slice(0, step).map((l, k) => (
          <div key={k} className={`flex ${l.sp === role ? 'justify-end' : ''}`}>
            <div className={`rounded-2xl px-3 py-2 max-w-[85%] ${l.sp === role ? 'bg-brand-soft' : 'bg-stone-100'}`}><b className="text-xs text-stone-500">{l.sp}</b><div className="han text-lg">{l.zh}</div><div className="text-xs text-stone-500">{l.vi}</div></div>
          </div>
        ))}
      </div>
      {line ? (
        <div className="card p-5">
          {mine ? (
            <>
              <div className="text-sm font-semibold text-brand mb-2">Đến lượt bạn ({role}) — {line.vi}</div>
              {hide ? <div className="text-center text-stone-400 mb-2">(Lời thoại đang ẩn — hãy tự nói theo nghĩa ở trên)</div> : null}
              <PronunciationTrainer key={step} text={line.zh} py={line.py} compact={hide} onResult={res => setScores(s => [...s, res.score])} />
              {!hide || <div />}
              <div className="flex justify-end mt-3"><button className="btn btn-primary" onClick={() => setStep(step + 1)}>Tiếp ›</button></div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <SpeakButton text={line.zh} />
              <div className="flex-1"><b className="text-xs text-stone-500">{line.sp}</b><ZhText text={line.zh} py={line.py} size="text-xl" /><div className="text-sm text-stone-500">{line.vi}</div></div>
              <button className="btn btn-primary" onClick={() => { setStep(step + 1); const nx = r.lines[step + 1]; if (nx && nx.sp !== role) setTimeout(() => speak(nx.zh), 300); }}>Tiếp ›</button>
            </div>
          )}
        </div>
      ) : (
        <div className="card p-6 text-center">
          <div className="text-4xl">🎭</div><div className="text-xl font-bold mt-2">Hoàn thành hội thoại!</div>
          {scores.length > 0 && <div className="text-stone-600">Điểm phát âm trung bình: <b>{Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}</b></div>}
          <div className="flex justify-center gap-2 mt-4"><button className="btn btn-ghost" onClick={() => { setStep(0); setScores([]); }}>Làm lại</button><button className="btn btn-primary" onClick={() => setRole(role === r.lines[0].sp ? (r.lines.find(l => l.sp !== role)?.sp || role) : r.lines[0].sp!)}>Đổi vai</button></div>
        </div>
      )}
    </div>
  );
}
