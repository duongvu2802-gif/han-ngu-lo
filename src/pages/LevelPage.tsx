import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getCourse, getGrammar, getReadings, getWords, levelName, useData } from '../lib/data';
import { useProgress } from '../lib/store';
import { LEVEL_INFO, levelProgress, PASS, units } from '../lib/course';
import { ErrorBox, LevelBadge, Loading, Pinyin } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { posVi } from '../components/WordCard';

const TABS = [['lessons', 'Bài học'], ['grammar', 'Ngữ pháp'], ['reading', 'Đọc – Nghe'], ['words', 'Từ vựng'], ['test', 'Thi thử']] as const;

export default function LevelPage() {
  const lv = Number(useParams().lv);
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'lessons';
  const p = useProgress();
  const { data: course, error } = useData(getCourse);
  const level = course?.find(c => c.level === lv);
  if (error) return <ErrorBox text={error} />;
  if (!level) return <Loading />;
  const pr = levelProgress(p, level);
  return (
    <div>
      <PageTitle title={`${levelName(lv)} — ${LEVEL_INFO[lv].goal}`} sub={`${LEVEL_INFO[lv].words}. ${LEVEL_INFO[lv].can}`}
        right={<div className="text-right"><LevelBadge lv={lv} /><div className="text-sm text-stone-500 mt-1">{pr.done}/{pr.total} bài · {pr.pct}%</div></div>} />
      <div className="flex gap-1 border-b border-stone-200 mb-5 overflow-x-auto">
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => setSp({ tab: k })} className={`px-4 py-2 -mb-px border-b-2 whitespace-nowrap ${tab === k ? 'border-brand text-brand font-semibold' : 'border-transparent text-stone-600'}`}>{label}</button>
        ))}
      </div>
      {tab === 'lessons' && (
        <div className="space-y-6">
          {units(level).map(u => {
            const tid = `unit-${lv}-${u.idx}`; const ts = p.tests[tid];
            return (
              <section key={u.idx}>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="font-bold text-lg">Chương {u.idx}</h2>
                  <span className="text-sm text-stone-500">Bài {u.lessons[0].idx}–{u.lessons[u.lessons.length - 1].idx}</span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {u.lessons.map(l => {
                    const s = p.lessons[l.id];
                    return (
                      <Link key={l.id} to={`/lesson/${l.id}`} className={`card p-4 hover:border-brand transition flex items-center gap-3 ${s >= PASS ? 'bg-emerald-50/60' : ''}`}>
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold ${s >= PASS ? 'bg-emerald-500 text-white' : s !== undefined ? 'bg-amber-100 text-amber-800' : 'bg-stone-100 text-stone-500'}`}>{s >= PASS ? '✓' : l.idx}</div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold">Bài {l.idx}</div>
                          <div className="text-xs text-stone-500 truncate">{l.words.length} từ{l.grammar.length ? ` · ${l.grammar.length} ngữ pháp` : ''}{s !== undefined ? ` · điểm ${s}` : ''}</div>
                        </div>
                      </Link>
                    );
                  })}
                  <Link to={`/test/unit/${lv}/${u.idx}`} className={`card p-4 border-dashed hover:border-brand transition flex items-center gap-3 ${ts >= PASS ? 'bg-emerald-50/60' : 'bg-amber-50/50'}`}>
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl bg-amber-100">📝</div>
                    <div><div className="font-semibold">Kiểm tra chương {u.idx}</div><div className="text-xs text-stone-500">{ts !== undefined ? `Điểm cao nhất: ${ts}` : 'Tổng hợp từ vựng + ngữ pháp'}</div></div>
                  </Link>
                </div>
              </section>
            );
          })}
        </div>
      )}
      {tab === 'grammar' && <LevelGrammar lv={lv} />}
      {tab === 'reading' && <LevelReadings lv={lv} />}
      {tab === 'words' && <LevelWords lv={lv} />}
      {tab === 'test' && (
        <div className="card p-6 max-w-xl">
          <h2 className="text-xl font-bold">Đề thi thử {levelName(lv)}</h2>
          <p className="text-stone-600 mt-2">Mô phỏng cấu trúc HSK: <b>Nghe</b> (từ, câu, hội thoại), <b>Đọc</b> (điền từ, đọc hiểu), <b>Ngữ pháp – Viết</b> (sắp xếp câu, chọn cấu trúc). Có tính giờ, chấm điểm theo thang 100, đạt từ 60 điểm.</p>
          <p className="text-sm text-stone-500 mt-2">Mỗi lần làm, đề được trộn ngẫu nhiên từ ngân hàng câu hỏi của cấp này.</p>
          <div className="mt-4 flex items-center gap-3"><Link to={`/test/level/${lv}`} className="btn btn-primary">Bắt đầu thi</Link>{p.tests[`level-${lv}`] !== undefined && <span className="text-sm text-stone-500">Điểm cao nhất: <b>{p.tests[`level-${lv}`]}</b></span>}</div>
        </div>
      )}
    </div>
  );
}

function LevelGrammar({ lv }: { lv: number }) {
  const p = useProgress();
  const { data } = useData(() => getGrammar(lv), [lv]);
  if (!data) return <Loading />;
  if (!data.length) return <div className="card p-6 text-stone-500">Nội dung ngữ pháp cấp này đang được cập nhật.</div>;
  return (
    <div className="grid md:grid-cols-2 gap-2">
      {data.map(g => {
        const s = p.grammar[`${g.level}-${g.no}`];
        return (
          <Link key={g.no} to={`/grammar/${lv}/${g.no}`} className="card p-3 hover:border-brand transition flex gap-3 items-center">
            <span className={`w-8 h-8 shrink-0 rounded-lg text-xs flex items-center justify-center ${s >= PASS ? 'bg-emerald-500 text-white' : 'bg-stone-100 text-stone-500'}`}>{s >= PASS ? '✓' : g.no}</span>
            <div className="min-w-0"><div className="font-medium truncate">{g.title}</div><div className="text-xs text-stone-500 truncate han">{g.pattern}</div></div>
          </Link>
        );
      })}
    </div>
  );
}

function LevelReadings({ lv }: { lv: number }) {
  const p = useProgress();
  const { data } = useData(() => getReadings(lv), [lv]);
  if (!data) return <Loading />;
  if (!data.length) return <div className="card p-6 text-stone-500">Bài đọc cấp này đang được cập nhật.</div>;
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {data.map(r => (
        <Link key={r.id} to={`/reading/${r.id}`} className="card p-4 hover:border-brand transition">
          <div className="flex items-center gap-2"><span className="chip bg-stone-100 text-stone-600">{r.type === 'dialogue' ? '💬 Hội thoại' : '📄 Bài đọc'}</span>{p.readings[r.id] !== undefined && <span className="text-xs text-emerald-700">Điểm {p.readings[r.id]}</span>}</div>
          <div className="han text-xl mt-2">{r.titleZh}</div><div className="text-stone-600">{r.title}</div>
        </Link>
      ))}
    </div>
  );
}

function LevelWords({ lv }: { lv: number }) {
  const { data } = useData(() => getWords(lv), [lv]);
  const p = useProgress();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    if (!data) return [];
    const k = q.trim().toLowerCase();
    return k ? data.filter(w => w.s.includes(k) || w.py.toLowerCase().includes(k) || w.hv.includes(k) || w.vi.some(v => v.toLowerCase().includes(k))) : data;
  }, [data, q]);
  if (!data) return <Loading />;
  return (
    <div>
      <input className="input mb-3 max-w-md" placeholder="Lọc theo chữ Hán, pinyin, Hán Việt, nghĩa…" value={q} onChange={e => setQ(e.target.value)} />
      <div className="text-sm text-stone-500 mb-2">{list.length} từ · <span className="text-emerald-700">■</span> đã đưa vào ôn tập</div>
      <div className="card divide-y divide-stone-100">
        {list.slice(0, 400).map(w => (
          <div key={w.id} className="flex items-center gap-3 px-4 py-2">
            <span className={`w-1.5 h-6 rounded ${p.cards[w.id] ? 'bg-emerald-500' : 'bg-stone-200'}`} />
            <span className="han text-xl w-24 shrink-0">{w.s}</span>
            <Pinyin py={w.py} className="w-28 shrink-0 text-sm" />
            <span className="text-xs text-amber-800 w-24 shrink-0 hidden sm:block">{w.hv}</span>
            <span className="text-sm text-stone-700 truncate flex-1">{w.vi.slice(0, 2).join('; ')}</span>
            <span className="text-xs text-stone-400 hidden md:block">{posVi(w.pos)}</span>
          </div>
        ))}
      </div>
      {list.length > 400 && <div className="text-sm text-stone-500 mt-2">Hiển thị 400 từ đầu, hãy lọc để xem thêm.</div>}
    </div>
  );
}
