// Score history of a repeatable test: summary, line chart with hover, per-section change, attempt table.
import { useEffect, useRef, useState } from 'react';
import { clearAttempts, useProgress, type Attempt } from '../lib/store';

export const fmtDate = (t: number) => new Date(t).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmtDay = (t: number) => new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
export const fmtDur = (s?: number) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

/** Signed change with an arrow, so direction never relies on colour alone. */
export function Delta({ d, unit = '' }: { d: number | null | undefined; unit?: string }) {
  if (d == null) return <span className="text-stone-400">—</span>;
  if (d === 0) return <span className="text-stone-500 tabular-nums">= 0{unit}</span>;
  return d > 0
    ? <span className="text-emerald-700 font-semibold tabular-nums">▲ +{d}{unit}</span>
    : <span className="text-red-700 font-semibold tabular-nums">▼ −{-d}{unit}</span>;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Score (0–100) per attempt. Filled dot = fixed form, hollow = random form. Dashed line = pass mark. */
export function ScoreChart({ attempts, pass, height = 220 }: { attempts: Attempt[]; pass: number; height?: number }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const L = 34, R = 44, T = 14, B = 26;
  const iw = width - L - R, ih = height - T - B, n = attempts.length;
  const x = (i: number) => L + (n === 1 ? iw / 2 : (i * iw) / (n - 1));
  const y = (v: number) => T + ih - (v / 100) * ih;
  const path = attempts.map((a, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(a.score).toFixed(1)}`).join(' ');
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 56))));
  const mixed = attempts.some(a => a.form) && attempts.some(a => !a.form);
  const last = attempts[n - 1];
  const h = hover != null ? attempts[hover] : null;
  const stepW = n > 1 ? iw / (n - 1) : iw;
  return (
    <div ref={box} className="relative select-none">
      <svg width={width} height={height} role="img" aria-label={`Biểu đồ điểm qua ${n} lần làm, lần gần nhất ${last?.score ?? 0} điểm`} onMouseLeave={() => setHover(null)}>
        {[0, 20, 40, 60, 80, 100].map(v => (
          <g key={v}>
            <line x1={L} x2={L + iw} y1={y(v)} y2={y(v)} stroke="#f0eeec" strokeWidth={1} />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="#a8a29e">{v}</text>
          </g>
        ))}
        {pass > 0 && <>
          <line x1={L} x2={L + iw} y1={y(pass)} y2={y(pass)} stroke="#78716c" strokeWidth={1} strokeDasharray="4 4" />
          <text x={L + iw + 4} y={y(pass) + 4} fontSize={11} fill="#57534e">Đạt {pass}</text>
        </>}
        {attempts.map((_, i) => (i % labelEvery === 0 || i === n - 1) && (
          <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fontSize={11} fill="#a8a29e">#{i + 1}</text>
        ))}
        {h && <line x1={x(hover!)} x2={x(hover!)} y1={T} y2={T + ih} stroke="#d6d3d1" strokeWidth={1} />}
        <path d={path} fill="none" stroke="var(--color-brand)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {attempts.map((a, i) => (
          <circle key={i} cx={x(i)} cy={y(a.score)} r={hover === i ? 6 : 4.5} stroke="#fff" strokeWidth={2}
            fill={a.form ? 'var(--color-brand)' : '#fff'} {...(!a.form && { stroke: 'var(--color-brand)', strokeWidth: 2 })} />
        ))}
        {last && <text x={x(n - 1) + 8} y={y(last.score) - 8} fontSize={12} fontWeight={700} fill="#1c1917">{last.score}</text>}
        {/* hit areas wider than the marks */}
        {attempts.map((_, i) => (
          <rect key={i} x={x(i) - stepW / 2} y={T} width={Math.max(stepW, 16)} height={ih} fill="transparent"
            onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
        ))}
      </svg>
      {h && (
        <div className="absolute pointer-events-none bg-white border border-stone-200 shadow-md rounded-lg px-3 py-2 text-xs w-44"
          style={{ left: Math.min(Math.max(0, x(hover!) - 88), width - 176), top: Math.max(0, y(h.score) - 92) }}>
          <div className="font-semibold text-stone-800">Lần {hover! + 1} · {fmtDate(h.at)}</div>
          <div className="mt-1 text-stone-700"><b className="text-base tabular-nums">{h.score}</b>/100 · đúng {h.correct}/{h.total}</div>
          {hover! > 0 && <div>So với lần trước: <Delta d={h.score - attempts[hover! - 1].score} /></div>}
          <div className="text-stone-500">{h.form ? 'Đề cố định' : 'Đề ngẫu nhiên'} · {fmtDur(h.secs)}</div>
        </div>
      )}
      {mixed && <div className="text-xs text-stone-500 mt-1 flex gap-4"><span>● đề cố định</span><span>○ đề ngẫu nhiên</span></div>}
    </div>
  );
}

/** Tiny trend line for list views (no interaction; the detail page has the full chart). */
export function Sparkline({ attempts, w = 96, h = 28 }: { attempts: Attempt[]; w?: number; h?: number }) {
  const n = attempts.length; if (!n) return null;
  const px = (i: number) => (n === 1 ? w / 2 : 3 + (i * (w - 6)) / (n - 1)), py = (v: number) => h - 3 - (v / 100) * (h - 6);
  return (
    <svg width={w} height={h} aria-hidden>
      <path d={attempts.map((a, i) => `${i ? 'L' : 'M'}${px(i)},${py(a.score)}`).join(' ')} fill="none" stroke="var(--color-brand)" strokeWidth={2} strokeLinejoin="round" />
      <circle cx={px(n - 1)} cy={py(attempts[n - 1].score)} r={3} fill="var(--color-brand)" />
    </svg>
  );
}

export function summarize(a: Attempt[]) {
  const n = a.length, last = a[n - 1], first = a[0];
  const best = Math.max(...a.map(x => x.score));
  const recent = a.slice(-3); const avg3 = Math.round(recent.reduce((s, x) => s + x.score, 0) / recent.length);
  return { n, last, first, best, avg3, sinceFirst: n > 1 ? last.score - first.score : null, sincePrev: n > 1 ? last.score - a[n - 2].score : null };
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="card p-3"><div className="text-xs text-stone-500">{label}</div><div className="text-xl font-bold mt-0.5">{children}</div></div>;
}

/** Full history block for one test id. */
export function TestHistory({ id, pass, compact = false }: { id: string; pass: number; compact?: boolean }) {
  const p = useProgress();
  const attempts = p.attempts[id] || [];
  const [showAll, setShowAll] = useState(false);
  if (!attempts.length) return null;
  const s = summarize(attempts);
  const sections = [...new Set(attempts.flatMap(a => Object.keys(a.sections || {})))];
  const withSec = attempts.filter(a => a.sections);
  const firstSec = withSec[0]?.sections, lastSec = withSec[withSec.length - 1]?.sections;
  const rows = [...attempts.map((a, i) => ({ a, i }))].reverse();
  const shown = showAll ? rows : rows.slice(0, compact ? 5 : 12);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Stat label="Số lần đã làm">{s.n}</Stat>
        <Stat label="Lần gần nhất"><span className="tabular-nums">{s.last.score}</span> <span className="text-sm font-normal"><Delta d={s.sincePrev} /></span></Stat>
        <Stat label="Cao nhất"><span className="tabular-nums">{s.best}</span></Stat>
        <Stat label="So với lần đầu"><span className="text-base"><Delta d={s.sinceFirst} unit=" điểm" /></span></Stat>
      </div>
      {s.n > 1
        ? <div className="card p-3 overflow-hidden"><div className="text-sm font-semibold mb-1 px-1">Điểm qua các lần làm</div><ScoreChart attempts={attempts} pass={pass} /></div>
        : <p className="text-sm text-stone-500">Làm thêm ít nhất một lần nữa để xem biểu đồ thay đổi.</p>}
      {sections.length > 1 && firstSec && lastSec && withSec.length > 1 && (
        <div className="card overflow-x-auto">
          <div className="text-sm font-semibold px-4 pt-3">Từng phần: lần đầu → lần gần nhất</div>
          <table className="w-full text-sm mt-2">
            <thead><tr className="text-left text-stone-500 border-b border-stone-100"><th className="px-4 py-2 font-medium">Phần</th><th className="px-2 py-2 font-medium text-right">Lần đầu</th><th className="px-2 py-2 font-medium text-right">Gần nhất</th><th className="px-4 py-2 font-medium text-right">Thay đổi</th></tr></thead>
            <tbody>{sections.map(sec => (
              <tr key={sec} className="border-b border-stone-50 last:border-0">
                <td className="px-4 py-2">{sec}</td>
                <td className="px-2 py-2 text-right tabular-nums">{firstSec[sec] ?? '—'}</td>
                <td className="px-2 py-2 text-right tabular-nums font-semibold">{lastSec[sec] ?? '—'}</td>
                <td className="px-4 py-2 text-right"><Delta d={firstSec[sec] != null && lastSec[sec] != null ? lastSec[sec] - firstSec[sec] : null} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <div className="card overflow-x-auto">
        <div className="text-sm font-semibold px-4 pt-3">Các lần làm</div>
        <table className="w-full text-sm mt-2 whitespace-nowrap">
          <thead><tr className="text-left text-stone-500 border-b border-stone-100">
            <th className="px-4 py-2 font-medium">Lần</th><th className="px-2 py-2 font-medium">Thời điểm</th><th className="px-2 py-2 font-medium text-right">Điểm</th>
            <th className="px-2 py-2 font-medium text-right">Đúng</th><th className="px-2 py-2 font-medium text-right">So với lần trước</th>
            <th className="px-2 py-2 font-medium text-right">Thời gian</th>{!compact && sections.length > 1 && <th className="px-2 py-2 font-medium">Từng phần</th>}<th className="px-4 py-2 font-medium">Đề</th>
          </tr></thead>
          <tbody>{shown.map(({ a, i }) => (
            <tr key={a.at} className="border-b border-stone-50 last:border-0">
              <td className="px-4 py-2 text-stone-500">#{i + 1}</td>
              <td className="px-2 py-2">{fmtDate(a.at)}</td>
              <td className={`px-2 py-2 text-right font-bold tabular-nums ${pass > 0 ? (a.score >= pass ? 'text-emerald-700' : 'text-stone-800') : ''}`}>{a.score}{pass > 0 && a.score >= pass && ' ✓'}</td>
              <td className="px-2 py-2 text-right tabular-nums">{a.correct}/{a.total}</td>
              <td className="px-2 py-2 text-right"><Delta d={i > 0 ? a.score - attempts[i - 1].score : null} /></td>
              <td className="px-2 py-2 text-right tabular-nums">{fmtDur(a.secs)}</td>
              {!compact && sections.length > 1 && <td className="px-2 py-2 text-xs text-stone-600">{a.sections ? Object.entries(a.sections).map(([k, v]) => `${k} ${v}`).join(' · ') : '—'}</td>}
              <td className="px-4 py-2 text-xs text-stone-500">{a.form ? `cố định (${fmtDay(a.form)})` : 'ngẫu nhiên'}</td>
            </tr>
          ))}</tbody>
        </table>
        {rows.length > shown.length && <button className="text-sm text-brand px-4 py-2" onClick={() => setShowAll(true)}>Xem tất cả {rows.length} lần ›</button>}
      </div>
      {!compact && (
        <button className="text-xs text-stone-400 hover:text-red-700" onClick={() => { if (confirm('Xóa toàn bộ lịch sử của bài này? Không thể hoàn tác.')) clearAttempts(id); }}>Xóa lịch sử bài này</button>
      )}
    </div>
  );
}
