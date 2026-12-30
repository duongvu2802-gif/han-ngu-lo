import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageTitle } from '../components/Layout';
import { QuizRunner } from '../components/Quiz';
import { ErrorBox, Loading, SpeakButton } from '../components/Han';
import { getChars, pick, shuffle, useData } from '../lib/data';
import type { Exercise } from '../lib/exercises';
import { markSyllable, stripTones, TONE_CLASS } from '../lib/pinyin';
import { addXp } from '../lib/store';
import type { CharInfo } from '../lib/types';
import {
  crossTab, FALSE_FRIENDS, isEntering, pyFinal, pyInitial, pyTone, TONE_RULES, toneAccuracy, toneRuleOf, usable, vnOnset, vnRhyme, type Row,
} from '../lib/hanviet';

const TABS = [
  { id: 'tone', label: 'Thanh điệu' },
  { id: 'onset', label: 'Phụ âm đầu' },
  { id: 'rhyme', label: 'Vần' },
  { id: 'false', label: 'Từ dễ hiểu nhầm' },
  { id: 'quiz', label: 'Luyện đoán' },
] as const;
type Tab = typeof TABS[number]['id'];

const toneLabel = (t: string | number) => (Number(t) === 5 ? 'thanh nhẹ' : `thanh ${t}`);
const sampleMark = (t: number) => markSyllable('a', t);

/** Example characters, each linking to its detail page. */
function Examples({ cs, show = 'py' }: { cs: CharInfo[]; show?: 'py' | 'hv' | 'both' }) {
  return (
    <span className="inline-flex flex-wrap gap-x-2 gap-y-0.5">
      {cs.map(c => (
        <Link key={c.c} to={`/hanzi/${c.c}`} className="hover:bg-amber-50 rounded px-0.5" title={`${c.c} · ${c.hv} · ${c.py}`}>
          <span className="han text-lg">{c.c}</span>{' '}
          <span className="text-xs text-stone-500">{show !== 'py' && c.hv}{show === 'both' && ' · '}{show !== 'hv' && c.py}</span>
        </Link>
      ))}
    </span>
  );
}

/** A horizontal 100% bar showing how a group splits (top shares labelled in the legend next to it). */
function ShareBar({ dist, label }: { dist: Row['dist']; label: (k: string) => string }) {
  const main = dist[0];
  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="w-28 sm:w-40 h-2.5 bg-stone-100 rounded-full overflow-hidden shrink-0">
          <div className="h-full bg-brand rounded-full" style={{ width: `${main.pct}%` }} />
        </div>
        <div className="text-sm"><b>{label(main.key)}</b> <span className="tabular-nums">{main.pct}%</span></div>
      </div>
      {dist.length > 1 && <div className="text-xs text-stone-500 mt-0.5">còn lại: {dist.slice(1).map(d => `${label(d.key)} ${d.pct}%`).join(' · ')}</div>}
    </div>
  );
}

