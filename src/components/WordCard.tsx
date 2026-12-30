import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Sentence, Word } from '../lib/types';
import { useProgress } from '../lib/store';
import { HanziBox, Pinyin, SpeakButton, ZhText } from './Han';

const POS: Record<string, string> = { N: 'danh từ', V: 'động từ', Adj: 'tính từ', Adv: 'phó từ', Num: 'số từ', M: 'lượng từ', Pron: 'đại từ', Prep: 'giới từ', Conj: 'liên từ', Aux: 'trợ từ', Intj: 'thán từ', Prefix: 'tiền tố', Suffix: 'hậu tố', Phonetic: 'từ tượng thanh', Part: 'trợ từ' };
export const posVi = (pos: string) => pos.split('/').filter(Boolean).map(p => POS[p] || p).join(', ');
const isHan = (c: string) => /\p{Script=Han}/u.test(c);

export function SentenceView({ s, size = 'text-xl' }: { s: Sentence; size?: string }) {
  return (
    <div className="flex items-start gap-2">
      <SpeakButton text={s.zh} size="sm" className="mt-2" />
      <div className="min-w-0">
        <ZhText text={s.zh} py={s.py} size={size} />
        <div className="text-sm text-stone-500 -mt-1">{s.vi || <span title="Câu ví dụ chưa có bản dịch tiếng Việt">{s.en} <span className="text-stone-400">(EN)</span></span>}</div>
      </div>
    </div>
  );
}

export default function WordCard({ w, sentences, defaultOpen = false }: { w: Word; sentences?: Record<string, Sentence>; defaultOpen?: boolean }) {
  const { settings } = useProgress();
  const [open, setOpen] = useState(defaultOpen);
  const [stroke, setStroke] = useState<string | null>(null);
  const examples = (w.ex || []).map(id => sentences?.[id]).filter(Boolean) as Sentence[];
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <button className="han text-5xl leading-none min-w-[3.5rem] text-left" onClick={() => setOpen(o => !o)} lang="zh-CN">{w.s}</button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Pinyin py={w.py} className="text-lg font-medium" />
            {settings.showHv && w.hv && <span className="chip bg-amber-50 text-amber-800 border border-amber-200" title="Âm Hán Việt">{w.hv}</span>}
            {w.pos && <span className="text-xs text-stone-400">{posVi(w.pos)}</span>}
            {w.t && <span className="text-xs text-stone-400 han">phồn: {w.t}</span>}
          </div>
          <div className="text-stone-700 mt-1">{w.vi.slice(0, open ? 6 : 3).join('; ')}</div>
        </div>
        <SpeakButton text={w.s} />
      </div>
      {open && (
        <div className="mt-4 border-t border-stone-100 pt-4 space-y-4">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-sm text-stone-500">Thứ tự nét:</span>
            {[...w.s].filter(isHan).map((c, i) => <button key={i} onClick={() => setStroke(stroke === c ? null : c)} className={`han text-2xl w-11 h-11 rounded-lg border ${stroke === c ? 'border-brand bg-brand-soft' : 'border-stone-200 bg-white'}`}>{c}</button>)}
            {[...w.s].filter(isHan).map((c, i) => <Link key={'l' + i} to={`/hanzi/${c}`} className="text-xs text-brand underline">chi tiết {c}</Link>)}
          </div>
          {stroke && <HanziBox char={stroke} size={160} />}
          {examples.length > 0 && (
            <div className="space-y-2"><div className="text-sm font-semibold text-stone-500">Ví dụ</div>{examples.map((s, i) => <SentenceView key={i} s={s} />)}</div>
          )}
        </div>
      )}
      {!open && <button className="text-xs text-stone-400 mt-2 hover:text-brand" onClick={() => setOpen(true)}>Ví dụ &amp; cách viết ▾</button>}
    </div>
  );
}
