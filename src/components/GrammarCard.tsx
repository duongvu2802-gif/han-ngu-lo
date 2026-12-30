import type { GrammarPoint } from '../lib/types';
import { SpeakButton, ZhText } from './Han';

/** Renders **bold** and line breaks from authored Vietnamese text. */
export function RichText({ text }: { text: string }) {
  return (
    <div className="prose-vi">
      {text.split(/\n+/).map((para, i) => (
        <p key={i}>{para.split(/(\*\*[^*]+\*\*)/g).map((seg, j) => seg.startsWith('**') ? <strong key={j}>{seg.slice(2, -2)}</strong> : <span key={j}>{seg}</span>)}</p>
      ))}
    </div>
  );
}

export default function GrammarCard({ g }: { g: GrammarPoint }) {
  return (
    <article className="card p-5 sm:p-6">
      <div className="text-xs text-stone-400">Điểm ngữ pháp #{g.no}</div>
      <h3 className="text-xl font-bold">{g.title}</h3>
      <div className="mt-3 rounded-xl bg-stone-900 text-white px-4 py-3 han text-lg">{g.pattern}</div>
      <div className="mt-3 text-stone-800"><RichText text={g.explain} /></div>
      {g.tips && g.tips.length > 0 && (
        <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm">
          <div className="font-semibold text-amber-800 mb-1">💡 Lưu ý cho người Việt</div>
          <ul className="list-disc pl-5 space-y-1">{g.tips.map((t, i) => <li key={i}><RichText text={t} /></li>)}</ul>
        </div>
      )}
      <div className="mt-4 space-y-2">
        <div className="text-sm font-semibold text-stone-500">Ví dụ</div>
        {g.examples.map((e, i) => (
          <div key={i} className="flex items-start gap-2">
            <SpeakButton text={e.zh} size="sm" className="mt-2" />
            <div><ZhText text={e.zh} py={e.py} size="text-xl" /><div className="text-sm text-stone-500 -mt-1">{e.vi}</div></div>
          </div>
        ))}
      </div>
    </article>
  );
}
