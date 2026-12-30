import { Link } from 'react-router-dom';
import { getCourse, levelName, levelTier, useData } from '../lib/data';
import { dueCards, streak, today, totalXp, useProgress } from '../lib/store';
import { levelProgress, nextLesson } from '../lib/course';
import { LevelBadge } from '../components/Han';
import { hasChineseVoice } from '../lib/speech';
import { activeLevel, SKILL_ICON, SKILL_NAME, SKILL_PRACTICE, skillScores, WEAK, weakest, type SkillKey } from '../lib/insights';

/** "What should I do now": weakest skill of the current level + the wrong-answer notebook. */
function Suggestions({ lv }: { lv: number }) {
  const p = useProgress();
  const scores = skillScores(p, lv);
  const weak = weakest(scores);
  const nMistakes = Object.keys(p.mistakes).length;
  const order: SkillKey[] = ['nghe', 'tuvung', 'doc', 'nguphap'];
  return (
    <section className="grid md:grid-cols-3 gap-4">
      <div className="card p-5 md:col-span-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-bold text-lg">Kỹ năng · {levelName(lv)}</h2>
          <span className="hidden sm:inline text-xs text-stone-500">trung bình 5 kết quả gần nhất mỗi kỹ năng</span>
        </div>
        {scores.length === 0 ? (
          <div className="text-stone-600 mt-2 text-sm">
            Chưa có kết quả kiểm tra nào của {levelName(lv)}. Làm một bài kiểm tra kỹ năng hoặc kiểm tra cuối bài để biết điểm mạnh, điểm yếu của bạn.
            <div className="mt-3"><Link to="/tests" className="btn btn-ghost">Chọn bài kiểm tra ›</Link></div>
          </div>
        ) : (
          <>
            <div className="mt-3 space-y-2.5">
              {order.map(k => {
                const s = scores.find(x => x.skill === k);
                return (
                  <div key={k} className="flex items-center gap-3 text-sm">
                    <div className="w-32 shrink-0">{SKILL_ICON[k]} {SKILL_NAME[k]}</div>
                    <div className="flex-1 h-3 bg-stone-100 rounded-full overflow-hidden">
                      {s && <div className={`h-full rounded-full ${s.score < WEAK ? 'bg-amber-500' : 'bg-green-600'}`} style={{ width: `${Math.max(3, s.score)}%` }} />}
                    </div>
                    <div className="w-24 shrink-0 tabular-nums text-right">
                      {s ? <><b>{s.score}</b><span className="text-stone-400">/100</span>{s.score < WEAK && <span className="text-amber-700"> · yếu</span>}</> : <Link to={`/test/skill/${lv}/${k}`} className="text-brand underline">chưa đo</Link>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 rounded-xl bg-stone-50 p-3 text-sm">
              {weak ? (
                <>
                  <div>👉 <b>{SKILL_NAME[weak.skill]}</b> đang là kỹ năng yếu nhất ({weak.score}/100). Nên luyện thêm phần này trước khi học tiếp.</div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Link to={SKILL_PRACTICE[weak.skill].to} className="btn btn-primary">{SKILL_PRACTICE[weak.skill].label}</Link>
                    <Link to={`/test/skill/${lv}/${weak.skill}`} className="btn btn-ghost">Kiểm tra lại {SKILL_NAME[weak.skill]}</Link>
                  </div>
                </>
              ) : <div>✅ Các kỹ năng đã đo đều từ {WEAK} điểm trở lên. {scores.length < 4 ? 'Hãy đo nốt các kỹ năng còn lại.' : 'Có thể thử sức với bài thi thử của cấp này.'} <Link className="text-brand underline" to={scores.length < 4 ? '/tests' : `/test/level/${lv}`}>{scores.length < 4 ? 'Chọn bài' : 'Thi thử'} ›</Link></div>}
            </div>
          </>
        )}
      </div>
      <div className="card p-5 flex flex-col">
        <div className="text-sm text-stone-500">Sổ lỗi sai</div>
        <div className="text-4xl font-bold mt-1 tabular-nums">{nMistakes}</div>
        <div className="text-stone-600 text-sm">câu đã làm sai, cần ôn lại</div>
        <Link to="/mistakes" className={`btn mt-auto w-full ${nMistakes ? 'btn-primary' : 'btn-ghost'}`}>{nMistakes ? 'Ôn câu sai' : 'Xem sổ'}</Link>
      </div>
    </section>
  );
}

export default function Home() {
  const p = useProgress();
  const { data: course } = useData(getCourse);
  const due = dueCards(p).length;
  const isNew = Object.keys(p.lessons).length === 0 && Object.keys(p.pinyin).length === 0;
  const next = course ? nextLesson(p, course) : null;
  const xpToday = p.xpByDay[today()] || 0;
  const goalPct = Math.min(100, Math.round((100 * xpToday) / p.settings.dailyGoal));
  const last7 = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return { k, d, xp: p.xpByDay[k] || 0 }; });
  const maxXp = Math.max(p.settings.dailyGoal, ...last7.map(x => x.xp));

  return (
    <div className="space-y-6">
      {isNew ? (
        <section className="card p-6 sm:p-10 bg-gradient-to-br from-white to-red-50 relative overflow-hidden">
          <div className="absolute -right-6 -top-10 han text-[13rem] text-red-100 select-none pointer-events-none">学</div>
          <div className="relative max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">Học tiếng Trung <span className="text-brand">miễn phí</span>,<br />từ con số 0 đến HSK 9</h1>
            <p className="text-stone-600 mt-3 text-lg">Lộ trình theo chuẩn <b>HSK 3.0</b>: 11.092 từ, 3.000 chữ Hán, 573 điểm ngữ pháp. Có <b>âm Hán Việt</b> giúp người Việt nhớ từ nhanh hơn, có bài tập, kiểm tra và ôn tập thông minh.</p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link to="/pinyin" className="btn btn-primary text-lg">🌱 Tôi mới bắt đầu</Link>
              <Link to="/learn" className="btn btn-ghost text-lg">🗺️ Xem lộ trình</Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid md:grid-cols-3 gap-4">
          <div className="card p-6 md:col-span-2 flex flex-col">
            <div className="text-sm text-stone-500">Học tiếp</div>
            {next ? (
              <>
                <div className="flex items-center gap-2 mt-1"><LevelBadge lv={next.level.level} /><span className="text-stone-500 text-sm">Bài {next.lesson.idx}/{next.level.lessons.length}</span></div>
                <div className="text-2xl font-bold mt-2">{levelName(next.level.level)} · Bài {next.lesson.idx}</div>
                <div className="text-stone-600">{next.lesson.words.length} từ mới{next.lesson.grammar.length ? ` · ${next.lesson.grammar.length} điểm ngữ pháp` : ''}</div>
                <div className="mt-auto pt-4 flex gap-2 flex-wrap">
                  <Link to={`/lesson/${next.lesson.id}`} className="btn btn-primary">Vào học ›</Link>
                  <Link to={`/level/${next.level.level}`} className="btn btn-ghost">Xem cả cấp</Link>
                </div>
              </>
            ) : <div className="text-xl font-bold mt-2">Bạn đã hoàn thành toàn bộ lộ trình! 🎓</div>}
          </div>
          <div className="card p-6">
            <div className="text-sm text-stone-500">Ôn tập hôm nay</div>
            <div className="text-4xl font-bold mt-1 tabular-nums">{due}</div>
            <div className="text-stone-600 text-sm">thẻ từ đến hạn ôn · tổng {Object.keys(p.cards).length} thẻ</div>
            <Link to="/review" className={`btn mt-4 w-full ${due ? 'btn-primary' : 'btn-ghost'}`}>{due ? 'Ôn ngay' : 'Luyện thêm'}</Link>
          </div>
        </section>
      )}

      {!isNew && <Suggestions lv={activeLevel(p) ?? next?.level.level ?? 1} />}

      {!hasChineseVoice() && (
        <div className="card p-4 bg-amber-50 border-amber-200 text-sm text-amber-900">
          🔈 Máy của bạn có thể chưa có giọng đọc tiếng Trung. Để nghe phát âm tốt nhất hãy dùng <b>Microsoft Edge</b> hoặc <b>Chrome</b>; trên Windows có thể cài thêm "Chinese (Simplified)" trong Cài đặt → Thời gian &amp; ngôn ngữ → Giọng nói.
        </div>
      )}

      <section className="grid sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="text-sm text-stone-500">Mục tiêu hôm nay</div>
          <div className="mt-2 h-3 bg-stone-100 rounded-full overflow-hidden"><div className="h-full bg-amber-500" style={{ width: `${goalPct}%` }} /></div>
          <div className="text-sm mt-1 text-stone-600">{xpToday}/{p.settings.dailyGoal} XP</div>
          <div className="flex items-end gap-1.5 h-16 mt-3">
            {last7.map(x => <div key={x.k} className="flex-1 flex flex-col items-center gap-1"><div className={`w-full rounded ${x.xp >= p.settings.dailyGoal ? 'bg-amber-500' : 'bg-amber-200'}`} style={{ height: `${Math.max(4, (48 * x.xp) / maxXp)}px` }} title={`${x.k}: ${x.xp} XP`} /><div className="text-[10px] text-stone-400">{['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.d.getDay()]}</div></div>)}
          </div>
        </div>
        <div className="card p-5"><div className="text-sm text-stone-500">Chuỗi ngày học</div><div className="text-4xl font-bold mt-1">🔥 {streak(p)}</div><div className="text-sm text-stone-600">ngày liên tiếp</div></div>
        <div className="card p-5"><div className="text-sm text-stone-500">Tổng kinh nghiệm</div><div className="text-4xl font-bold mt-1">⭐ {totalXp(p)}</div><div className="text-sm text-stone-600">{Object.values(p.lessons).filter(s => s >= 80).length} bài đã hoàn thành</div></div>
      </section>

      <section>
        <div className="flex items-end justify-between mb-3"><h2 className="text-xl font-bold">Lộ trình học</h2><Link to="/learn" className="text-sm text-brand">Xem chi tiết ›</Link></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link to="/pinyin" className="card p-4 hover:border-brand transition">
            <div className="chip bg-stone-100 text-stone-700">Nhập môn</div>
            <div className="font-bold mt-2">Pinyin &amp; nét chữ</div>
            <div className="text-xs text-stone-500">{Object.keys(p.pinyin).length} bài đã học</div>
          </Link>
          {course?.map(c => {
            const pr = levelProgress(p, c);
            return (
              <Link key={c.level} to={`/level/${c.level}`} className="card p-4 hover:border-brand transition">
                <div className="flex items-center justify-between"><LevelBadge lv={c.level} /><span className="text-xs text-stone-400">{levelTier(c.level)}</span></div>
                <div className="font-bold mt-2">{levelName(c.level)}</div>
                <div className="h-1.5 bg-stone-100 rounded-full mt-2 overflow-hidden"><div className="h-full bg-brand" style={{ width: `${pr.pct}%` }} /></div>
                <div className="text-xs text-stone-500 mt-1">{pr.done}/{pr.total} bài</div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {[
          { to: '/hanzi', t: 'Chữ Hán', d: 'Thứ tự nét, bộ thủ, âm Hán Việt, luyện viết', i: '✍️' },
          { to: '/reading', t: 'Đọc – Nghe', d: 'Bài đọc, hội thoại theo cấp có câu hỏi', i: '📖' },
          { to: '/dict', t: 'Tra từ & Đọc văn bản', d: '122.000 mục từ Trung – Việt, tách từ tự động', i: '🔎' },
          { to: '/tests', t: 'Thi thử HSK', d: 'Đề thi thử mô phỏng HSK từng cấp', i: '📝' },
          { to: '/hanviet', t: 'Cầu nối Hán Việt', d: 'Quy luật đoán pinyin từ âm Hán Việt, từ dễ hiểu nhầm', i: '🌉' },
          { to: '/mistakes', t: 'Sổ lỗi sai', d: 'Câu làm sai được gom lại để ôn đến khi thuộc', i: '🎯' },
        ].map(x => (
          <Link key={x.to} to={x.to} className="card p-4 hover:border-brand transition flex gap-3">
            <div className="text-3xl">{x.i}</div><div><div className="font-semibold">{x.t}</div><div className="text-sm text-stone-500">{x.d}</div></div>
          </Link>
        ))}
      </section>
    </div>
  );
}
