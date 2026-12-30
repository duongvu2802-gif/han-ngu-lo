import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PINYIN_LESSONS } from '../content/pinyin';
import { getSyllables, useData } from '../lib/data';
import { addXp, recordBest, useProgress } from '../lib/store';
import { speak } from '../lib/speech';
import { PASS } from '../lib/course';
import { ErrorBox, Loading } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { RichText } from '../components/GrammarCard';
import { QuizRunner } from '../components/Quiz';
import PronunciationTrainer from '../components/Pronunciation';
import { ArticulationAtlas, ArticulationBox } from '../components/Articulation';

export default function PinyinCourse() {
  const p = useProgress();
  return (
    <div>
      <PageTitle title="Nhập môn: Pinyin & chữ Hán" sub="12 bài nền tảng dành cho người mới bắt đầu: phát âm, thanh điệu, quy tắc pinyin, nét chữ và bộ thủ. Mỗi bài có phần nghe, luyện nói (chấm phát âm) và bài tập." />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PINYIN_LESSONS.map((l, i) => {
          const s = p.pinyin[l.id];
          return (
            <Link key={l.id} to={`/pinyin/${l.id}`} className={`card p-4 hover:border-brand transition flex gap-3 ${s >= PASS ? 'bg-emerald-50/60' : ''}`}>
              <div className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center font-bold ${s >= PASS ? 'bg-emerald-500 text-white' : 'bg-stone-100 text-stone-500'}`}>{s >= PASS ? '✓' : i + 1}</div>
              <div><div className="font-semibold">{l.title}</div><div className="text-sm text-stone-500">{l.goal}</div>{s !== undefined && <div className="text-xs text-stone-400">Điểm {s}</div>}</div>
            </Link>
          );
        })}
      </div>
      <div className="card p-5 mt-6" id="khau-hinh">
        <h2 className="font-bold text-lg mb-1">👄 Khẩu hình miệng & vị trí lưỡi</h2>
        <p className="text-sm text-stone-600 mb-3">Hình mặt cắt miệng cho từng âm: lưỡi đặt ở đâu, môi tròn hay dẹt, hơi ra miệng hay mũi, có bật hơi không. Bấm <b>▶ Xem động tác</b> để xem đoạn diễn hoạt kèm tiếng đọc; bật <b>🐢 Chậm</b> để xem kỹ.</p>
        <ArticulationAtlas />
      </div>
      <div className="card p-5 mt-6">
        <h2 className="font-bold text-lg mb-2">Phòng luyện thanh điệu</h2>
        <p className="text-sm text-stone-600 mb-3">Đọc từng âm tiết và xem đường cao độ giọng của bạn so với thanh chuẩn. Máy sẽ đoán bạn đang đọc thanh mấy.</p>
        <ToneLab />
      </div>
    </div>
  );
}

const LAB = [['妈', 'mā'], ['麻', 'má'], ['马', 'mǎ'], ['骂', 'mà'], ['八', 'bā'], ['拔', 'bá'], ['把', 'bǎ'], ['爸', 'bà'], ['一', 'yī'], ['姨', 'yí'], ['椅', 'yǐ'], ['亿', 'yì']];
function ToneLab() {
  const [i, setI] = useState(0);
  return (
    <div>
      <div className="flex gap-1.5 flex-wrap mb-3">{LAB.map(([c, py], k) => <button key={c} onClick={() => setI(k)} className={`btn !py-1 !px-2.5 ${i === k ? 'btn-soft ring-2 ring-brand/30' : 'btn-ghost'}`}><span className="han text-lg">{c}</span> <span className="text-xs">{py}</span></button>)}</div>
      <PronunciationTrainer key={i} text={LAB[i][0]} />
    </div>
  );
}

export function PinyinLessonPage() {
  const { id = '' } = useParams();
  const idx = PINYIN_LESSONS.findIndex(l => l.id === id);
  const lesson = PINYIN_LESSONS[idx];
  const { data: syl, error } = useData(getSyllables);
  const [practice, setPractice] = useState(false);
  const [seed, setSeed] = useState(0);
  const ex = useMemo(() => (syl && lesson ? lesson.build(syl) : []), [syl, lesson, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!lesson) return <ErrorBox text="Không tìm thấy bài." />;
  if (error) return <ErrorBox text={error} />;
  if (!syl) return <Loading />;
  const next = PINYIN_LESSONS[idx + 1];
  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-sm text-stone-500 mb-3"><Link to="/pinyin" className="hover:text-brand">‹ Nhập môn</Link> / Bài {idx + 1}</div>
      <h1 className="text-2xl sm:text-3xl font-bold">{lesson.title}</h1>
      <p className="text-stone-600 mb-5">{lesson.goal}</p>
      {!practice ? (
        <div className="space-y-4">
          {lesson.sections.map((s, i) => (
            <section key={i} className="card p-5">
              <h2 className="font-bold text-lg mb-1">{s.title}</h2>
              <RichText text={s.text} />
              {s.art && <ArticulationBox ids={s.art} />}
              {s.items && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mt-3">
                  {s.items.map((it, k) => (
                    <button key={k} onClick={() => it.play && speak(it.play)} className="text-left rounded-xl border border-stone-200 bg-white hover:border-brand p-3 transition">
                      <div className="font-bold text-lg">🔊 {it.label}</div>
                      {it.play && <div className="han text-xl text-stone-500">{it.play}</div>}
                      {it.note && <div className="text-xs text-stone-500 mt-1">{it.note}</div>}
                    </button>
                  ))}
                </div>
              )}
            </section>
          ))}
          <button className="btn btn-primary w-full" onClick={() => setPractice(true)}>✏️ Luyện tập & kiểm tra ({ex.length} câu)</button>
        </div>
      ) : (
        <QuizRunner key={seed} exercises={ex} mode="practice" title={lesson.title} passScore={PASS}
          onFinish={r => { recordBest('pinyin', lesson.id, r.score); addXp(5 + Math.round(r.score / 10)); }}
          extraActions={r => <>
            <button className="btn btn-ghost" onClick={() => setSeed(s => s + 1)}>Bộ câu khác</button>
            <button className="btn btn-ghost" onClick={() => setPractice(false)}>Xem lại lý thuyết</button>
            {next && r.score >= PASS ? <Link className="btn btn-primary" to={`/pinyin/${next.id}`} onClick={() => setPractice(false)}>Bài tiếp ›</Link> : !next && r.score >= PASS ? <Link className="btn btn-primary" to="/level/1">Bắt đầu HSK 1 ›</Link> : null}
          </>} />
      )}
    </div>
  );
}
