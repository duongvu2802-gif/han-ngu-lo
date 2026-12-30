import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageTitle } from '../components/Layout';
import { QuizRunner } from '../components/Quiz';
import { shuffle } from '../lib/data';
import type { Display, Exercise } from '../lib/exercises';
import { addXp, clearMistakes, MASTERED, removeMistake, useProgress, type Mistake } from '../lib/store';
import { fmtDate } from '../components/History';

const disp = (d?: Display) => (d ? [d.zh, d.text].filter(Boolean).join(' — ') : '');
/** One-line question + answer, for the notebook list. */
function describe(e: Exercise): { q: string; a: string } {
  switch (e.kind) {
    case 'choice': return { q: disp(e.prompt) || (e.audio ? `🔊 ${e.audio}` : e.instr), a: disp(e.options[e.answer]) };
    case 'fill': return { q: e.q, a: e.answer.join(' / ') };
    case 'order': return { q: e.vi || 'Sắp xếp câu', a: e.answer };
    case 'judge': return { q: e.q, a: e.answer ? 'Đúng' : 'Sai' };
    case 'typePinyin': return { q: e.zh, a: e.answer };
    case 'write': return { q: `Viết ${e.char}`, a: e.py };
    case 'speak': return { q: e.zh, a: '' };
    case 'dictation': return { q: '🔊 Nghe – viết', a: e.zh };
  }
}
/** A fresh copy for re-doing: options and pieces reshuffled so position is not remembered. */
function fresh(e: Exercise): Exercise {
  if (e.kind === 'choice') {
    const fixed = e.options.some(o => /Giống/.test(o.text || '')) || /thanh điệu/.test(e.instr);
    if (fixed) return { ...e };
    const order = shuffle(e.options.map((_, i) => i));
    return { ...e, options: order.map(i => e.options[i]), answer: order.indexOf(e.answer) };
  }
  if (e.kind === 'order') return { ...e, pieces: shuffle(e.pieces) };
  return { ...e };
}
/** Review first what is least mastered, most often wrong, and longest untouched. */
const priority = (a: Mistake, b: Mistake) => a.streak - b.streak || b.wrong - a.wrong || a.last - b.last;

export default function Mistakes() {
  const p = useProgress();
  const all = useMemo(() => Object.entries(p.mistakes).map(([key, m]) => ({ key, ...m })), [p.mistakes]);
  const [src, setSrc] = useState('');
  const [run, setRun] = useState<Exercise[] | null>(null);
  const sources = useMemo(() => {
    const m = new Map<string, number>();
    all.forEach(x => m.set(x.src, (m.get(x.src) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);
  const list = all.filter(x => !src || x.src === src).sort(priority);

  const start = (n: number) => setRun(list.slice(0, n).map(x => fresh(x.ex)));

  if (run) return (
    <div>
      <PageTitle title="Ôn câu sai" sub={`Trả lời đúng ${MASTERED} lần liên tiếp thì câu được coi là đã thuộc và rời khỏi sổ.`}
        right={<button className="btn btn-ghost" onClick={() => setRun(null)}>‹ Về sổ lỗi sai</button>} />
      {/* Practice mode records each answer in the notebook as it is given (streak up / reset). */}
      <QuizRunner exercises={run} mode="practice" title="Ôn câu sai" passScore={0}
        onFinish={r => addXp(r.correct * 2)}
        extraActions={() => <button className="btn btn-primary" onClick={() => setRun(null)}>Xem sổ lỗi sai</button>} />
    </div>
  );

  return (
    <div>
      <PageTitle title="Sổ lỗi sai" sub={`Câu bạn làm sai ở bài học, luyện tập và bài kiểm tra được gom về đây. Làm đúng ${MASTERED} lần liên tiếp (ở đây hoặc ở bài khác) thì câu tự rời khỏi sổ.`} />
      {all.length === 0 ? (
        <div className="card p-8 text-center text-stone-600">
          <div className="text-5xl mb-2">🎯</div>
          Sổ đang trống — chưa có câu sai nào cần ôn.<br />
          <span className="text-sm text-stone-500">Hãy học bài hoặc làm bài kiểm tra, câu nào sai sẽ tự được lưu vào đây.</span>
          <div className="mt-4 flex gap-2 justify-center"><Link to="/learn" className="btn btn-primary">Vào học</Link><Link to="/tests" className="btn btn-ghost">Làm bài kiểm tra</Link></div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="card p-5 flex flex-wrap items-center gap-4">
            <div>
              <div className="text-sm text-stone-500">Câu cần ôn{src && ' (đang lọc)'}</div>
              <div className="text-4xl font-bold tabular-nums">{list.length}</div>
            </div>
            <div className="flex flex-wrap gap-2 ml-auto">
              <button className="btn btn-primary" onClick={() => start(10)}>Ôn {Math.min(10, list.length)} câu</button>
              {list.length > 10 && <button className="btn btn-ghost" onClick={() => start(25)}>Ôn {Math.min(25, list.length)} câu</button>}
            </div>
          </div>

          {sources.length > 1 && (
            <div className="flex flex-wrap gap-1.5 text-sm">
              <button className={`chip ${!src ? 'bg-brand text-white' : 'bg-white border border-stone-200 text-stone-700'}`} onClick={() => setSrc('')}>Tất cả ({all.length})</button>
              {sources.map(([s, n]) => (
                <button key={s} className={`chip ${src === s ? 'bg-brand text-white' : 'bg-white border border-stone-200 text-stone-700'}`} onClick={() => setSrc(s)}>{s} ({n})</button>
              ))}
            </div>
          )}

          <div className="card divide-y divide-stone-100">
            {list.map(x => {
              const d = describe(x.ex);
              return (
                <div key={x.key} className="p-3 sm:p-4 flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-stone-400">{x.ex.instr}</div>
                    <div className="han text-lg truncate">{d.q}</div>
                    {d.a && <div className="text-sm text-green-700 truncate">Đáp án: <span className="han">{d.a}</span></div>}
                    <div className="text-xs text-stone-500 mt-1 flex flex-wrap gap-x-3">
                      <Link to={x.link} className="underline">{x.src}</Link>
                      <span>Sai {x.wrong} lần</span>
                      <span>Lần cuối {fmtDate(x.last)}</span>
                      <span aria-label={`Đúng liên tiếp ${x.streak}/${MASTERED}`}>Tiến độ thuộc: {'●'.repeat(x.streak)}{'○'.repeat(MASTERED - x.streak)}</span>
                    </div>
                  </div>
                  <button className="text-stone-400 hover:text-red-600 text-sm shrink-0" title="Xóa khỏi sổ" onClick={() => removeMistake(x.key)}>✕</button>
                </div>
              );
            })}
          </div>
          <div className="text-right">
            <button className="text-sm text-stone-500 underline" onClick={() => { if (confirm('Xóa toàn bộ sổ lỗi sai?')) clearMistakes(); }}>Xóa toàn bộ sổ</button>
          </div>
        </div>
      )}
    </div>
  );
}
