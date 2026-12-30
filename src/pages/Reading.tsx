import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getReadings, LEVELS, levelName, useData } from '../lib/data';
import { readingExercises } from '../lib/exercises';
import { addXp, recordBest, update, useProgress } from '../lib/store';
import { speak, stopSpeaking } from '../lib/speech';
import { ErrorBox, LevelBadge, Loading, SpeakButton, ZhText } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { QuizRunner } from '../components/Quiz';
import { LookupPopup } from '../components/WordLookup';

export default function ReadingList() {
  const p = useProgress();
  const { data } = useData(() => Promise.all(LEVELS.map(getReadings)));
  return (
    <div>
      <PageTitle title="Đọc – Nghe" sub="Bài đọc và hội thoại theo từng cấp: bấm vào chữ để tra nghĩa, bật/tắt pinyin và bản dịch, nghe từng câu hoặc cả bài, rồi làm câu hỏi đọc hiểu."
        right={<Link to="/listening" className="btn btn-soft">🎧 Luyện nghe chuyên sâu</Link>} />
      {!data ? <Loading /> : LEVELS.map((lv, i) => data[i].length > 0 && (
        <section key={lv} className="mb-6">
          <h2 className="font-bold text-lg mb-2 flex items-center gap-2"><LevelBadge lv={lv} /> {levelName(lv)}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {data[i].map(r => (
              <Link key={r.id} to={`/reading/${r.id}`} className="card p-4 hover:border-brand transition">
                <div className="text-xs text-stone-500">{r.type === 'dialogue' ? '💬 Hội thoại' : '📄 Bài đọc'}{p.readings[r.id] !== undefined ? ` · điểm ${p.readings[r.id]}` : ''}</div>
                <div className="han text-lg mt-1">{r.titleZh}</div><div className="text-sm text-stone-600">{r.title}</div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function ReadingPage() {
  const { id = '' } = useParams();
  const lv = Number(id.match(/^r(\d)/)?.[1] || 1);
  const p = useProgress();
  const { data, error } = useData(() => getReadings(lv), [lv]);
  const [showVi, setShowVi] = useState(false);
  const [quiz, setQuiz] = useState(false);
  const [lookup, setLookup] = useState<{ text: string; i: number } | null>(null);
  const [playing, setPlaying] = useState(-1);
  if (error) return <ErrorBox text={error} />;
  if (!data) return <Loading />;
  const r = data.find(x => x.id === id);
  if (!r) return <ErrorBox text="Không tìm thấy bài đọc." />;
  const playAll = (from = 0) => {
    if (from >= r.lines.length) { setPlaying(-1); return; }
    setPlaying(from); speak(r.lines[from].zh, { onEnd: () => setTimeout(() => playAll(from + 1), 350) });
  };
  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-sm text-stone-500 mb-3"><Link to="/reading" className="hover:text-brand">‹ Đọc – Nghe</Link> / <Link to={`/level/${lv}?tab=reading`} className="hover:text-brand">{levelName(lv)}</Link></div>
      <div className="card p-5 sm:p-7">
        <div className="flex items-start gap-3 flex-wrap">
          <div className="flex-1"><div className="han text-3xl font-semibold">{r.titleZh}</div><div className="text-stone-600">{r.title}</div></div>
          <LevelBadge lv={lv} />
        </div>
        <div className="flex gap-2 flex-wrap my-4 text-sm">
          {playing < 0 ? <button className="btn btn-primary !py-1.5" onClick={() => playAll()}>▶ Nghe cả bài</button> : <button className="btn btn-primary !py-1.5" onClick={() => { stopSpeaking(); setPlaying(-1); }}>■ Dừng</button>}
          <button className={`btn !py-1.5 ${p.settings.showPinyin ? 'btn-soft' : 'btn-ghost'}`} onClick={() => update(d => { d.settings.showPinyin = !d.settings.showPinyin; })}>Pinyin</button>
          <button className={`btn !py-1.5 ${showVi ? 'btn-soft' : 'btn-ghost'}`} onClick={() => setShowVi(v => !v)}>Bản dịch</button>
          <span className="text-stone-400 self-center">Bấm vào chữ bất kỳ để tra từ</span>
        </div>
        <div className="space-y-3">
          {r.lines.map((l, i) => (
            <div key={i} className={`flex gap-2 items-start rounded-xl p-1 ${playing === i ? 'bg-amber-50' : ''}`}>
              <SpeakButton text={l.zh} size="sm" className="mt-2 shrink-0" />
              <div className="min-w-0">
                {l.sp && <span className="font-bold text-brand mr-1">{l.sp}:</span>}
                <ZhText text={l.zh} py={l.py} size="text-2xl" onCharClick={i2 => setLookup({ text: l.zh, i: i2 })} />
                {showVi && <div className="text-stone-500 text-sm">{l.vi}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-5">
        {quiz ? <QuizRunner exercises={readingExercises(r).map(e => ({ ...e, context: undefined }))} mode="practice" title="Câu hỏi đọc hiểu" source={`Bài đọc: ${r.title}`} passScore={60}
          onFinish={res => { recordBest('readings', r.id, res.score); addXp(5 + Math.round(res.score / 10)); }} />
          : <button className="btn btn-primary w-full" onClick={() => setQuiz(true)}>📝 Trả lời {r.questions.length} câu hỏi đọc hiểu</button>}
      </div>
      {lookup && <LookupPopup text={lookup.text} index={lookup.i} onClose={() => setLookup(null)} />}
    </div>
  );
}
