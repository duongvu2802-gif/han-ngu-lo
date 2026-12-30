import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getCourse, getGrammar, getReadings, getSentencesUpTo, getWords, levelName, shuffle, useData } from '../lib/data';
import { addCards, addXp, recordAttempt, recordBest, reviewCard, Rating, sectionScores, useProgress } from '../lib/store';
import { TestHistory } from '../components/History';
import { contextMeaningExercises, grammarExercises, hanVietExercises, listenJudgeExercises, listeningSentenceExercises, orderSentenceExercises, readSentenceExercises, responseExercises, translateChoiceExercises, vocabExercises, type Exercise } from '../lib/exercises';
import { PASS } from '../lib/course';
import { ErrorBox, LevelBadge, Loading } from '../components/Han';
import WordCard, { SentenceView } from '../components/WordCard';
import GrammarCard from '../components/GrammarCard';
import { QuizRunner, type QuizResult } from '../components/Quiz';
import { speak } from '../lib/speech';

const STEPS = ['Từ mới', 'Câu mẫu', 'Ngữ pháp', 'Luyện tập', 'Kiểm tra'];
const withSection = (ex: Exercise[], section: string) => ex.map(e => ({ ...e, section }));

export default function LessonPage() {
  const { id = '' } = useParams();
  const lv = Number(id.match(/^L(\d)/)?.[1] || 1);
  const nav = useNavigate();
  const p = useProgress();
  const [step, setStep] = useState(0);
  const { data, error } = useData(async () => {
    const [course, words, grammar, sentences, readings] = await Promise.all([getCourse(), getWords(lv), getGrammar(lv), getSentencesUpTo(lv), getReadings(lv)]);
    const level = course.find(c => c.level === lv)!;
    const lesson = level.lessons.find(l => l.id === id);
    if (!lesson) throw new Error('Không tìm thấy bài học');
    const byId = new Map(words.map(w => [w.id, w]));
    const lw = lesson.words.map(w => byId.get(w)!).filter(Boolean);
    // example sentences of this lesson's words (all now have Vietnamese), plus the level's reading for this stretch of lessons
    const exIds = [...new Set(lw.flatMap(w => w.ex))].filter(sid => sentences[sid]?.vi);
    const R = level.readings.length, ri = R ? Math.min(R - 1, Math.floor(((lesson.idx - 1) * R) / level.lessons.length)) : -1;
    const reading = ri >= 0 ? readings.find(r => r.id === level.readings[ri]) : undefined;
    return { level, lesson, words: lw, pool: words, grammar: grammar.filter(g => lesson.grammar.includes(g.no)), sentences, exIds, reading, readings };
  }, [id]);

  const [seed, setSeed] = useState(0);
  const practice = useMemo<Exercise[]>(() => {
    if (!data) return [];
    const known = new Set(data.pool.map(w => w.s));
    const { words: lw, pool, sentences, exIds } = data;
    return shuffle([
      ...vocabExercises(lw, pool, { sentences, known, speak: false }),
      ...hanVietExercises(lw, pool, 3),
      ...contextMeaningExercises(lw, pool, sentences, 2),
      ...listeningSentenceExercises(exIds, sentences, 2),
      ...translateChoiceExercises(exIds, sentences, 2),
      ...grammarExercises(data.grammar, 8),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, seed]);
  const test = useMemo<Exercise[]>(() => {
    if (!data) return [];
    const known = new Set(data.pool.map(w => w.s));
    const v = vocabExercises(data.words, data.pool, { sentences: data.sentences, known, types: ['meaning', 'hanzi', 'listen', 'pinyin', 'cloze'] });
    // one vocab question per word (first generated), then listening / reading / grammar–writing parts built from the lesson's sentences
    const perWord = new Map<string, Exercise>(); v.forEach(e => { if (e.tag?.word && !perWord.has(e.tag.word)) perWord.set(e.tag.word, e); });
    const { sentences, exIds } = data;
    const nghe = [...listenJudgeExercises(exIds, sentences, 2), ...listeningSentenceExercises(exIds, sentences, 2)];
    const doc = [...readSentenceExercises(exIds, sentences, 2), ...translateChoiceExercises(exIds, sentences, 1), ...contextMeaningExercises(data.words, data.pool, sentences, 1),
      ...(data.reading ? responseExercises([data.reading], 1) : [])];
    const viet = [...grammarExercises(data.grammar, Math.max(3, data.grammar.length * 2)), ...orderSentenceExercises(exIds, sentences, known, 2)];
    return [...withSection(shuffle([...perWord.values()]), 'Từ vựng'), ...withSection(nghe, 'Nghe'), ...withSection(shuffle(doc), 'Đọc'), ...withSection(shuffle(viet), 'Ngữ pháp – Viết')];
  }, [data]);

  if (error) return <ErrorBox text={error} />;
  if (!data) return <Loading />;
  const { level, lesson, words, grammar } = data;
  const nextLesson = level.lessons[lesson.idx];
  const best = p.lessons[lesson.id];

  const onTestDone = (r: QuizResult) => {
    recordBest('lessons', lesson.id, r.score);
    recordAttempt(`lesson-${lesson.id}`, { title: `Kiểm tra cuối bài ${lesson.idx} · ${levelName(lv)}`, link: `/lesson/${lesson.id}`, pass: PASS },
      { at: Date.now(), score: r.score, correct: r.correct, total: r.total, secs: r.secs, sections: sectionScores(test, r.wrong) });
    addXp(10 + Math.round(r.score / 5));
    if (r.score >= PASS) addCards(words.map(w => w.id));
    for (const e of r.wrong) if (e.tag?.word && p.cards[e.tag.word]) reviewCard(e.tag.word, Rating.Again);
  };

  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-stone-500 mb-2">
        <Link to={`/level/${lv}`} className="hover:text-brand">‹ {levelName(lv)}</Link><span>/</span><span>Bài {lesson.idx}</span>
      </div>
      <div className="flex items-center gap-3 flex-wrap mb-5">
        <h1 className="text-2xl sm:text-3xl font-bold flex-1">Bài {lesson.idx} <span className="text-stone-400 font-normal text-lg">/ {level.lessons.length}</span></h1>
        <LevelBadge lv={lv} />
        {best !== undefined && <span className={`chip ${best >= PASS ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>Điểm cao nhất {best}</span>}
      </div>
      <div className="grid grid-cols-5 gap-2 mb-6">
        {STEPS.map((s, i) => (
          <button key={s} onClick={() => setStep(i)} className={`rounded-xl py-2 text-sm font-semibold border-2 ${step === i ? 'border-brand bg-brand-soft text-brand' : 'border-stone-200 bg-white text-stone-500'}`}>
            <span className="hidden sm:inline">{i + 1}. </span>{s}
          </button>
        ))}
      </div>

      {step === 0 && (
        <div className="space-y-3">
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-ghost" onClick={() => { let i = 0; const go = () => { if (i < words.length) speak(words[i++].s, { onEnd: () => setTimeout(go, 600) }); }; go(); }}>🔊 Nghe tất cả</button>
            <span className="text-sm text-stone-500 self-center">Bấm vào chữ để xem ví dụ và thứ tự nét. Màu chữ pinyin thể hiện thanh điệu: <b className="text-t1">1</b> <b className="text-t2">2</b> <b className="text-t3">3</b> <b className="text-t4">4</b> <b className="text-t5">nhẹ</b></span>
          </div>
          {words.map(w => <WordCard key={w.id} w={w} sentences={data.sentences} />)}
          <div className="flex justify-end"><button className="btn btn-primary" onClick={() => setStep(1)}>Tiếp: Câu mẫu ›</button></div>
        </div>
      )}
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex gap-2 flex-wrap items-center">
            <button className="btn btn-ghost" onClick={() => { const list = data.exIds.slice(0, 15); let i = 0; const go = () => { if (i < list.length) speak(data.sentences[list[i++]].zh, { onEnd: () => setTimeout(go, 900) }); }; go(); }}>🔊 Nghe tất cả</button>
            <span className="text-sm text-stone-500">Câu ví dụ dùng từ mới của bài. Nghe, đọc theo và chú ý cách dùng từ trong câu.</span>
          </div>
          {data.exIds.length ? (
            <div className="card divide-y divide-stone-100">
              {data.exIds.slice(0, 15).map(sid => <div key={sid} className="p-4"><SentenceView s={data.sentences[sid]} /></div>)}
            </div>
          ) : <div className="card p-6 text-stone-500">Chưa có câu ví dụ cho các từ của bài này.</div>}
          {data.reading && (
            <Link to={`/reading/${data.reading.id}`} className="card p-4 flex items-center gap-3 hover:border-brand transition">
              <span className="text-2xl">{data.reading.type === 'dialogue' ? '💬' : '📖'}</span>
              <span className="flex-1"><span className="text-xs text-stone-500">{data.reading.type === 'dialogue' ? 'Hội thoại' : 'Bài đọc'} của chặng này</span><br /><b className="han">{data.reading.titleZh}</b> · {data.reading.title}</span>
              {p.readings[data.reading.id] !== undefined && <span className="chip bg-emerald-100 text-emerald-800">{p.readings[data.reading.id]} điểm</span>}
              <span className="text-brand">›</span>
            </Link>
          )}
          <div className="flex justify-end"><button className="btn btn-primary" onClick={() => setStep(grammar.length ? 2 : 3)}>Tiếp: {grammar.length ? 'Ngữ pháp' : 'Luyện tập'} ›</button></div>
        </div>
      )}
      {step === 2 && (
        <div className="space-y-4">
          {grammar.length ? grammar.map(g => <GrammarCard key={g.no} g={g} />) : <div className="card p-6 text-stone-500">Bài này không có điểm ngữ pháp mới — hãy chuyển sang luyện tập.</div>}
          <div className="flex justify-end"><button className="btn btn-primary" onClick={() => setStep(3)}>Tiếp: Luyện tập ›</button></div>
        </div>
      )}
      {step === 3 && (
        <QuizRunner key={`p${seed}`} exercises={practice} mode="practice" title="Luyện tập" source={`Bài ${lesson.idx} · ${levelName(lv)}`} passScore={0}
          onFinish={r => addXp(5 + Math.round(r.score / 10))}
          extraActions={() => <>
            <button className="btn btn-ghost" onClick={() => setSeed(s => s + 1)}>Bộ bài tập khác</button>
            <button className="btn btn-ghost" onClick={() => setStep(5)}>🎤 Luyện phát âm</button>
            <button className="btn btn-primary" onClick={() => setStep(4)}>Làm bài kiểm tra ›</button>
          </>} />
      )}
      {step === 4 && (
        <QuizRunner exercises={test} mode="test" title="Kiểm tra cuối bài" source={`Bài ${lesson.idx} · ${levelName(lv)}`} passScore={PASS} onFinish={onTestDone}
          resultBelow={() => <div className="max-w-3xl mx-auto mt-6"><h2 className="font-bold text-lg mb-3">📈 Các lần kiểm tra bài này</h2><TestHistory id={`lesson-${lesson.id}`} pass={PASS} compact /></div>}
          extraActions={r => r.score >= PASS && nextLesson
            ? <button className="btn btn-primary" onClick={() => { setStep(0); nav(`/lesson/${nextLesson.id}`); }}>Bài tiếp theo ›</button>
            : r.score >= PASS ? <Link className="btn btn-primary" to={`/level/${lv}`}>Về trang cấp độ</Link> : <button className="btn btn-primary" onClick={() => setStep(0)}>Ôn lại từ mới</button>} />
      )}
      {step === 5 && (
        <QuizRunner exercises={words.map(w => ({ id: `sp-${w.id}`, kind: 'speak' as const, instr: 'Đọc to từ này', zh: w.s, vi: w.vi.slice(0, 2).join('; '), tag: { word: w.id } }))} mode="practice" title="Luyện nói" passScore={0}
          onFinish={() => addXp(5)} extraActions={() => <button className="btn btn-primary" onClick={() => setStep(4)}>Làm bài kiểm tra ›</button>} />
      )}
      {step >= 4 && best === undefined && <p className="text-xs text-stone-400 text-center mt-4">Đạt từ {PASS} điểm để hoàn thành bài; các từ của bài sẽ được đưa vào mục Ôn tập.</p>}
    </div>
  );
}
