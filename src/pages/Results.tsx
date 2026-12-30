// All recorded test attempts: overview list → per-test detail with chart and table.
import { Link, useParams } from 'react-router-dom';
import { useProgress } from '../lib/store';
import { PageTitle } from '../components/Layout';
import { Delta, fmtDate, Sparkline, summarize, TestHistory } from '../components/History';

export default function Results() {
  const { id: rawId } = useParams();
  const p = useProgress();
  const id = rawId ? decodeURIComponent(rawId) : undefined;

  if (id) {
    const meta = p.testMeta[id];
    return (
      <div className="max-w-4xl">
        <Link to="/results" className="text-sm text-stone-500">‹ Tất cả kết quả</Link>
        <div className="flex items-center gap-3 flex-wrap mt-2 mb-5">
          <h1 className="text-2xl font-bold flex-1">{meta?.title || id}</h1>
          {meta && <Link to={meta.link} className="btn btn-primary">Làm bài lần nữa</Link>}
        </div>
        {(p.attempts[id] || []).length ? <TestHistory id={id} pass={meta?.pass ?? 0} /> : <p className="text-stone-500">Chưa có kết quả nào cho bài này.</p>}
      </div>
    );
  }

  const list = Object.entries(p.attempts).filter(([, a]) => a.length)
    .map(([tid, a]) => ({ tid, a, meta: p.testMeta[tid], s: summarize(a) }))
    .sort((x, y) => y.s.last.at - x.s.last.at);
  return (
    <div className="max-w-4xl">
      <PageTitle title="Lịch sử kết quả" sub="Mọi lần làm bài thi thử, kiểm tra chương và kiểm tra cuối bài đều được lưu trên trình duyệt này. Làm lại cùng một bài (nên chọn “đề cố định”) để thấy điểm thay đổi theo thời gian." />
      {!list.length ? (
        <div className="card p-6 text-center text-stone-600">
          Chưa có kết quả nào. <Link to="/tests" className="text-brand underline">Làm một bài thi thử</Link> để bắt đầu theo dõi.
        </div>
      ) : (
        <div className="card divide-y divide-stone-100">
          {list.map(({ tid, a, meta, s }) => (
            <Link key={tid} to={`/results/${encodeURIComponent(tid)}`} className="flex items-center gap-4 p-4 hover:bg-stone-50 transition">
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{meta?.title || tid}</div>
                <div className="text-xs text-stone-500">{a.length} lần · gần nhất {fmtDate(s.last.at)}</div>
              </div>
              <Sparkline attempts={a} />
              <div className="text-right w-28">
                <div className="text-xl font-bold tabular-nums">{s.last.score}<span className="text-xs text-stone-400">/100</span></div>
                <div className="text-xs">{s.sinceFirst == null ? <span className="text-stone-400">lần đầu</span> : <>so với lần đầu <Delta d={s.sinceFirst} /></>}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
      <p className="text-xs text-stone-500 mt-4">Kết quả chỉ lưu trên trình duyệt này. Để chuyển sang máy khác, dùng “Sao lưu tiến độ” ở trang Cá nhân.</p>
    </div>
  );
}
