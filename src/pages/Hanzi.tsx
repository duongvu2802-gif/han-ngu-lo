import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAllWords, getChars, LEVELS, levelName, useData } from '../lib/data';
import { addXp } from '../lib/store';
import { ErrorBox, HanziBox, LevelBadge, Loading, Pinyin, SpeakButton } from '../components/Han';
import { PageTitle } from '../components/Layout';
import PronunciationTrainer from '../components/Pronunciation';

const IDC: Record<string, string> = { '⿰': 'trái – phải', '⿱': 'trên – dưới', '⿲': 'trái – giữa – phải', '⿳': 'trên – giữa – dưới', '⿴': 'bao quanh', '⿵': 'bao trên', '⿶': 'bao dưới', '⿷': 'bao trái', '⿸': 'bao trên-trái', '⿹': 'bao trên-phải', '⿺': 'bao dưới-trái', '⿻': 'chồng lên nhau' };
const ETY: Record<string, string> = { pictographic: 'Chữ tượng hình', ideographic: 'Chữ hội ý', pictophonetic: 'Chữ hình thanh (một phần chỉ nghĩa, một phần chỉ âm)' };

export default function HanziList() {
  const { data } = useData(getChars);
  const [lv, setLv] = useState(1);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    if (!data) return [];
    const k = q.trim().toLowerCase();
    if (k) return data.filter(c => c.c === k || c.hv.includes(k) || c.py.includes(k) || c.radHv?.includes(k));
    return data.filter(c => c.lv === lv);
  }, [data, lv, q]);
  return (
    <div>
      <PageTitle title="Chữ Hán" sub="3.000 chữ Hán theo HSK 3.0 với thứ tự nét, bộ thủ, cấu tạo và âm Hán Việt. Bấm vào một chữ để xem chi tiết và luyện viết." />
      <div className="flex gap-2 flex-wrap mb-4 items-center">
        {LEVELS.map(l => <button key={l} onClick={() => { setLv(l); setQ(''); }} className={`btn !py-1.5 !px-3 text-sm ${lv === l && !q ? 'btn-primary' : 'btn-ghost'}`}>{levelName(l)}</button>)}
        <input className="input max-w-xs" placeholder="Tìm chữ, Hán Việt, pinyin, bộ…" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      {!data ? <Loading /> : (
        <>
          <div className="text-sm text-stone-500 mb-2">{list.length} chữ</div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
            {list.map(c => (
              <Link key={c.c} to={`/hanzi/${c.c}`} className="card p-2 text-center hover:border-brand transition">
                <div className="han text-3xl">{c.c}</div>
                <div className="text-[11px] text-stone-500 truncate">{c.py.split(',')[0]}</div>
                <div className="text-[11px] text-amber-800 truncate">{c.hv.split(',')[0]}</div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function HanziDetail() {
  const { c = '' } = useParams();
  const { data, error } = useData(async () => ({ chars: await getChars(), words: await getAllWords() }));
  const [mode, setMode] = useState<'animate' | 'quiz'>('animate');
  const [result, setResult] = useState<number | null>(null);
  if (error) return <ErrorBox text={error} />;
  if (!data) return <Loading />;
  const info = data.chars.find(x => x.c === c);
  const related = [...data.words.values()].filter(w => w.s.includes(c)).sort((a, b) => a.lv - b.lv || b.f - a.f).slice(0, 16);
  const idx = data.chars.findIndex(x => x.c === c);
  const prev = data.chars[idx - 1], next = data.chars[idx + 1];
  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-sm text-stone-500 mb-3"><Link to="/hanzi" className="hover:text-brand">‹ Chữ Hán</Link></div>
      <div className="grid md:grid-cols-[auto_1fr] gap-6">
        <div className="card p-5 flex flex-col items-center gap-3">
          <HanziBox key={c + mode} char={c} size={260} mode={mode} onQuizDone={m => { setResult(m); addXp(2); }} />
          <div className="flex gap-2">
            <button className={`btn !py-1.5 ${mode === 'animate' ? 'btn-soft' : 'btn-ghost'}`} onClick={() => { setMode('animate'); setResult(null); }}>Xem nét</button>
            <button className={`btn !py-1.5 ${mode === 'quiz' ? 'btn-soft' : 'btn-ghost'}`} onClick={() => { setMode('quiz'); setResult(null); }}>✍️ Luyện viết</button>
          </div>
          {result !== null && <div className={`text-sm font-semibold ${result <= 2 ? 'text-emerald-700' : 'text-amber-700'}`}>Hoàn thành với {result} lỗi nét {result <= 2 ? '🎉' : '— thử lại nhé'}</div>}
        </div>
        <div className="card p-5 sm:p-6">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="han text-6xl">{c}</span>
            <div>
              <div className="flex items-center gap-2">{info && <Pinyin py={info.py.split(',')[0]} className="text-2xl" />}<SpeakButton text={c} size="sm" /></div>
              {info?.hv && <div className="text-amber-800">Hán Việt: <b>{info.hv}</b></div>}
            </div>
            {info && <span className="ml-auto"><LevelBadge lv={info.lv} /></span>}
          </div>
          {info ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 mt-4 text-sm">
              {info.t && <><dt className="text-stone-500">Phồn thể</dt><dd className="han text-xl">{info.t}</dd></>}
              {info.py.includes(',') && <><dt className="text-stone-500">Các cách đọc</dt><dd>{info.py}</dd></>}
              {info.rad && <><dt className="text-stone-500">Bộ thủ</dt><dd><span className="han text-xl">{info.rad}</span> {info.radHv && <>— bộ <b>{info.radHv}</b></>}</dd></>}
              {info.dec && IDC[info.dec[0]] && <><dt className="text-stone-500">Cấu tạo</dt><dd>Kết cấu {IDC[info.dec[0]]}</dd></>}
              {info.comps.length > 0 && <><dt className="text-stone-500">Thành phần</dt><dd className="flex gap-3 flex-wrap">{info.comps.map((x, i) => <Link key={i} to={`/hanzi/${x.c}`} className="hover:text-brand"><span className="han text-xl">{x.c}</span> {x.hv && <span className="text-amber-800">{x.hv}</span>}</Link>)}</dd></>}
              {info.ety && <><dt className="text-stone-500">Loại chữ</dt><dd>{ETY[info.ety] || info.ety}</dd></>}
              {info.wlv && <><dt className="text-stone-500">Yêu cầu viết</dt><dd>từ {levelName(info.wlv)}</dd></>}
            </dl>
          ) : <div className="text-sm text-stone-500 mt-3">Chữ này nằm ngoài danh sách 3.000 chữ HSK.</div>}
          <div className="mt-4 text-xs text-stone-400">Âm Hán Việt tổng hợp từ Wiktionary, Unicode Unihan và bổ sung biên soạn — chỉ để tham khảo.</div>
        </div>
      </div>
      <div className="card p-5 mt-6">
        <div className="font-semibold mb-3">Luyện phát âm chữ {c}</div>
        <PronunciationTrainer text={c} compact />
      </div>
      {related.length > 0 && (
        <div className="mt-6">
          <h2 className="font-bold mb-2">Từ có chứa {c}</h2>
          <div className="grid sm:grid-cols-2 gap-2">
            {related.map(w => (
              <div key={w.id} className="card p-3 flex items-center gap-3">
                <span className="han text-2xl">{w.s}</span><Pinyin py={w.py} className="text-sm" />
                <span className="text-sm text-stone-600 truncate flex-1">{w.vi.slice(0, 2).join('; ')}</span><LevelBadge lv={w.lv} />
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex justify-between mt-6">
        {prev ? <Link className="btn btn-ghost" to={`/hanzi/${prev.c}`}>‹ <span className="han">{prev.c}</span></Link> : <span />}
        {next ? <Link className="btn btn-ghost" to={`/hanzi/${next.c}`}><span className="han">{next.c}</span> ›</Link> : <span />}
      </div>
    </div>
  );
}
