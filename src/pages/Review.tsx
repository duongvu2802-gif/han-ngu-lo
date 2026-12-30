import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllWords, getSentencesUpTo, useData, shuffle } from '../lib/data';
import { addXp, dueCards, getProgress, previewIntervals, Rating, reviewCard, useProgress } from '../lib/store';
import { vocabExercises } from '../lib/exercises';
import { Loading, Pinyin, SpeakButton } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { QuizRunner } from '../components/Quiz';
import { SentenceView } from '../components/WordCard';
import type { Grade } from 'ts-fsrs';

export default function Review() {
  const p = useProgress();
  const { data } = useData(async () => ({ words: await getAllWords(), sentences: await getSentencesUpTo(7) }));
  const [mode, setMode] = useState<'menu' | 'cards' | 'quiz'>('menu');
  const [direction, setDirection] = useState<'zh' | 'vi' | 'audio'>('zh');
  // Snapshot the due list when a session starts so cards don't vanish mid-session.
  const [session, setSession] = useState<string[]>([]);
  const due = dueCards(p);
  const total = Object.keys(p.cards).length;
  const leeches = Object.entries(p.cards).filter(([, c]) => c.lapses >= 3).map(([id]) => id);

  const quizEx = useMemo(() => {
    if (!data || mode !== 'quiz') return [];
    const ws = session.map(id => data.words.get(id)!).filter(Boolean);
    return shuffle(vocabExercises(ws, [...data.words.values()].filter(w => ws.some(x => x.lv === w.lv)), { sentences: data.sentences, types: ['meaning', 'hanzi', 'listen', 'pinyin', 'type', 'cloze'] })).slice(0, 40);
  }, [data, mode, session]);

  if (!data) return <Loading />;
  if (mode === 'cards') return <CardSession ids={session} words={data.words} sentences={data.sentences} direction={direction} onExit={() => setMode('menu')} />;
  if (mode === 'quiz') return (
    <div><button className="text-sm text-stone-500 mb-3" onClick={() => setMode('menu')}>‹ Quay lại</button>
      <QuizRunner exercises={quizEx} mode="practice" title="Ôn tập trắc nghiệm" source="Ôn tập từ vựng" passScore={0}
        onFinish={r => { addXp(5 + Math.round(r.score / 10)); const wrong = new Set(r.wrong.map(e => e.tag?.word)); session.forEach(id => { if (getProgress().cards[id]) reviewCard(id, wrong.has(id) ? Rating.Again : Rating.Good); }); }}
        extraActions={() => <button className="btn btn-primary" onClick={() => setMode('menu')}>Xong</button>} />
    </div>
  );

  const start = (m: 'cards' | 'quiz', ids: string[]) => { setSession(shuffle(ids).slice(0, m === 'quiz' ? 20 : 100)); setMode(m); };
  const allIds = Object.keys(p.cards);
  return (
    <div>
      <PageTitle title="Ôn tập thông minh" sub="Thuật toán lặp lại ngắt quãng FSRS tự tính thời điểm ôn mỗi từ, ngay trước khi bạn sắp quên. Từ được thêm vào sau khi bạn hoàn thành bài kiểm tra của mỗi bài học." />
      {total === 0 ? (
        <div className="card p-8 text-center">
          <div className="text-5xl mb-2">🗂️</div>
          <div className="font-semibold text-lg">Chưa có thẻ nào để ôn</div>
          <p className="text-stone-600 mt-1">Hoàn thành bài kiểm tra của một bài học (đạt từ 80 điểm), các từ trong bài sẽ được đưa vào đây.</p>
          <Link to="/learn" className="btn btn-primary mt-4">Đi tới lộ trình</Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-4">
          <div className="card p-6 md:col-span-2">
            <div className="text-sm text-stone-500">Đến hạn hôm nay</div>
            <div className="text-5xl font-bold tabular-nums">{due.length}</div>
            <div className="text-stone-600">trên tổng {total} thẻ</div>
            <div className="mt-4">
              <div className="text-sm font-semibold mb-2">Kiểu thẻ</div>
              <div className="flex gap-2 flex-wrap">
                {([['zh', 'Chữ Hán → nghĩa'], ['vi', 'Nghĩa → chữ Hán'], ['audio', 'Nghe → nghĩa']] as const).map(([k, l]) => (
                  <button key={k} onClick={() => setDirection(k)} className={`btn !py-1.5 ${direction === k ? 'btn-soft ring-2 ring-brand/30' : 'btn-ghost'}`}>{l}</button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 flex-wrap mt-5">
              <button className="btn btn-primary" disabled={!due.length} onClick={() => start('cards', due)}>Ôn thẻ đến hạn ({due.length})</button>
              <button className="btn btn-ghost" disabled={!due.length} onClick={() => start('quiz', due)}>Ôn bằng trắc nghiệm</button>
              {!due.length && <button className="btn btn-ghost" onClick={() => start('cards', allIds)}>Ôn thêm ngẫu nhiên</button>}
            </div>
          </div>
          <div className="card p-6">
            <div className="font-semibold">Thống kê thẻ</div>
            <Stat label="Mới" n={allIds.filter(id => p.cards[id].state === 0).length} c="bg-sky-500" total={total} />
            <Stat label="Đang học" n={allIds.filter(id => p.cards[id].state === 1 || p.cards[id].state === 3).length} c="bg-amber-500" total={total} />
            <Stat label="Đã thuộc" n={allIds.filter(id => p.cards[id].state === 2).length} c="bg-emerald-500" total={total} />
            {leeches.length > 0 && <button className="btn btn-soft w-full mt-4" onClick={() => start('quiz', leeches)}>Luyện {leeches.length} từ hay quên</button>}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, n, c, total }: { label: string; n: number; c: string; total: number }) {
  return (
    <div className="mt-3"><div className="flex justify-between text-sm"><span>{label}</span><span className="tabular-nums">{n}</span></div>
      <div className="h-2 bg-stone-100 rounded-full overflow-hidden"><div className={`h-full ${c}`} style={{ width: `${(100 * n) / Math.max(1, total)}%` }} /></div></div>
  );
}

function CardSession({ ids, words, sentences, direction, onExit }: { ids: string[]; words: Map<string, import('../lib/types').Word>; sentences: Record<string, import('../lib/types').Sentence>; direction: 'zh' | 'vi' | 'audio'; onExit: () => void }) {
  const [queue, setQueue] = useState(ids);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const w = words.get(queue[i]);
  if (!w) return (
    <div className="card p-8 text-center max-w-lg mx-auto">
      <div className="text-5xl">✅</div><div className="text-xl font-bold mt-2">Hoàn thành phiên ôn tập</div>
      <div className="text-stone-600">Bạn đã ôn {done} lượt thẻ.</div>
      <button className="btn btn-primary mt-4" onClick={onExit}>Xong</button>
    </div>
  );
  const iv = previewIntervals(w.id);
  const rate = (r: Grade) => {
    reviewCard(w.id, r); addXp(1); setDone(d => d + 1);
    let q = queue; if (r === Rating.Again) q = [...queue, w.id]; // see it again this session
    setQueue(q); setFlipped(false); setI(i + 1);
  };
  const ex = w.ex.map(id => sentences[id]).find(Boolean);
  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <button className="text-sm text-stone-500" onClick={onExit}>‹ Thoát</button>
        <div className="flex-1 h-2 bg-stone-200 rounded-full overflow-hidden"><div className="h-full bg-brand" style={{ width: `${(100 * i) / queue.length}%` }} /></div>
        <span className="text-sm text-stone-500 tabular-nums">{i + 1}/{queue.length}</span>
      </div>
      <div className="card p-8 min-h-[20rem] flex flex-col items-center justify-center text-center cursor-pointer select-none pop" key={w.id + i} onClick={() => setFlipped(true)}>
        {direction === 'zh' && <div className="han text-7xl">{w.s}</div>}
        {direction === 'vi' && <div className="text-2xl font-semibold">{w.vi.slice(0, 2).join('; ')}</div>}
        {direction === 'audio' && <SpeakButton text={w.s} size="lg" />}
        {!flipped && <div className="text-sm text-stone-400 mt-6">Nhớ lại rồi bấm để lật thẻ</div>}
        {flipped && (
          <div className="mt-5 space-y-2 w-full">
            {direction !== 'zh' && <div className="han text-6xl">{w.s}</div>}
            <div className="flex items-center justify-center gap-2"><Pinyin py={w.py} className="text-2xl" /><SpeakButton text={w.s} size="sm" /></div>
            {w.hv && <div className="text-amber-800 text-sm">Hán Việt: {w.hv}</div>}
            {direction !== 'vi' && <div className="text-lg">{w.vi.slice(0, 3).join('; ')}</div>}
            {ex && <div className="text-left mt-3 border-t pt-3"><SentenceView s={ex} size="text-lg" /></div>}
          </div>
        )}
      </div>
      {flipped ? (
        <div className="grid grid-cols-4 gap-2 mt-4">
          {([[Rating.Again, 'Quên', 'bg-red-600'], [Rating.Hard, 'Khó', 'bg-amber-500'], [Rating.Good, 'Nhớ', 'bg-emerald-600'], [Rating.Easy, 'Dễ', 'bg-sky-600']] as const).map(([r, l, c]) => (
            <button key={r} onClick={() => rate(r)} className={`btn text-white ${c} flex-col !gap-0 !py-2`}><span>{l}</span><span className="text-[11px] opacity-80 font-normal">{iv[r]}</span></button>
          ))}
        </div>
      ) : <button className="btn btn-primary w-full mt-4" onClick={() => setFlipped(true)}>Lật thẻ</button>}
    </div>
  );
}
