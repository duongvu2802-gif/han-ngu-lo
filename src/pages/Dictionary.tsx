import { useEffect, useMemo, useState } from 'react';
import { getDict, useData } from '../lib/data';
import { stripTones, numericToMarks } from '../lib/pinyin';
import { Loading, Pinyin, SpeakButton } from '../components/Han';
import { PageTitle } from '../components/Layout';
import { EntryList, segmentText } from '../components/WordLookup';
import type { DictEntry } from '../lib/types';
import { pinyin } from 'pinyin-pro';

const rank = (e: DictEntry) => (e.lv ? e.lv : 20) * 10 + e.s.length;
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();

export default function Dictionary() {
  const [tab, setTab] = useState<'dict' | 'reader'>('dict');
  return (
    <div>
      <PageTitle title="Tra từ & Đọc văn bản" sub="Từ điển Trung – Việt hơn 122.000 mục (CVDICT). Tìm bằng chữ Hán, pinyin (có hoặc không dấu) hoặc tiếng Việt. Công cụ đọc: dán văn bản tiếng Trung bất kỳ để tách từ, thêm pinyin và tra nghĩa." />
      <div className="flex gap-1 border-b border-stone-200 mb-5">
        {([['dict', '🔎 Tra từ'], ['reader', '📄 Đọc văn bản']] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 -mb-px border-b-2 ${tab === k ? 'border-brand text-brand font-semibold' : 'border-transparent text-stone-600'}`}>{l}</button>)}
      </div>
      {tab === 'dict' ? <Search /> : <Reader />}
    </div>
  );
}

function Search() {
  const { data } = useData(getDict);
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 200); return () => clearTimeout(t); }, [q]);
  const folded = useMemo(() => data?.entries.map(e => fold(e.vi)), [data]);
  const results = useMemo<DictEntry[]>(() => {
    if (!data || !debounced) return [];
    const k = debounced;
    if (/\p{Script=Han}/u.test(k)) {
      const exact = data.bySimp.get(k) || [];
      const starts = data.entries.filter(e => e.s !== k && (e.s.startsWith(k) || e.t.startsWith(k))).sort((a, b) => rank(a) - rank(b)).slice(0, 40);
      const contains = starts.length < 20 ? data.entries.filter(e => e.s.length <= 4 && !e.s.startsWith(k) && e.s.includes(k)).slice(0, 20) : [];
      return [...exact, ...starts, ...contains];
    }
    const kp = numericToMarks(k.toLowerCase()).replace(/\s/g, '');
    const hasTone = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(kp);
    const looksPinyin = /^[a-zü1-5\s']+$/i.test(k) || hasTone;
    const out: DictEntry[] = [];
    if (looksPinyin) {
      const target = hasTone ? kp : stripTones(kp);
      for (const e of data.entries) {
        const py = e.py.replace(/\s/g, '').toLowerCase();
        if ((hasTone ? py : stripTones(py)) === target) out.push(e);
        if (out.length > 300) break;
      }
      out.sort((a, b) => rank(a) - rank(b));
    }
    const fk = fold(k);
    if (out.length < 30 && fk.length >= 2) {
      const re = new RegExp(`(^|[\\s/;,(])${fk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[\\s/;,)])`);
      const hits: DictEntry[] = [];
      data.entries.forEach((e, i) => { if (re.test(folded![i])) hits.push(e); });
      hits.sort((a, b) => rank(a) - rank(b) || a.vi.length - b.vi.length);
      out.push(...hits.slice(0, 50));
    }
    return out;
  }, [data, debounced, folded]);
  return (
    <div>
      <input autoFocus className="input text-lg mb-4" placeholder="vd: 学习, xuexi, xué xí, học tập…" value={q} onChange={e => setQ(e.target.value)} />
      {!data ? <Loading text="Đang tải từ điển (khoảng 3 MB, chỉ tải lần đầu)…" /> : debounced && !results.length ? <div className="text-stone-500">Không tìm thấy kết quả.</div> : (
        <div className="grid md:grid-cols-2 gap-2">
          {results.slice(0, 60).map((e, i) => (
            <div key={i} className="card p-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="han text-3xl">{e.s}</span>{e.t !== e.s && <span className="han text-stone-400">{e.t}</span>}
                <Pinyin py={e.py.replace(/ /g, '')} /><SpeakButton text={e.s} size="sm" />
              </div>
              <div className="text-sm text-stone-700 mt-1">{e.vi.split(' / ').slice(0, 8).join('; ')}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const SAMPLE = '我叫小明，是越南人。我在河内学习汉语。我觉得汉语很有意思，虽然汉字有点儿难，但是我每天都练习。';

function Reader() {
  const [text, setText] = useState(SAMPLE);
  const [segs, setSegs] = useState<{ w: string; e?: DictEntry[] }[] | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); setSel(null); setSegs(await segmentText(text.slice(0, 5000))); setBusy(false); };
  return (
    <div className="grid lg:grid-cols-[1fr_22rem] gap-4">
      <div>
        <textarea className="input han text-lg min-h-32" value={text} onChange={e => setText(e.target.value)} placeholder="Dán văn bản tiếng Trung vào đây…" />
        <div className="flex gap-2 mt-2">
          <button className="btn btn-primary" onClick={run} disabled={busy}>{busy ? 'Đang xử lý…' : 'Phân tích'}</button>
          <SpeakButton text={text.slice(0, 600)} label="Đọc to" />
        </div>
        {segs && (
          <div className="card p-4 mt-4 leading-[3]">
            {segs.map((s, i) => s.e ? (
              <button key={i} onClick={() => setSel(i)} className={`inline-flex flex-col items-center mx-0.5 px-1 rounded-lg align-bottom ${sel === i ? 'bg-amber-100' : 'hover:bg-stone-100'}`}>
                <span className="text-xs leading-tight"><Pinyin py={pinyin(s.w)} /></span>
                <span className="han text-2xl leading-tight">{s.w}</span>
              </button>
            ) : <span key={i} className="han text-2xl">{s.w === '\n' ? <br /> : s.w}</span>)}
          </div>
        )}
      </div>
      <div className="lg:sticky lg:top-20 self-start card p-4 min-h-32">
        {sel !== null && segs?.[sel]?.e ? <EntryList entries={segs[sel].e!} /> : <div className="text-sm text-stone-500">Bấm "Phân tích", sau đó bấm vào một từ để xem nghĩa.</div>}
      </div>
    </div>
  );
}
