import { useEffect, useRef, useState } from 'react';
import { jawPt, poseAt, ROOF, smooth, tonguePath, totalMs, type Flow, type Pose, type Pt, type Step } from '../lib/mouth';
import { speak } from '../lib/speech';

const C = {
  skin: '#f6dccb', skinLine: '#c9a08a', air: '#eef6fc', tongue: '#e98a9b', tongueLine: '#b9506a',
  lip: '#d98383', tooth: '#ffffff', toothLine: '#a8a29e', velum: '#efc1b0', contact: '#dc2626',
  flow: '#2563eb', nasal: '#7c3aed', voice: '#d97706', label: '#57534e',
};

/** Mid-sagittal drawing of the mouth (face to the left) plus a front view of the lips. */
export function MouthDiagram({ pose, flow = [], at, labels = false, phase = 0, className = '' }: {
  pose: Pose; flow?: Flow[]; at?: Pt; labels?: boolean; phase?: number; className?: string;
}) {
  const { t, jaw, gap, round, ld, velum } = pose;
  // lips (side view)
  const ulx = 37 - 9 * round, uly = 150 - Math.min(gap, 10) * 0.25;
  const lowBase = jawPt([38, 152], jaw);
  const llx = ld > 0 ? lowBase[0] + (56 - lowBase[0]) * ld : lowBase[0] - 9 * round;
  const lly0 = lowBase[1] + 2 + gap * 0.45;
  const lly = lly0 + (150 - lly0) * ld;
  const upperLip = `M46 116 Q40 120 39 130 Q${ulx - 4} ${uly - 12} ${ulx} ${uly} Q${ulx + 7} ${uly + 2.5} 54 ${uly + 1} L55 132 Z`;
  const chin = jawPt([46, 198], jaw), gum = jawPt([60, 180], jaw);
  const ox = lowBase[0] - 9 * round + 3 * ld, fy = Math.max(lly + 9, lly0 + 9);
  const lowerLip = `M${llx} ${lly} Q${llx + 6} ${lly - 1.5} ${gum[0] - 3} ${gum[1] - 18} L${gum[0]} ${gum[1]} Q${chin[0] + 6} ${chin[1] - 6} ${chin[0]} ${chin[1]} Q${ox - 4} ${fy + 14} ${ox - 2} ${fy} Q${ox - 1} ${lly + 1} ${llx} ${lly} Z`;
  const lt = [[55, 178], [63, 177], [63.5, 160], [61, 154.5], [57, 154.5], [55, 158]].map(p => jawPt(p as Pt, jaw));
  const lowerTooth = `M${lt.map(p => p.map(n => n.toFixed(1)).join(' ')).join(' L')} Z`;
  // soft palate: raised = touches the back wall (no air through the nose)
  const v1: Pt = [196 + 6 * velum, 101 + 14 * velum], v2: Pt = [228 - 22 * velum, 97 + 40 * velum];
  const velumPath = smooth([[176, 108], v1, v2]);
  // front view of the lips
  const fw = 30 * (1 - 0.5 * round) + (round < 0.2 && gap < 6 ? 4 : 0);
  const fh = ld > 0.5 ? 1.5 : Math.max(0.6, gap * 1.1 * (1 - 0.15 * round));
  const teeth = round < 0.6 && (gap > 2.5 || ld > 0.5);
  const sway = Math.sin(phase / 60);
  const tongue = tonguePath(t);

  return (
    <svg viewBox="0 0 360 285" className={`w-full ${className}`} role="img" aria-label="Hình mặt cắt khoang miệng: vị trí lưỡi, môi và ngạc mềm">
      <defs>
        <marker id="mdArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={C.flow} /></marker>
        <marker id="mdArrowN" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={C.nasal} /></marker>
      </defs>
      {/* head */}
      <path d="M92 0 Q70 30 60 56 L29 100 Q24 108 33 113 L46 116 L46 196 Q46 222 70 230 Q120 238 160 245 L176 285 L262 285 L262 0 Z" fill={C.skin} stroke={C.skinLine} strokeWidth="1.2" />
      {/* nasal cavity */}
      <path d="M52 90 Q86 70 150 74 L238 78 L238 94 L200 99 L178 102 Q120 101 60 106 L40 109 Q44 100 52 90 Z" fill={C.air} />
      {/* oral cavity + pharynx */}
      <path d="M50 134 L60 127 Q72 117 88 113.5 Q130 105 178 108 L200 99 L238 92 L238 285 L203 285 L203 256 L150 238 Q104 224 69 190 L62 182 L48 182 Z" fill={C.air} />
      {/* hard palate (bone + gum ridge) between the nasal and oral cavities */}
      <path d={`${smooth(ROOF)} L178 102 Q120 99 62 105 L54 112 L53 129 Z`} fill="#efcab8" stroke={C.skinLine} strokeWidth="1" />
      <path d="M92 106 Q130 101 172 104" fill="none" stroke="#fbf3ee" strokeWidth="3" strokeLinecap="round" />
      {/* soft palate */}
      <path d={velumPath} fill="none" stroke={C.velum} strokeWidth="10" strokeLinecap="round" />
      <path d={velumPath} fill="none" stroke={C.skinLine} strokeWidth="1" strokeDasharray="2 3" opacity=".5" />
      {/* epiglottis & vocal folds */}
      <path d="M206 252 Q214 238 220 232" fill="none" stroke={C.velum} strokeWidth="5" strokeLinecap="round" />
      <path d="M210 272 L222 270 M238 272 L226 270" stroke={C.skinLine} strokeWidth="3" strokeLinecap="round" />
      {/* tongue */}
      <path d={tongue.fill} fill={C.tongue} />
      <path d={tongue.line} fill="none" stroke={C.tongueLine} strokeWidth="1.4" strokeLinejoin="round" />
      {/* teeth */}
      <path d="M53.5 128 Q58 126.5 62.5 127.5 L64 146 Q62.5 152.5 58.5 152.5 Q55 151 54 146 Z" fill={C.tooth} stroke={C.toothLine} strokeWidth="1" />
      <path d={lowerTooth} fill={C.tooth} stroke={C.toothLine} strokeWidth="1" />
      {/* lips */}
      <path d={upperLip} fill={C.lip} stroke={C.skinLine} strokeWidth="1" />
      <path d={lowerLip} fill={C.lip} stroke={C.skinLine} strokeWidth="1" />

      {/* air flows */}
      {flow.includes('air') && <path d="M30 153 L8 153" stroke={C.flow} strokeWidth="2.5" markerEnd="url(#mdArrow)" strokeDasharray="5 4" strokeDashoffset={-phase / 12} />}
      {flow.includes('puff') && <g stroke={C.flow} strokeWidth="2.5" markerEnd="url(#mdArrow)" strokeDasharray="5 4" strokeDashoffset={-phase / 8}>
        <path d="M30 150 L4 140" /><path d="M30 154 L2 154" /><path d="M30 158 L4 168" />
        <text x="2" y="132" fontSize="10" fill={C.flow} stroke="none" fontWeight="700">hơi mạnh!</text>
      </g>}
      {flow.includes('nasal') && <path d="M228 96 Q160 82 64 94 L30 110" fill="none" stroke={C.nasal} strokeWidth="2.5" markerEnd="url(#mdArrowN)" strokeDasharray="5 4" strokeDashoffset={-phase / 12} />}
      {flow.includes('fric') && at && <g stroke={C.flow} strokeWidth="1.5" fill="none" opacity=".9">
        {[0, 1, 2].map(i => <path key={i} d={`M${at[0] - 10 - i * 7} ${at[1] + 6 + sway * 2 * (i % 2 ? 1 : -1)} q3 -4 6 0 t6 0`} />)}
      </g>}
      {flow.includes('side') && <g fill={C.flow} fontSize="10" fontWeight="700"><text x="60" y="104">↙ hơi thoát</text><text x="60" y="114">hai bên lưỡi</text></g>}
      {flow.includes('voice') && <g>
        <path d={`M232 262 l4 ${3 + sway * 2} l4 -${3 + sway * 2} l4 ${3 + sway * 2} l4 -${3 + sway * 2}`} stroke={C.voice} strokeWidth="2" fill="none" />
        <text x="244" y="280" fontSize="9" fill={C.voice} fontWeight="700">rung</text>
      </g>}
      {at && <g>
        <circle cx={at[0]} cy={at[1]} r={7 + 2 * Math.abs(sway)} fill="none" stroke={C.contact} strokeWidth="2" opacity=".85" />
        <circle cx={at[0]} cy={at[1]} r="2.2" fill={C.contact} />
      </g>}

      {labels && <g fontSize="9" fill={C.label} style={{ paintOrder: 'stroke' }} stroke="#fff" strokeWidth="3" strokeLinejoin="round">
        <text x="112" y="88">khoang mũi</text>
        <text x="96" y="99">ngạc cứng</text>
        <text x="182" y="88">ngạc mềm</text>
        <text x="70" y="108" textAnchor="end">lợi</text>
        <text x="132" y="200">lưỡi</text>
        <text x="4" y="186">môi</text>
        <text x="66" y="244">răng / hàm</text>
        <text x="212" y="226" textAnchor="end">họng</text>
        <text x="192" y="282" textAnchor="end">dây thanh</text>
        <path d="M71 106 L78 116 M20 182 L36 172 M88 238 L60 180" stroke="#a8a29e" strokeWidth="0.8" fill="none" />
      </g>}

      {/* front view */}
      <g transform="translate(311 72)">
        <circle r="44" fill="#fff" stroke="#e7e5e4" />
        <text y="-31" textAnchor="middle" fontSize="9" fill={C.label}>môi nhìn thẳng</text>
        <ellipse rx={fw + 8} ry={fh / 2 + 8} fill={C.lip} stroke={C.skinLine} />
        <ellipse rx={fw} ry={fh / 2} fill="#5b2330" />
        {teeth && <rect x={-fw * 0.55} y={-fh / 2} width={fw * 1.1} height={Math.min(5, fh * 0.45)} rx="1.5" fill="#fff" />}
        {ld > 0.5 && <rect x={-12} y={-3} width={24} height={5} rx="1.5" fill="#fff" stroke={C.toothLine} strokeWidth=".6" />}
        <text y="38" textAnchor="middle" fontSize="9" fill={C.label}>{ld > 0.5 ? 'răng trên chạm môi dưới' : gap < 0.5 ? 'khép kín' : round > 0.5 ? 'tròn, chu ra' : gap > 12 ? 'mở rộng' : 'dẹt, hé'}</text>
      </g>
    </svg>
  );
}

