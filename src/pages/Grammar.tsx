import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getGrammar, LEVELS, levelName, useData } from '../lib/data';
import { grammarExercises } from '../lib/exercises';
import { addXp, recordBest, useProgress } from '../lib/store';
import { PASS } from '../lib/course';
import { ErrorBox, LevelBadge, Loading } from '../components/Han';
import { PageTitle } from '../components/Layout';
import GrammarCard from '../components/GrammarCard';
import { QuizRunner } from '../components/Quiz';
import type { GrammarPoint } from '../lib/types';

export default function GrammarList() {
  const p = useProgress();
  const { data } = useData(() => Promise.all(LEVELS.map(getGrammar)));
  const [q, setQ] = useState('');
  const [lv, setLv] = useState(0);
  const list = useMemo(() => {
    const all = (data || []).flat();
    const k = q.trim().toLowerCase();
    return all.filter(g => (!lv || g.level === lv) && (!k || g.title.toLowerCase().includes(k) || g.pattern.includes(k) || g.explain.toLowerCase().includes(k) || g.examples.some(e => e.zh.includes(k))));
  }, [data, q, lv]);
  return (
    <div>
      <PageTitle title="Ngữ pháp" sub="573 điểm ngữ pháp theo đề cương chính thức HSK 3.0, giải thích bằng tiếng Việt, có ví dụ, lưu ý cho người Việt và bài tập." />
      <div className="flex gap-2 flex-wrap mb-4">
        <input className="input max-w-sm" placeholder="Tìm: 把, so sánh, bổ ngữ, 了…" value={q} onChange={e => setQ(e.target.value)} />
        <select className="input !w-auto" value={lv} onChange={e => setLv(Number(e.target.value))}>
          <option value={0}>Tất cả cấp</option>{LEVELS.map(l => <option key={l} value={l}>{levelName(l)}</option>)}
        </select>
      </div>
      {!data ? <Loading /> : (
        <>
          <div className="text-sm text-stone-500 mb-2">{list.length} điểm ngữ pháp</div>
          <div className="grid md:grid-cols-2 gap-2">
            {list.slice(0, 300).map(g => {
              const s = p.grammar[`${g.level}-${g.no}`];
              return (
                <Link key={`${g.level}-${g.no}`} to={`/grammar/${g.level}/${g.no}`} className="card p-3 hover:border-brand transition flex gap-3 items-center">
                  <LevelBadge lv={g.level} />
                  <div className="min-w-0 flex-1"><div className="font-medium truncate">{g.title}</div><div className="text-xs text-stone-500 truncate han">{g.pattern}</div></div>
                  {s !== undefined && <span className={`chip ${s >= PASS ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{s}</span>}
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function GrammarPage() {
  const lv = Number(useParams().lv), no = Number(useParams().no);
  const { data, error } = useData(() => getGrammar(lv), [lv]);
  const [practice, setPractice] = useState(false);
  const [seed, setSeed] = useState(0);
  const g = data?.find(x => x.no === no);
  const idx = data ? data.findIndex(x => x.no === no) : -1;
  const ex = useMemo(() => (g ? grammarExercises([g]) : []), [g, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <ErrorBox text={error} />;
  if (!data) return <Loading />;
  if (!g) return <ErrorBox text="Không tìm thấy điểm ngữ pháp." />;
  const prev: GrammarPoint | undefined = data[idx - 1], next: GrammarPoint | undefined = data[idx + 1];
  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-sm text-stone-500 mb-3"><Link to="/grammar" className="hover:text-brand">‹ Ngữ pháp</Link> / <Link to={`/level/${lv}?tab=grammar`} className="hover:text-brand">{levelName(lv)}</Link></div>
      <GrammarCard g={g} />
      <div className="mt-5">
        {practice
          ? <QuizRunner key={seed} exercises={ex} mode="practice" title="Bài tập" source={`Ngữ pháp: ${g.title}`} passScore={PASS}
            onFinish={r => { recordBest('grammar', `${g.level}-${g.no}`, r.score); addXp(3 + Math.round(r.score / 20)); }}
            extraActions={() => <button className="btn btn-ghost" onClick={() => setSeed(s => s + 1)}>Trộn lại</button>} />
          : <button className="btn btn-primary w-full" onClick={() => setPractice(true)}>✏️ Làm {g.exercises.length} bài tập</button>}
      </div>
      <div className="flex justify-between mt-6 gap-2">
        {prev ? <Link className="btn btn-ghost" to={`/grammar/${lv}/${prev.no}`} onClick={() => setPractice(false)}>‹ {prev.title.slice(0, 28)}</Link> : <span />}
        {next ? <Link className="btn btn-ghost" to={`/grammar/${lv}/${next.no}`} onClick={() => setPractice(false)}>{next.title.slice(0, 28)} ›</Link> : <span />}
      </div>
    </div>
  );
}
