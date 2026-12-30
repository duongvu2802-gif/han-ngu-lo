import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getReadings, getSentences, getSyllables, getWords, LEVELS, levelName, pick, useData } from '../lib/data';
import { dictationExercises, listeningSentenceExercises, readingExercises, toneExercises, vocabExercises, type Exercise } from '../lib/exercises';
import { addXp, recordBest, useProgress } from '../lib/store';
import { Loading } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { QuizRunner } from '../components/Quiz';

const MODES = [
  { k: 'words', t: 'Nghe từ', d: 'Nghe một từ, chọn chữ Hán đúng', i: '👂' },
  { k: 'sentences', t: 'Nghe câu', d: 'Nghe câu, chọn nghĩa tiếng Việt', i: '🗣️' },
  { k: 'dictation', t: 'Nghe chép chính tả', d: 'Nghe và gõ lại bằng chữ Hán hoặc pinyin', i: '⌨️' },
  { k: 'dialogue', t: 'Nghe hội thoại / bài nói', d: 'Nghe cả bài (ẩn chữ) rồi trả lời câu hỏi', i: '🎧' },
  { k: 'tones', t: 'Phân biệt thanh điệu', d: 'Nghe âm tiết, chọn thanh 1–4', i: '🎵' },
] as const;
type Mode = typeof MODES[number]['k'];

export function LevelPicker({ lv, setLv }: { lv: number; setLv: (n: number) => void }) {
  return (
    <div className="flex gap-1.5 flex-wrap">
      {LEVELS.map(l => <button key={l} onClick={() => setLv(l)} className={`btn !py-1.5 !px-3 text-sm ${lv === l ? 'btn-primary' : 'btn-ghost'}`}>{levelName(l)}</button>)}
    </div>
  );
}

export default function Listening() {
  const p = useProgress();
  const [lv, setLv] = useState(1);
  const [mode, setMode] = useState<Mode | null>(null);
  const [readingId, setReadingId] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const { data } = useData(async () => ({ words: await getWords(lv), sent: await getSentences(lv), readings: await getReadings(lv), syl: await getSyllables() }), [lv]);

  const exercises = useMemo<Exercise[]>(() => {
    if (!data || !mode) return [];
    const { words, sent, readings, syl } = data;
    const short = sent.pool.filter(id => sent.sentences[id] && sent.sentences[id].zh.length <= (lv <= 2 ? 10 : lv <= 4 ? 16 : 22));
    switch (mode) {
      case 'words': return vocabExercises(pick(words, 12), words, { types: ['listen'] }).slice(0, 12);
      case 'sentences': return listeningSentenceExercises(sent.pool, sent.sentences, 10);
      case 'dictation': return dictationExercises(short.map(id => sent.sentences[id]), 8);
      case 'tones': return toneExercises(syl, 15);
      case 'dialogue': { const r = readings.find(x => x.id === readingId); return r ? readingExercises(r, true) : []; }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, mode, readingId, round]);

  if (mode && data && (mode !== 'dialogue' || readingId)) {
    return (
      <div>
        <button className="text-sm text-stone-500 mb-3" onClick={() => { setMode(null); setReadingId(null); }}>‹ Chọn bài nghe khác</button>
        <QuizRunner key={`${mode}-${readingId}-${round}`} exercises={exercises} mode="practice" passScore={0}
          title={`${MODES.find(m => m.k === mode)!.t} · ${levelName(lv)}`}
          onFinish={r => { addXp(5 + Math.round(r.score / 10)); recordBest('tests', `listen-${mode}-${lv}${readingId ? '-' + readingId : ''}`, r.score); }}
          extraActions={() => <button className="btn btn-primary" onClick={() => setRound(x => x + 1)}>Bài mới ›</button>} />
      </div>
    );
  }

  return (
    <div>
      <PageTitle title="Luyện nghe" sub="Âm thanh được đọc bằng giọng tiếng Trung chuẩn của trình duyệt. Có thể bấm nghe lại nhiều lần hoặc nghe chậm." />
      <div className="mb-5"><LevelPicker lv={lv} setLv={l => { setLv(l); setReadingId(null); }} /></div>
      {!data ? <Loading /> : mode === 'dialogue' ? (
        <div>
          <button className="text-sm text-stone-500 mb-3" onClick={() => setMode(null)}>‹ Quay lại</button>
          <h2 className="font-bold text-lg mb-3">Chọn bài nghe — {levelName(lv)}</h2>
          {data.readings.length === 0 ? <div className="card p-6 text-stone-500">Bài nghe cấp này đang được cập nhật.</div> : (
            <div className="grid sm:grid-cols-2 gap-3">
              {data.readings.map(r => (
                <button key={r.id} onClick={() => setReadingId(r.id)} className="card p-4 text-left hover:border-brand transition">
                  <div className="text-xs text-stone-500">{r.type === 'dialogue' ? '💬 Hội thoại' : '📄 Bài nói'} · {r.questions.length} câu hỏi</div>
                  <div className="han text-xl mt-1">{r.titleZh}</div><div className="text-stone-600">{r.title}</div>
                  {p.tests[`listen-dialogue-${lv}-${r.id}`] !== undefined && <div className="text-xs text-emerald-700 mt-1">Điểm cao nhất {p.tests[`listen-dialogue-${lv}-${r.id}`]}</div>}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MODES.map(m => (
            <button key={m.k} onClick={() => setMode(m.k)} className="card p-5 text-left hover:border-brand transition">
              <div className="text-3xl">{m.i}</div>
              <div className="font-bold mt-2">{m.t}</div>
              <div className="text-sm text-stone-500">{m.d}</div>
              {p.tests[`listen-${m.k}-${lv}`] !== undefined && <div className="text-xs text-emerald-700 mt-2">Điểm cao nhất: {p.tests[`listen-${m.k}-${lv}`]}</div>}
            </button>
          ))}
          <Link to="/pinyin" className="card p-5 hover:border-brand transition">
            <div className="text-3xl">🔤</div><div className="font-bold mt-2">Nghe phân biệt âm</div><div className="text-sm text-stone-500">zh/z, j/q/x, -n/-ng, ü… trong khóa Pinyin</div>
          </Link>
        </div>
      )}
    </div>
  );
}
