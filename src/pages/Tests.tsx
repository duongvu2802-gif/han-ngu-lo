import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getCourse, getGrammar, getReadings, getSentences, getSentencesUpTo, getWords, LEVELS, levelName, pick, shuffle, useData } from '../lib/data';
import {
  contextMeaningExercises, dictationExercises, grammarExercises, hanVietExercises, listenJudgeExercises, listeningSentenceExercises, orderSentenceExercises,
  readingExercises, readSentenceExercises, responseExercises, translateChoiceExercises, vocabExercises, type Exercise,
} from '../lib/exercises';
import { addXp, getProgress, recordAttempt, saveFixedForm, sectionScores, useProgress } from '../lib/store';
import { fmtDate, Sparkline, TestHistory } from '../components/History';
import { PASS, units } from '../lib/course';
import { ErrorBox, LevelBadge } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { QuizRunner } from '../components/Quiz';
export default function Tests() {
  const p = useProgress();
  const started = LEVELS.filter(l => Object.keys(p.lessons).some(k => k.startsWith(`L${l}-`)));
  const [lv, setLv] = useState(started.length ? Math.max(...started) : 1);
  const cards = [
    { kind: 'level', icon: '📝', ...spec('level', lv) },
    ...SKILLS.map(k => ({ kind: 'skill', icon: SKILL_INFO[k].icon, ...spec('skill', lv, k) })),
    { kind: 'review', icon: '🔁', ...spec('review', lv) },
  ];
  return (
    <div>
      <PageTitle title="Kiểm tra & Thi thử" sub="Có thể làm mỗi bài nhiều lần: chọn “đề cố định” để làm lại đúng bộ câu hỏi cũ và so sánh điểm, hoặc “đề mới” để luyện thêm. Mọi lần làm đều được lưu trên trình duyệt này." />
      <Link to="/results" className="card p-4 mb-6 flex items-center gap-3 hover:border-brand transition">
        <span className="text-2xl">📈</span>
        <span className="flex-1"><b>Lịch sử kết quả</b> <span className="text-sm text-stone-500">— biểu đồ điểm qua các lần làm, so sánh từng phần</span></span>
        <span className="text-brand">›</span>
      </Link>
      <div className="flex gap-2 flex-wrap mb-4" role="tablist" aria-label="Chọn cấp độ">
        {LEVELS.map(l => (
          <button key={l} role="tab" aria-selected={lv === l} onClick={() => setLv(l)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border-2 ${lv === l ? 'border-brand bg-brand-soft text-brand' : 'border-stone-200 bg-white text-stone-600'}`}>{levelName(l)}</button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
        {cards.map(c => {
          const a = p.attempts[c.id] || [];
          return (
            <Link key={c.id} to={c.link} className={`card p-4 hover:border-brand transition flex flex-col ${c.kind === 'level' ? 'sm:col-span-2 lg:col-span-1 bg-gradient-to-br from-white to-amber-50' : ''}`}>
              <div className="flex items-center gap-2"><span className="text-2xl">{c.icon}</span><LevelBadge lv={lv} /></div>
              <div className="font-bold mt-2">{c.title}</div>
              <div className="text-xs text-stone-500 flex-1">{c.desc} · {c.minutes} phút · đạt {c.pass}</div>
              {a.length > 0 ? (
                <div className="flex items-center gap-2 mt-2 text-xs text-stone-600"><Sparkline attempts={a} w={64} h={20} />
                  <span>{a.length} lần · gần nhất <b>{a[a.length - 1].score}</b> · cao nhất <b className={p.tests[c.id] >= c.pass ? 'text-emerald-700' : ''}>{p.tests[c.id]}</b></span></div>
              ) : <div className="text-xs text-stone-400 mt-2">Chưa làm</div>}
            </Link>
          );
        })}
      </div>
      <h2 className="font-bold text-lg mb-3">Kiểm tra chương</h2>
      <p className="text-stone-600 mb-3">Mỗi chương gồm 5 bài học. Bài kiểm tra chương nằm trong trang của từng cấp.</p>
      <div className="flex gap-2 flex-wrap">{LEVELS.map(l => <Link key={l} to={`/level/${l}`} className="btn btn-ghost">{levelName(l)} ›</Link>)}</div>
    </div>
  );
}

const SECTION = { listen: 'Phần I · Nghe hiểu', read: 'Phần II · Đọc hiểu', grammar: 'Phần III · Ngữ pháp – Viết' };
const withSection = (ex: Exercise[], s: string) => ex.map(e => ({ ...e, section: s }));
const SKILLS = ['nghe', 'tuvung', 'nguphap', 'doc'] as const;
type Skill = typeof SKILLS[number];
const SKILL_INFO: Record<Skill, { name: string; icon: string; desc: string; minutes: number }> = {
  nghe: { name: 'Nghe hiểu', icon: '🎧', desc: 'Nghe từ, nghe câu, đúng/sai, chọn câu đáp, hội thoại', minutes: 20 },
  tuvung: { name: 'Từ vựng', icon: '🔤', desc: 'Nghĩa, chữ Hán, pinyin, âm Hán Việt, từ trong ngữ cảnh', minutes: 15 },
  nguphap: { name: 'Ngữ pháp', icon: '📐', desc: 'Điểm ngữ pháp của cấp, sắp xếp câu', minutes: 20 },
  doc: { name: 'Đọc hiểu', icon: '📖', desc: 'Hiểu câu, dịch Việt → Trung, chọn câu đáp, bài đọc', minutes: 25 },
};

/** Everything needed to show, run and record one kind of test. */
function spec(kind: string, lv: number, param?: string | number) {
  if (kind === 'unit') return { id: `unit-${lv}-${param}`, title: `Kiểm tra chương ${param} · ${levelName(lv)}`, desc: 'Từ vựng, nghe, đọc, ngữ pháp của 5 bài', minutes: 20, pass: PASS, link: `/test/unit/${lv}/${param}`, back: `/level/${lv}` };
  if (kind === 'skill') { const k = SKILL_INFO[param as Skill]; return { id: `skill-${param}-${lv}`, title: `Kiểm tra ${k.name} · ${levelName(lv)}`, desc: k.desc, minutes: k.minutes, pass: 60, link: `/test/skill/${lv}/${param}`, back: '/tests' }; }
  if (kind === 'review') return { id: `review-${lv}`, title: `Ôn tập các bài đã học · ${levelName(lv)}`, desc: 'Trộn từ vựng, ngữ pháp, nghe, đọc từ các bài bạn đã học', minutes: 20, pass: PASS, link: `/test/review/${lv}`, back: '/tests' };
  return { id: `level-${lv}`, title: `Thi thử ${levelName(lv)}`, desc: 'Đề mô phỏng HSK: Nghe · Đọc · Ngữ pháp – Viết', minutes: lv <= 2 ? 30 : lv <= 4 ? 40 : 50, pass: 60, link: `/test/level/${lv}`, back: '/tests' };
}

async function levelData(lv: number) {
  const [words, sent, grammar, readings, sentAll] = await Promise.all([getWords(lv), getSentences(lv), getGrammar(lv), getReadings(lv), getSentencesUpTo(lv)]);
  return { words, sent, grammar, readings, sentAll, known: new Set(words.map(w => w.s)) };
}

async function buildLevelTest(lv: number): Promise<Exercise[]> {
  const { words, sent, grammar, readings, sentAll, known } = await levelData(lv);
  const low = lv <= 2;
  const dlg = shuffle(readings.filter(r => r.type === 'dialogue')), psg = shuffle(readings.filter(r => r.type === 'passage'));
  const listen = [
    ...vocabExercises(pick(words, 6), words, { types: ['listen'] }).slice(0, low ? 5 : 3),
    ...listenJudgeExercises(sent.pool, sent.sentences, low ? 4 : 2),
    ...listeningSentenceExercises(sent.pool, sent.sentences, low ? 4 : 6),
    ...responseExercises(readings, 3, true),
  ];
  const listenDialog = dlg[0] ? readingExercises(dlg[0], true).slice(0, 4) : [];
  const read = [
    ...vocabExercises(pick(words.filter(w => w.ex.length), 6), words, { sentences: sentAll, types: ['cloze', 'meaning'] }).slice(0, 6),
    ...contextMeaningExercises(words, words, sentAll, 3),
    ...readSentenceExercises(sent.pool, sent.sentences, 3),
    ...translateChoiceExercises(sent.pool, sent.sentences, 3),
    ...responseExercises(readings.filter(r => r !== dlg[0]), 2),
  ];
  const passage = (psg[0] || dlg[1]) ? readingExercises(psg[0] || dlg[1]) : [];
  const short = sent.pool.map(id => sent.sentences[id]).filter(x => x && x.zh.length <= (low ? 8 : 12));
  const gram = [
    ...grammarExercises(grammar, low ? 8 : 12),
    ...orderSentenceExercises(sent.pool, sent.sentences, known, 4),
    ...(low ? vocabExercises(pick(words, 3), words, { types: ['type'] }) : dictationExercises(short, 2)),
  ];
  return [...withSection(shuffle(listen), SECTION.listen), ...withSection(listenDialog, SECTION.listen),
    ...withSection(shuffle(read), SECTION.read), ...withSection(passage, SECTION.read), ...withSection(shuffle(gram), SECTION.grammar)];
}

async function buildSkillTest(lv: number, skill: Skill): Promise<Exercise[]> {
  const { words, sent, grammar, readings, sentAll, known } = await levelData(lv);
  const low = lv <= 2;
  if (skill === 'nghe') {
    const dlg = shuffle(readings.filter(r => r.type === 'dialogue'));
    return [
      ...withSection(vocabExercises(pick(words, 8), words, { types: ['listen'] }).slice(0, low ? 6 : 4), 'Nghe từ'),
      ...withSection(listenJudgeExercises(sent.pool, sent.sentences, low ? 5 : 4), 'Nghe đúng/sai'),
      ...withSection(listeningSentenceExercises(sent.pool, sent.sentences, 6), 'Nghe hiểu câu'),
      ...withSection(responseExercises(readings, 4, true), 'Chọn câu đáp'),
      ...withSection(dlg.slice(0, 2).flatMap(r => readingExercises(r, true).slice(0, 3)), 'Hội thoại'),
    ];
  }
  if (skill === 'tuvung') {
    const ws = pick(words, 24);
    const one = (types: string[], list: typeof ws) => { const m = new Map<string, Exercise>(); vocabExercises(list, words, { sentences: sentAll, types }).forEach(e => { if (e.tag?.word && !m.has(e.tag.word)) m.set(e.tag.word, e); }); return [...m.values()]; };
    return [
      ...withSection(one(['meaning'], ws.slice(0, 6)), 'Nghĩa của từ'),
      ...withSection(one(['hanzi'], ws.slice(6, 12)), 'Chọn chữ Hán'),
      ...withSection(one(['pinyin'], ws.slice(12, 16)), 'Pinyin'),
      ...withSection(hanVietExercises(ws.slice(16, 24), words, 4), 'Âm Hán Việt'),
      ...withSection(contextMeaningExercises(pick(words, 30), words, sentAll, 4), 'Từ trong ngữ cảnh'),
      ...withSection(one(['cloze'], pick(words.filter(w => w.ex.length), 12)).slice(0, 6), 'Điền từ'),
    ];
  }
  if (skill === 'nguphap') return [
    ...withSection(grammarExercises(grammar, 20), 'Điểm ngữ pháp'),
    ...withSection(orderSentenceExercises(sent.pool, sent.sentences, known, 5), 'Sắp xếp câu'),
  ];
  const psg = shuffle(readings);
  return [
    ...withSection(readSentenceExercises(sent.pool, sent.sentences, 5), 'Hiểu câu'),
    ...withSection(translateChoiceExercises(sent.pool, sent.sentences, 5), 'Dịch Việt → Trung'),
    ...withSection(responseExercises(readings, 4), 'Chọn câu đáp'),
    ...withSection(contextMeaningExercises(pick(words, 30), words, sentAll, 3), 'Từ trong ngữ cảnh'),
    ...withSection(psg.slice(0, 2).flatMap(r => readingExercises(r)), 'Bài đọc'),
  ];
}

/** Mixed review of the lessons the learner has studied in this level (lessons with a recorded score). */
async function buildReviewTest(lv: number): Promise<Exercise[]> {
  const [course, words, grammar, sentAll, readings] = await Promise.all([getCourse(), getWords(lv), getGrammar(lv), getSentencesUpTo(lv), getReadings(lv)]);
  const done = new Set(Object.keys(getProgress().lessons));
  const lessons = course.find(c => c.level === lv)!.lessons.filter(l => done.has(l.id));
  if (!lessons.length) throw new Error(`Bạn chưa học bài nào của ${levelName(lv)}. Hãy học (và làm bài kiểm tra cuối) ít nhất một bài, rồi quay lại để ôn tập.`);
  const ids = new Set(lessons.flatMap(l => l.words)), gnos = new Set(lessons.flatMap(l => l.grammar));
  const lw = words.filter(w => ids.has(w.id));
  const exIds = [...new Set(lw.flatMap(w => w.ex))].filter(sid => sentAll[sid]?.vi);
  const v = vocabExercises(pick(lw, 20), words, { sentences: sentAll, types: ['meaning', 'hanzi', 'listen', 'pinyin', 'cloze'] });
  const perWord = new Map<string, Exercise>(); v.forEach(e => { if (e.tag?.word && !perWord.has(e.tag.word)) perWord.set(e.tag.word, e); });
  const R = new Set(lessons.map(l => course.find(c => c.level === lv)!.readings[Math.floor(((l.idx - 1) * course.find(c => c.level === lv)!.readings.length) / course.find(c => c.level === lv)!.lessons.length)]));
  return [
    ...withSection(shuffle([...perWord.values(), ...hanVietExercises(lw, words, 2)]), 'Từ vựng'),
    ...withSection([...listenJudgeExercises(exIds, sentAll, 2), ...listeningSentenceExercises(exIds, sentAll, 3)], 'Nghe'),
    ...withSection(shuffle([...readSentenceExercises(exIds, sentAll, 2), ...translateChoiceExercises(exIds, sentAll, 2), ...responseExercises(readings.filter(r => R.has(r.id)), 2)]), 'Đọc'),
    ...withSection(shuffle([...grammarExercises(grammar.filter(g => gnos.has(g.no)), 8), ...orderSentenceExercises(exIds, sentAll, new Set(words.map(w => w.s)), 2)]), 'Ngữ pháp – Viết'),
  ];
}
async function buildUnitTest(lv: number, unit: number): Promise<Exercise[]> {
  const [course, words, grammar, sentAll] = await Promise.all([getCourse(), getWords(lv), getGrammar(lv), getSentencesUpTo(lv)]);
  const u = units(course.find(c => c.level === lv)!).find(x => x.idx === unit);
  if (!u) throw new Error('Không tìm thấy chương');
  const ids = new Set(u.lessons.flatMap(l => l.words));
  const uw = words.filter(w => ids.has(w.id));
  const gnos = new Set(u.lessons.flatMap(l => l.grammar));
  const v = vocabExercises(pick(uw, 20), words, { sentences: sentAll, types: ['meaning', 'hanzi', 'listen', 'pinyin', 'cloze', 'order'] });
  const perWord = new Map<string, Exercise>(); v.forEach(e => { if (e.tag?.word && !perWord.has(e.tag.word)) perWord.set(e.tag.word, e); });
  const exIds = [...new Set(uw.flatMap(w => w.ex))].filter(sid => sentAll[sid]?.vi);
  return [
    ...withSection(shuffle([...perWord.values(), ...hanVietExercises(uw, words, 2)]), 'Từ vựng'),
    ...withSection([...listenJudgeExercises(exIds, sentAll, 2), ...listeningSentenceExercises(exIds, sentAll, 3)], 'Nghe'),
    ...withSection(shuffle([...readSentenceExercises(exIds, sentAll, 2), ...translateChoiceExercises(exIds, sentAll, 2), ...contextMeaningExercises(uw, words, sentAll, 2)]), 'Đọc'),
    ...withSection(shuffle([...grammarExercises(grammar.filter(g => gnos.has(g.no)), 10), ...orderSentenceExercises(exIds, sentAll, new Set(words.map(w => w.s)), 2)]), 'Ngữ pháp – Viết'),
  ];
}

export function TestPage() {
  const { kind = '', lv: lvS, unit: param } = useParams();
  const lv = Number(lvS) || 1;
  if (kind === 'skill' && !SKILLS.includes(param as Skill)) return <Navigate to="/tests" replace />;
  if (!['level', 'unit', 'skill', 'review'].includes(kind)) return <Navigate to="/tests" replace />;
  return <FixedTest key={`${kind}-${lv}-${param}`} kind={kind} lv={lv} param={kind === 'unit' ? Number(param) || 1 : param} />;
}

function FixedTest({ kind, lv, param }: { kind: string; lv: number; param?: string | number }) {
  const [seed, setSeed] = useState(0);
  const [running, setRunning] = useState<Exercise[] | null>(null);
  const [runForm, setRunForm] = useState<number | undefined>();
  const { data, error } = useData(() => (kind === 'level' ? buildLevelTest(lv) : kind === 'unit' ? buildUnitTest(lv, Number(param)) : kind === 'skill' ? buildSkillTest(lv, param as Skill) : buildReviewTest(lv)), [kind, lv, param, seed]);
  const p = useProgress();
  const { id, minutes, pass, title, link, back } = spec(kind, lv, param);
  const fixed = p.fixedForms[id];
  const [useFixed, setUseFixed] = useState(kind !== 'review');
  const attempts = p.attempts[id] || [];
  const fixedRuns = fixed ? attempts.filter(a => a.form === fixed.created).length : 0;
  if (error) return <ErrorBox text={error} />;

  if (running) return (
    <QuizRunner exercises={running} mode="test" timeLimit={minutes * 60} title={title} passScore={pass}
      onFinish={r => {
        recordAttempt(id, { title, link, pass }, { at: Date.now(), score: r.score, correct: r.correct, total: r.total, secs: r.secs, sections: sectionScores(running, r.wrong), form: runForm });
        addXp(15 + Math.round(r.score / 5));
      }}
      resultBelow={() => <div className="max-w-3xl mx-auto mt-6"><h2 className="font-bold text-lg mb-3">📈 Lịch sử bài này</h2><TestHistory id={id} pass={pass} compact /></div>}
      extraActions={() => <><button className="btn btn-ghost" onClick={() => { setRunning(null); setSeed(s => s + 1); }}>Chọn đề khác</button><Link className="btn btn-primary" to={back}>Xong</Link></>} />
  );

  const start = () => {
    if (useFixed) {
      const form = fixed || (data ? saveFixedForm(id, data) : null);
      if (!form) return;
      setRunForm(form.created); setRunning(structuredClone(form.exercises));
    } else if (data) { setRunForm(undefined); setRunning(data); }
  };
  const regenerate = () => {
    if (!data || !confirm('Tạo bộ câu hỏi cố định mới? Các lần làm cũ vẫn được giữ trong lịch sử, nhưng sẽ không còn so sánh trực tiếp được với đề mới.')) return;
    saveFixedForm(id, data); setSeed(s => s + 1);
  };
  const count = useFixed && fixed ? fixed.exercises.length : data?.length;
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="max-w-xl mx-auto card p-6 sm:p-8">
        <Link to={back} className="text-sm text-stone-500">‹ Quay lại</Link>
        <h1 className="text-2xl font-bold mt-2">{title}</h1>
        <ul className="mt-4 space-y-1 text-stone-700">
          <li>📋 {count ?? '…'} câu hỏi</li>
          <li>⏱ Thời gian: {minutes} phút</li>
          <li>✅ Điểm đạt: {pass}/100</li>
          {kind === 'level' && <li>🎧 Phần nghe dùng loa/tai nghe — có thể bấm nghe lại</li>}
          <li>📝 Không hiện đáp án trong lúc làm, xem lại câu sai khi nộp bài</li>
          <li>💾 Mỗi lần làm đều được lưu lại để theo dõi tiến bộ</li>
        </ul>
        <fieldset className="mt-5 space-y-2">
          <legend className="text-sm font-semibold mb-1">Chọn đề</legend>
          <label className={`flex gap-3 items-start p-3 rounded-xl border cursor-pointer ${useFixed ? 'border-brand bg-brand-soft' : 'border-stone-200'}`}>
            <input type="radio" name="form" className="mt-1" checked={useFixed} onChange={() => setUseFixed(true)} />
            <span><b>Đề cố định</b> <span className="text-xs chip bg-stone-100 text-stone-600">nên dùng để đo tiến bộ</span><br />
              <span className="text-sm text-stone-600">{fixed ? <>Cùng bộ câu hỏi mỗi lần (tạo ngày {fmtDate(fixed.created)}, đã làm {fixedRuns} lần) — so sánh điểm chính xác.</> : <>Bộ câu hỏi được tạo ở lần làm đầu tiên và giữ nguyên cho các lần sau — so sánh điểm chính xác.</>}</span>
              {fixed && <button type="button" className="block text-xs text-brand mt-1" onClick={regenerate}>Tạo bộ câu hỏi cố định mới</button>}
            </span>
          </label>
          <label className={`flex gap-3 items-start p-3 rounded-xl border cursor-pointer ${!useFixed ? 'border-brand bg-brand-soft' : 'border-stone-200'}`}>
            <input type="radio" name="form" className="mt-1" checked={!useFixed} onChange={() => setUseFixed(false)} />
            <span><b>Đề mới ngẫu nhiên</b><br /><span className="text-sm text-stone-600">Câu hỏi khác mỗi lần, cùng cấu trúc và độ khó — luyện tập, kết quả vẫn được lưu.</span></span>
          </label>
        </fieldset>
        <button className="btn btn-primary w-full mt-6" disabled={!data && !(useFixed && fixed)} onClick={start}>{!data && !(useFixed && fixed) ? 'Đang tạo đề…' : 'Bắt đầu làm bài'}</button>
      </div>
      {attempts.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-3"><h2 className="font-bold text-lg">📈 Kết quả các lần trước</h2><Link to={`/results/${encodeURIComponent(id)}`} className="text-sm text-brand">Xem chi tiết ›</Link></div>
          <TestHistory id={id} pass={pass} compact />
        </section>
      )}
    </div>
  );
}