export default function HanVietPage() {
  const { data, error } = useData(getChars);
  const [tab, setTab] = useState<Tab>('tone');
  const chars = useMemo(() => (data ? usable(data) : []), [data]);
  if (error) return <ErrorBox text={error} />;
  if (!data) return <Loading />;
  const acc = toneAccuracy(chars);
  return (
    <div>
      <PageTitle title="Cầu nối Hán Việt" sub="Khoảng 60–70% từ vựng tiếng Việt là từ Hán Việt. Âm Hán Việt và pinyin cùng một gốc nên biến đổi theo quy luật — biết quy luật thì nhìn âm Hán Việt có thể đoán được cách đọc tiếng Trung." />
      <div className="card p-4 mb-5 text-sm text-stone-700 bg-amber-50/60 border-amber-200">
        Mọi tỉ lệ dưới đây được <b>tính trực tiếp</b> từ {chars.length.toLocaleString('vi-VN')} chữ Hán HSK có một âm Hán Việt và một cách đọc. Chỉ riêng quy luật thanh điệu đã đoán đúng thanh của <b>{acc.pct}%</b> số chữ ({acc.ok.toLocaleString('vi-VN')}/{acc.n.toLocaleString('vi-VN')}). Quy luật là xu hướng, không tuyệt đối — luôn kiểm tra lại bằng từ điển.
      </div>
      <div className="flex flex-wrap gap-1.5 mb-5" role="tablist">
        {TABS.map(t => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-sm ${tab === t.id ? 'bg-brand text-white font-semibold' : 'bg-white border border-stone-200 text-stone-700 hover:border-stone-400'}`}>{t.label}</button>
        ))}
      </div>
      {tab === 'tone' && <ToneTab chars={chars} />}
      {tab === 'onset' && <OnsetTab chars={chars} />}
      {tab === 'rhyme' && <RhymeTab chars={chars} />}
      {tab === 'false' && <FalseFriends />}
      {tab === 'quiz' && <QuizTab chars={chars} />}
    </div>
  );
}

function ToneTab({ chars }: { chars: CharInfo[] }) {
  const rows = useMemo(() => new Map(crossTab(chars, c => toneRuleOf(c.hv).id, c => String(pyTone(c.py)), 3, 4).map(r => [r.key, r])), [chars]);
  return (
    <div className="space-y-4">
      <div className="card p-4 text-sm text-stone-700 space-y-1">
        <div><b>Vì sao có quy luật?</b> Tiếng Hán cổ có 4 loại thanh (bình, thượng, khứ, nhập). Tiếng Việt và tiếng Phổ thông mỗi bên tách các thanh đó theo cách riêng, nên giữa hai bên vẫn còn sự tương ứng.</div>
        <div><b>Phụ âm vang</b> là m, n, nh, ng, l, v, d. <b>Âm tắc</b> là âm tiết kết thúc bằng -p, -t, -c, -ch (ví dụ: bát, quốc, học) — tiếng Phổ thông đã mất các âm cuối này.</div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-stone-500 border-b border-stone-200">
            <th className="p-3">Âm Hán Việt</th><th className="p-3">Thường đọc là</th><th className="p-3">Tỉ lệ khớp</th><th className="p-3">Ví dụ</th>
          </tr></thead>
          <tbody>
            {TONE_RULES.map(rule => {
              const r = rows.get(rule.id); if (!r) return null;
              const hit = rule.tone == null ? null : r.dist.find(d => Number(d.key) === rule.tone);
              const ex = (hit ?? r.dist[0]).ex;
              return (
                <tr key={rule.id} className="border-b border-stone-100 align-top">
                  <td className="p-3">{rule.when}<div className="text-xs text-stone-400">{r.n} chữ</div></td>
                  <td className="p-3 whitespace-nowrap">{rule.tone == null ? <span className="text-stone-500">khó đoán</span> : <b className={TONE_CLASS[rule.tone]}>{toneLabel(rule.tone)} ({sampleMark(rule.tone)})</b>}</td>
                  <td className="p-3 min-w-56"><ShareBar dist={hit ? [hit, ...r.dist.filter(d => d !== hit)] : r.dist} label={toneLabel} /></td>
                  <td className="p-3"><Examples cs={ex} show="both" /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="card p-4 text-sm">
        <b>Mẹo nhớ nhanh:</b> huyền → thanh 2 · hỏi → thanh 3 · sắc, nặng → thanh 4 · ngang → thanh 1 (nếu bắt đầu bằng m/n/nh/ng/l/v/d thì thanh 2). Ví dụ: 茶 <i>trà</i> → chá, 好 <i>hảo</i> → hǎo, 爱 <i>ái</i> → ài, 大 <i>đại</i> → dà, 天 <i>thiên</i> → tiān, 来 <i>lai</i> → lái.
      </div>
    </div>
  );
}

const onsetName = (o: string) => (o ? `${o}-` : '(nguyên âm)');
const pyIniName = (i: string) => (i ? `${i}-` : '(không phụ âm)');

function OnsetTab({ chars }: { chars: CharInfo[] }) {
  const rows = useMemo(() => crossTab(chars, c => vnOnset(c.hv), c => pyInitial(c.py), 3, 3).filter(r => r.n >= 10), [chars]);
  return (
    <div className="space-y-4">
      <div className="card p-4 text-sm text-stone-700">Một phụ âm đầu Hán Việt thường ứng với 1–3 phụ âm pinyin. Trước <b>i, ü</b>, các âm g/k/h và z/c/s của tiếng Phổ thông chuyển thành <b>j, q, x</b> — vì vậy c-, kh-, h-, t- của Hán Việt hay ứng với j-, q-, x-.</div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-stone-500 border-b border-stone-200"><th className="p-3">Hán Việt</th><th className="p-3">Pinyin</th><th className="p-3">Ví dụ</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.key} className="border-b border-stone-100 align-top">
                <td className="p-3 font-semibold whitespace-nowrap">{onsetName(r.key)}<div className="text-xs font-normal text-stone-400">{r.n} chữ</div></td>
                <td className="p-3 min-w-56"><ShareBar dist={r.dist} label={pyIniName} /></td>
                <td className="p-3">{r.dist.slice(0, 2).map(d => <div key={d.key}><span className="text-xs text-stone-400 mr-1">{pyIniName(d.key)}</span><Examples cs={d.ex} show="both" /></div>)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RhymeTab({ chars }: { chars: CharInfo[] }) {
  const rows = useMemo(() => crossTab(chars, c => vnRhyme(c.hv), c => pyFinal(c.py), 3, 2).filter(r => r.n >= 15), [chars]);
  // General rules, measured on the data.
  const general = useMemo(() => {
    const share = (sel: (c: CharInfo) => boolean, ok: (c: CharInfo) => boolean) => { const s = chars.filter(sel); return { n: s.length, pct: s.length ? Math.round((100 * s.filter(ok).length) / s.length) : 0 }; };
    return [
      { rule: '-m → -n', ex: '南 nam → nán, 三 tam → sān, 心 tâm → xīn', ...share(c => /m$/.test(vnRhyme(c.hv)), c => /n$/.test(pyFinal(c.py))) },
      { rule: '-nh → -ng', ex: '名 danh → míng, 京 kinh → jīng, 生 sinh → shēng', ...share(c => /nh$/.test(vnRhyme(c.hv)), c => /ng$/.test(pyFinal(c.py))) },
      { rule: '-p, -t, -c, -ch rơi mất', ex: '八 bát → bā, 学 học → xué, 国 quốc → guó', ...share(c => isEntering(c.hv), c => !/(n|ng)$/.test(pyFinal(c.py))) },
    ];
  }, [chars]);
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        {general.map(g => (
          <div key={g.rule} className="card p-4">
            <div className="font-bold text-lg">{g.rule}</div>
            <div className="text-3xl font-bold tabular-nums mt-1">{g.pct}%</div>
            <div className="text-xs text-stone-500">khớp trên {g.n} chữ</div>
            <div className="text-sm mt-2 han">{g.ex}</div>
          </div>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-stone-500 border-b border-stone-200"><th className="p-3">Vần Hán Việt</th><th className="p-3">Vần pinyin</th><th className="p-3">Ví dụ</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.key} className="border-b border-stone-100 align-top">
                <td className="p-3 font-semibold whitespace-nowrap">-{r.key}<div className="text-xs font-normal text-stone-400">{r.n} chữ</div></td>
                <td className="p-3 min-w-56"><ShareBar dist={r.dist} label={k => `-${k || '∅'}`} /></td>
                <td className="p-3">{r.dist.slice(0, 2).map(d => <div key={d.key}><span className="text-xs text-stone-400 mr-1">-{d.key}</span><Examples cs={d.ex} show="both" /></div>)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-stone-500">Vần pinyin viết theo dạng chuẩn trong sách (ian, ui, iu, un, ü…); khi đứng đầu âm tiết sẽ viết thành yan, wei, you, wen, yu…</div>
    </div>
  );
}

function FalseFriends() {
  return (
    <div className="space-y-3">
      <div className="card p-4 text-sm text-stone-700">Những từ dưới đây có âm Hán Việt trùng với một từ tiếng Việt, nhưng <b>nghĩa trong tiếng Trung hiện đại lại khác</b>. Người Việt rất hay dịch nhầm các từ này.</div>
      <div className="grid md:grid-cols-2 gap-3">
        {FALSE_FRIENDS.map(f => (
          <div key={f.zh} className="card p-4">
            <div className="flex items-center gap-3">
              <span className="han text-3xl">{f.zh}</span>
              <div className="flex-1"><div className="text-sm">{f.py}</div><div className="text-xs text-stone-500">Hán Việt: {f.hv}</div></div>
              <SpeakButton text={f.zh} size="sm" />
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
              <div className="rounded-lg bg-red-50 p-2"><div className="text-xs text-red-700 font-semibold">✘ Tiếng Việt "{f.hv}"</div>{f.vnMeaning}</div>
              <div className="rounded-lg bg-green-50 p-2"><div className="text-xs text-green-700 font-semibold">✔ Tiếng Trung {f.zh}</div>{f.zhMeaning}</div>
            </div>
            {f.note && <div className="text-xs text-stone-600 mt-2 han">{f.note}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Guess the tone or the full pinyin from the Hán Việt reading. */
function buildQuiz(chars: CharInfo[], maxLv: number, n = 12): Exercise[] {
  const pool = chars.filter(c => c.lv <= maxLv && pyTone(c.py) <= 4);
  const chosen = pick(pool, n);
  return chosen.map((c, i) => {
    const rule = toneRuleOf(c.hv);
    const why = rule.tone == null ? `Âm Hán Việt "${c.hv}" là âm tắc mang dấu sắc — loại này khó đoán thanh, cần học thuộc.` : `Quy luật: ${rule.when.toLowerCase()} → thường là ${toneLabel(rule.tone)}.`;
    const explain = `${c.c} · ${c.hv} → ${c.py}. ${why}`;
    const prompt = { zh: c.c, text: `Hán Việt: ${c.hv}`, big: true, noPy: true };
    if (i % 2 === 0) {
      const base = stripTones(c.py);
      return { id: `hv-t-${c.c}`, kind: 'choice', instr: 'Dựa vào âm Hán Việt, đoán thanh điệu', prompt, options: [1, 2, 3, 4].map(t => ({ text: markSyllable(base, t) })), answer: pyTone(c.py) - 1, explain } as Exercise;
    }
    // Distractors: real readings of other characters with the same Hán Việt onset (the confusable ones).
    const same = shuffle(chars.filter(x => x.py !== c.py && stripTones(x.py) !== stripTones(c.py) && vnOnset(x.hv) === vnOnset(c.hv)));
    const opts = [...new Set([c.py, ...same.map(x => x.py)])].slice(0, 4);
    if (opts.length < 4) return null;
    const order = shuffle(opts);
    return { id: `hv-p-${c.c}`, kind: 'choice', instr: 'Dựa vào âm Hán Việt, chọn pinyin đúng', prompt, options: order.map(text => ({ text })), answer: order.indexOf(c.py), explain } as Exercise;
  }).filter((e): e is Exercise => !!e);
}

function QuizTab({ chars }: { chars: CharInfo[] }) {
  const [maxLv, setMaxLv] = useState(3);
  const [seed, setSeed] = useState(0);
  const ex = useMemo(() => buildQuiz(chars, maxLv), [chars, maxLv, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4 text-sm">
        <span className="text-stone-600">Chữ thuộc:</span>
        {[[1, 'HSK 1'], [3, 'HSK 1–3'], [6, 'HSK 1–6'], [7, 'Tất cả']].map(([lv, l]) => (
          <button key={lv} onClick={() => { setMaxLv(Number(lv)); setSeed(s => s + 1); }}
            className={`chip ${maxLv === lv ? 'bg-brand text-white' : 'bg-white border border-stone-200 text-stone-700'}`}>{l}</button>
        ))}
      </div>
      <QuizRunner key={`${maxLv}-${seed}`} exercises={ex} mode="practice" title="Luyện đoán từ Hán Việt" source="Cầu nối Hán Việt" passScore={0}
        onFinish={r => addXp(r.correct * 2)}
        extraActions={() => <button className="btn btn-primary" onClick={() => setSeed(s => s + 1)}>Lượt mới</button>} />
    </div>
  );
}