/** Plays an articulation sequence like a short clip: animated diagram + captions + the sound. */
export function ArticulationPlayer({ steps, say, still, compact = false }: { steps: Step[]; say: string; still: number; compact?: boolean }) {
  const [ms, setMs] = useState<number | null>(null);
  const [slow, setSlow] = useState(false);
  const [labels, setLabels] = useState(false);
  const [phase, setPhase] = useState(0);
  const raf = useRef(0);
  const total = totalMs(steps);
  const speed = slow ? 0.5 : 1;

  const stop = () => { cancelAnimationFrame(raf.current); setMs(null); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  // gentle idle phase so air / vibration marks move even when paused
  useEffect(() => {
    if (ms !== null) return;
    let id = 0; const t0 = performance.now();
    const tick = (now: number) => { setPhase(now - t0); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [ms]);

  const play = () => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now(); let lastIdx = -1;
    const tick = (now: number) => {
      const el = (now - t0) * speed;
      if (el >= total + 400) { setMs(null); return; }
      const { idx } = poseAt(steps, steps[0].pose, el);
      if (idx !== lastIdx) { lastIdx = idx; const sv = steps[idx].say; if (sv) speak(typeof sv === 'string' ? sv : say, { rate: slow ? 0.55 : undefined }); }
      setMs(el); setPhase(now - t0);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const cur = ms === null ? { pose: steps[still].pose, idx: still } : poseAt(steps, steps[0].pose, ms);
  const st = steps[cur.idx];
  return (
    <div>
      <div className="relative rounded-xl bg-white border border-stone-200 overflow-hidden">
        <MouthDiagram pose={cur.pose} flow={st.flow} at={st.at} labels={labels} phase={phase} />
        {ms !== null && <div className="absolute left-0 bottom-0 h-1 bg-brand transition-none" style={{ width: `${Math.min(100, (100 * ms) / total)}%` }} />}
      </div>
      <div className={`mt-2 rounded-lg px-3 py-2 text-sm min-h-[2.75rem] ${ms === null ? 'bg-stone-50 text-stone-600' : 'bg-amber-50 text-amber-900'}`}>
        <b>{cur.idx + 1}/{steps.length}.</b> {st.cap}
      </div>
      <div className="flex flex-wrap gap-2 mt-2">
        {ms === null
          ? <button className="btn btn-primary !py-1.5" onClick={play}>▶ Xem động tác</button>
          : <button className="btn btn-ghost !py-1.5" onClick={stop}>■ Dừng</button>}
        <button className={`btn !py-1.5 ${slow ? 'btn-soft' : 'btn-ghost'}`} onClick={() => setSlow(s => !s)} aria-pressed={slow}>🐢 Chậm</button>
        {!compact && <button className={`btn !py-1.5 ${labels ? 'btn-soft' : 'btn-ghost'}`} onClick={() => setLabels(s => !s)} aria-pressed={labels}>🏷 Tên bộ phận</button>}
        {!compact && <button className="btn btn-ghost !py-1.5" onClick={() => speak(say, { rate: slow ? 0.55 : undefined })}>🔊 Nghe</button>}
      </div>
      {!compact && (
        <ol className="mt-3 space-y-1 text-sm">
          {steps.map((s, i) => <li key={i} className={`flex gap-2 ${i === cur.idx && ms !== null ? 'text-brand font-semibold' : 'text-stone-600'}`}><span className="w-5 shrink-0 text-right">{i + 1}.</span><span>{s.cap}</span></li>)}
        </ol>
      )}
    </div>
  );
}
