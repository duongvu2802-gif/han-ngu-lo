import { Link } from 'react-router-dom';
import { getCourse, levelName, levelTier, useData } from '../lib/data';
import { useProgress } from '../lib/store';
import { LEVEL_INFO, levelProgress } from '../lib/course';
import { LevelBadge, Loading } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { PINYIN_LESSONS } from '../content/pinyin';

export default function Learn() {
  const p = useProgress();
  const { data: course } = useData(getCourse);
  const pinDone = PINYIN_LESSONS.filter(l => (p.pinyin[l.id] || 0) >= 80).length;
  return (
    <div>
      <PageTitle title="Lộ trình học" sub="Từ nhập môn đến cao cấp theo chuẩn HSK 3.0 (9 cấp). Mỗi cấp gồm các bài học (từ vựng + ngữ pháp + luyện tập + kiểm tra), bài kiểm tra chương, bài đọc – nghe và đề thi thử cuối cấp." />
      <ol className="relative border-l-2 border-stone-200 ml-4 space-y-5">
        <li className="ml-6">
          <span className="absolute -left-[11px] w-5 h-5 rounded-full bg-emerald-500 border-4 border-paper" />
          <Link to="/pinyin" className="card p-5 block hover:border-brand transition">
            <div className="flex items-center gap-2"><span className="chip bg-stone-100">Cấp 0 · Nhập môn</span><span className="text-xs text-stone-500">{pinDone}/{PINYIN_LESSONS.length} bài</span></div>
            <div className="text-xl font-bold mt-1">Pinyin, thanh điệu &amp; nét chữ</div>
            <div className="text-stone-600 text-sm">Thanh mẫu, vận mẫu, 4 thanh điệu, biến điệu, quy tắc viết pinyin, nét cơ bản và bộ thủ. Nền tảng bắt buộc trước khi học HSK 1.</div>
          </Link>
        </li>
        {!course ? <Loading /> : course.map(c => {
          const pr = levelProgress(p, c); const info = LEVEL_INFO[c.level];
          return (
            <li key={c.level} className="ml-6">
              <span className={`absolute -left-[11px] w-5 h-5 rounded-full border-4 border-paper ${pr.pct === 100 ? 'bg-emerald-500' : pr.done ? 'bg-brand' : 'bg-stone-300'}`} />
              <Link to={`/level/${c.level}`} className="card p-5 block hover:border-brand transition">
                <div className="flex items-center gap-2 flex-wrap"><LevelBadge lv={c.level} /><span className="text-xs text-stone-500">{levelTier(c.level)} · {info.words}</span></div>
                <div className="text-xl font-bold mt-1">{levelName(c.level)} — {info.goal}</div>
                <div className="text-stone-600 text-sm">{info.can}</div>
                <div className="flex flex-wrap gap-4 text-sm text-stone-500 mt-3">
                  <span>📘 {c.lessons.length} bài học</span><span>📐 {c.grammarCount} điểm ngữ pháp</span><span>📖 {c.readings.length} bài đọc</span><span>📝 {Math.ceil(c.lessons.length / 5)} bài kiểm tra chương + thi thử</span>
                </div>
                <div className="h-2 bg-stone-100 rounded-full mt-3 overflow-hidden"><div className="h-full bg-brand" style={{ width: `${pr.pct}%` }} /></div>
                <div className="text-xs text-stone-500 mt-1">Hoàn thành {pr.done}/{pr.total} bài ({pr.pct}%)</div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
