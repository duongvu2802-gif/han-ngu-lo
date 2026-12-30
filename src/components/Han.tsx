import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { pinyin as toPinyin } from 'pinyin-pro';
import { useProgress } from '../lib/store';
import { speak } from '../lib/speech';
import { splitSyllables, toneOf, TONE_CLASS } from '../lib/pinyin';

const isHan = (c: string) => /\p{Script=Han}/u.test(c);

/** Coloured pinyin (by tone). */
export function Pinyin({ py, className = '' }: { py: string; className?: string }) {
  const { settings } = useProgress();
  const syl = splitSyllables(py.split('|')[0]);
  return (
    <span className={className}>
      {syl.map((s, i) => <span key={i} className={settings.toneColors ? TONE_CLASS[toneOf(s)] : ''}>{s}</span>)}
    </span>
  );
}

/** Chinese text with optional ruby pinyin above each character. */
export function ZhText({ text, py, className = '', size = 'text-2xl', forcePinyin, onCharClick }: {
  text: string; py?: string[]; className?: string; size?: string; forcePinyin?: boolean; onCharClick?: (index: number) => void;
}) {
  const { settings } = useProgress();
  const show = forcePinyin ?? settings.showPinyin;
  const chars = [...text];
  const pys = py && py.length === chars.length ? py : show ? toPinyin(text, { type: 'all' }).map(x => (x.isZh ? x.pinyin : '')) : [];
  return (
    <span className={`han ${size} leading-[2.1] ${className}`} lang="zh-CN">
      {chars.map((c, i) => {
        const p = pys[i];
        const cls = settings.toneColors && p ? TONE_CLASS[toneOf(p)] : '';
        const inner = onCharClick ? <span className="cursor-pointer hover:bg-amber-100 rounded" onClick={() => onCharClick(i)}>{c}</span> : c;
        return show && p && isHan(c)
          ? <ruby key={i}>{inner}<rt className={cls}>{p}</rt></ruby>
          : <span key={i}>{inner}</span>;
      })}
    </span>
  );
}

export function SpeakButton({ text, className = '', label, rate, size = 'md' }: { text: string; className?: string; label?: string; rate?: number; size?: 'sm' | 'md' | 'lg' }) {
  const [on, setOn] = useState(false);
  const dim = size === 'lg' ? 'w-14 h-14 text-2xl' : size === 'sm' ? 'w-8 h-8 text-sm' : 'w-10 h-10 text-lg';
  return (
    <button
      type="button"
      title="Nghe phát âm"
      aria-label="Nghe phát âm"
      onClick={e => { e.stopPropagation(); setOn(true); speak(text, { rate, onEnd: () => setOn(false) }); setTimeout(() => setOn(false), 4000); }}
      className={`${label ? 'btn btn-soft' : `${dim} rounded-full bg-brand-soft text-brand hover:bg-red-100 inline-flex items-center justify-center`} ${on ? 'ring-2 ring-brand/40' : ''} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="w-[1.1em] h-[1.1em]" fill="currentColor"><path d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" /></svg>
      {label}
    </button>
  );
}

/** Stroke-order animation and writing practice (Hanzi Writer, data from Make Me a Hanzi). */
export function HanziBox({ char, size = 180, mode = 'animate', onQuizDone }: { char: string; size?: number; mode?: 'animate' | 'quiz'; onQuizDone?: (mistakes: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const [err, setErr] = useState(false);
  const [showOutline, setShowOutline] = useState(true);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.innerHTML = '';
    setErr(false);
    const w = HanziWriter.create(ref.current, char, {
      width: size, height: size, padding: 8, showOutline: mode === 'animate' || showOutline, strokeColor: '#1c1917', radicalColor: '#b91c1c',
      outlineColor: '#e7e5e4', drawingColor: '#b91c1c', highlightColor: '#16a34a', strokeAnimationSpeed: 1.2, delayBetweenStrokes: 180,
      showCharacter: mode === 'animate',
      onLoadCharDataError: () => setErr(true),
    });
    writer.current = w;
    if (mode === 'animate') w.animateCharacter();
    else w.quiz({ showHintAfterMisses: 2, onComplete: (s: { totalMistakes: number }) => onQuizDone?.(s.totalMistakes) });
    return () => { writer.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [char, mode, size, showOutline]);
  if (err) return <div className="han text-7xl text-center" style={{ width: size }}>{char}</div>;
  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div ref={ref} className="bg-white rounded-xl border border-stone-200 relative"
        style={{ width: size, height: size, backgroundImage: 'linear-gradient(#f5d0d0 1px,transparent 1px),linear-gradient(90deg,#f5d0d0 1px,transparent 1px)', backgroundSize: `${size / 2}px ${size / 2}px`, backgroundPosition: `${size / 4}px ${size / 4}px` }} />
      <div className="flex gap-2 text-sm">
        {mode === 'animate'
          ? <button className="btn btn-ghost !py-1 !px-3" onClick={() => writer.current?.animateCharacter()}>▶ Xem lại nét</button>
          : <>
            <button className="btn btn-ghost !py-1 !px-3" onClick={() => setShowOutline(s => !s)}>{showOutline ? 'Ẩn chữ mờ' : 'Hiện chữ mờ'}</button>
          </>}
      </div>
    </div>
  );
}

export function LevelBadge({ lv }: { lv: number }) {
  const colors = ['', 'bg-emerald-100 text-emerald-800', 'bg-teal-100 text-teal-800', 'bg-sky-100 text-sky-800', 'bg-indigo-100 text-indigo-800', 'bg-violet-100 text-violet-800', 'bg-fuchsia-100 text-fuchsia-800', 'bg-rose-100 text-rose-800'];
  return <span className={`chip ${colors[lv] || colors[7]}`}>{lv >= 7 ? 'HSK 7–9' : `HSK ${lv}`}</span>;
}

export function Loading({ text = 'Đang tải…' }: { text?: string }) {
  return <div className="py-16 text-center text-stone-500"><div className="han text-4xl animate-pulse text-brand mb-2">学</div>{text}</div>;
}
export function ErrorBox({ text }: { text: string }) {
  return <div className="card p-6 text-red-700 bg-red-50">{text}</div>;
}
