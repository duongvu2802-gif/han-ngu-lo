import { useEffect, useRef, useState } from 'react';
import { micErrorMessage, micState, requestMic, startRecording, type MicState, type Recording } from '../lib/recorder';
import { chaoToSemi, classifyTone, TONE_TEMPLATES, trackPitch, updateBaseline, type PitchTrack } from '../lib/pitch';
import { assess, type SylResult } from '../lib/pronounce';
import { listen, recognitionSupported, speak } from '../lib/speech';
import { toneOf, TONE_CLASS } from '../lib/pinyin';
import { pinyin } from 'pinyin-pro';
import { SpeakButton, ZhText } from './Han';

/** Microphone permission banner with a button to request access and help when blocked. */
export function MicPermission({ onReady }: { onReady?: () => void }) {
  const [st, setSt] = useState<MicState>('unknown');
  const [err, setErr] = useState('');
  useEffect(() => { micState().then(s => { setSt(s); if (s === 'granted') onReady?.(); }); }, [onReady]);
  if (st === 'granted') return null;
  const ask = async () => { setErr(''); try { await requestMic(); setSt('granted'); onReady?.(); } catch (e) { setErr(micErrorMessage(e)); setSt('denied'); } };
  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm">
      {st === 'insecure' ? <div>⚠️ Micro chỉ hoạt động khi trang chạy qua <b>https://</b> hoặc <b>localhost</b>.</div>
        : st === 'unsupported' ? <div>⚠️ Trình duyệt này không hỗ trợ thu âm. Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.</div>
          : <>
            <div className="font-semibold text-sky-900">🎤 Cho phép dùng micro để luyện và chấm phát âm</div>
            <div className="text-sky-800 mt-1">Âm thanh chỉ được ghi tạm trên máy bạn để phân tích thanh điệu và cho bạn nghe lại. Riêng bước nhận diện lời nói (Chrome/Edge) do trình duyệt gửi tới dịch vụ nhận diện giọng nói của Google/Microsoft.</div>
            <button className="btn btn-primary mt-3" onClick={ask}>Cho phép dùng micro</button>
            {(err || st === 'denied') && <div className="text-red-700 mt-2">{err || 'Quyền micro đang bị chặn. Bấm biểu tượng 🔒 cạnh thanh địa chỉ → Micro → Cho phép, rồi tải lại trang.'}</div>}
          </>}
    </div>
  );
}

/** Pitch contour chart: learner's voice vs the ideal tone shapes of each syllable. */
export function PitchChart({ track, tones, height = 160 }: { track: PitchTrack | null; tones: number[]; height?: number }) {
  const W = 600, H = height, pad = 10;
  const y = (st: number) => H / 2 - (st / 9) * (H / 2 - pad);
  const t0 = track?.voicedStart ?? 0, t1 = track && track.voicedEnd > t0 ? track.voicedEnd : 1;
  const x = (t: number) => pad + ((t - t0) / (t1 - t0)) * (W - 2 * pad);
  const segs: string[] = [];
  if (track) {
    let cur: string[] = [];
    track.semis.forEach((s, i) => { const t = track.times[i]; if (s == null || t < t0 || t > t1) { if (cur.length > 1) segs.push(cur.join(' ')); cur = []; } else cur.push(`${x(t).toFixed(1)},${y(Math.max(-9, Math.min(9, s))).toFixed(1)}`); });
    if (cur.length > 1) segs.push(cur.join(' '));
  }
  const n = Math.max(1, tones.length);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl bg-white border border-stone-200" role="img" aria-label="Biểu đồ cao độ giọng nói">
      {[-6, 0, 6].map(s => <line key={s} x1={0} x2={W} y1={y(s)} y2={y(s)} stroke="#f0ebe5" />)}
      <text x={4} y={14} fontSize="11" fill="#a8a29e">cao</text><text x={4} y={H - 4} fontSize="11" fill="#a8a29e">thấp</text>
      {tones.map((tone, i) => {
        const tpl = TONE_TEMPLATES[tone] || TONE_TEMPLATES[5];
        const xs = (k: number) => pad + ((i + (0.1 + 0.8 * (k / (tpl.length - 1)))) / n) * (W - 2 * pad);
        const color = ['#78716c', '#dc2626', '#16a34a', '#2563eb', '#9333ea', '#78716c'][tone] || '#78716c';
        return <polyline key={i} points={tpl.map((c, k) => `${xs(k)},${y(chaoToSemi(c))}`).join(' ')} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" opacity={0.18} />;
      })}
      {segs.map((p, i) => <polyline key={i} points={p} fill="none" stroke="#1c1917" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />)}
      {!track && <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="13" fill="#a8a29e">Đường mờ = thanh điệu chuẩn · Đường đen = giọng của bạn (sau khi ghi âm)</text>}
    </svg>
  );
}

const STATUS = { ok: ['bg-emerald-100 text-emerald-800', 'Đúng'], tone: ['bg-amber-100 text-amber-800', 'Sai thanh'], sound: ['bg-red-100 text-red-800', 'Sai âm'], missing: ['bg-stone-100 text-stone-600', 'Chưa rõ'] } as const;

export interface PronResult { score: number; recognised: string; tone?: number | null }

/**
 * Full pronunciation trainer: model audio, record, play back, pitch chart, recognition-based per-syllable feedback.
 * onResult fires after each attempt.
 */
export default function PronunciationTrainer({ text, py, vi, onResult, compact }: { text: string; py?: string[]; vi?: string; onResult?: (r: PronResult) => void; compact?: boolean }) {
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'rec' | 'analysing'>('idle');
  const [level, setLevel] = useState(0);
  const [rec, setRec] = useState<Recording | null>(null);
  const [track, setTrack] = useState<PitchTrack | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [syl, setSyl] = useState<SylResult[] | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [toneGuess, setToneGuess] = useState<{ tone: number | null; confidence: string } | null>(null);
  const [err, setErr] = useState('');
  const stopRef = useRef<() => void>(() => {});
  const audioRef = useRef<HTMLAudioElement>(null);
  const hanChars = [...text].filter(c => /\p{Script=Han}/u.test(c));
  const targetPy = py && py.filter(Boolean).length === hanChars.length ? py.filter(Boolean) : pinyin(text, { type: 'all' }).filter(x => x.isZh).map(x => x.pinyin);
  const tones = targetPy.map(toneOf);
  useEffect(() => { setRec(null); setTrack(null); setHeard(null); setSyl(null); setScore(null); setToneGuess(null); setErr(''); }, [text]);

  const record = async () => {
    setErr(''); setHeard(null); setSyl(null); setScore(null); setToneGuess(null);
    try { await requestMic(); setReady(true); } catch (e) { setErr(micErrorMessage(e)); return; }
    setPhase('rec');
    const r = startRecording({ onLevel: setLevel, maxMs: Math.min(12000, 2500 + hanChars.length * 700) });
    stopRef.current = r.stop;
    const recog = recognitionSupported() ? listen().catch(() => [] as string[]) : Promise.resolve(null);
    try {
      const recording = await r.done;
      setPhase('analysing');
      setRec(recording);
      const tr = trackPitch(recording.pcm, recording.sampleRate);
      setTrack(tr);
      let tg = null;
      if (hanChars.length === 1) { tg = classifyTone(tr); setToneGuess(tg); }
      if (tr.medianHz) updateBaseline(tr.medianHz);
      const alts = await Promise.race([recog, new Promise<string[]>(res => setTimeout(() => res([]), 4000))]);
      let sc: number;
      if (alts && alts.length) {
        const best = alts.map(a => ({ a, r: assess(text, a, targetPy) })).sort((x, y) => y.r.score - x.r.score)[0];
        setHeard(best.a); setSyl(best.r.syllables); sc = best.r.score;
        if (tg?.tone && hanChars.length === 1 && tg.tone !== tones[0] && tg.confidence !== 'thấp') sc = Math.min(sc, 60);
      } else {
        // recogniser unavailable or heard nothing: fall back to pitch analysis only
        if (alts) setHeard('');
        const voiced = tr.hz.filter(Boolean).length;
        sc = !tr.medianHz || voiced < 8 ? 0 : tg?.tone ? (tg.tone === tones[0] ? 80 : 40) : 50;
      }
      setScore(sc);
      onResult?.({ score: sc, recognised: alts?.[0] || '', tone: tg?.tone });
    } catch (e) { setErr(micErrorMessage(e)); }
    setPhase('idle');
  };

  return (
    <div className="space-y-3">
      {!ready && <MicPermission onReady={() => setReady(true)} />}
      {!compact && (
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <ZhText text={text} py={py} size="text-4xl" forcePinyin />
          {vi && <div className="w-full text-center text-stone-500 -mt-2">{vi}</div>}
        </div>
      )}
      <div className="flex justify-center gap-2 flex-wrap">
        <SpeakButton text={text} label="Nghe mẫu" />
        <button className="btn btn-ghost" onClick={() => speak(text, { rate: 0.55 })}>🐢 Mẫu chậm</button>
        {phase === 'rec'
          ? <button className="btn bg-red-600 text-white" onClick={() => stopRef.current()}>
            <span className="relative flex w-3 h-3"><span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 animate-ping" /><span className="w-3 h-3 rounded-full bg-white" /></span>
            Đang ghi… bấm để dừng</button>
          : <button className="btn btn-primary" disabled={phase === 'analysing'} onClick={record}>🎤 {rec ? 'Ghi âm lại' : 'Ghi âm & chấm điểm'}</button>}
        {rec && <button className="btn btn-ghost" onClick={() => audioRef.current?.play()}>▶ Nghe giọng bạn</button>}
        {rec && <button className="btn btn-ghost" onClick={() => { speak(text, { onEnd: () => setTimeout(() => audioRef.current?.play(), 300) }); }}>⇄ So sánh</button>}
      </div>
      {phase === 'rec' && <div className="h-2 max-w-xs mx-auto bg-stone-200 rounded-full overflow-hidden"><div className="h-full bg-red-500 transition-all" style={{ width: `${level * 100}%` }} /></div>}
      {phase === 'analysing' && <div className="text-center text-sm text-stone-500">Đang phân tích…</div>}
      {rec && <audio ref={audioRef} src={rec.url} className="hidden" />}
      {err && <div className="text-sm text-red-700 text-center">{err}</div>}

      <PitchChart track={track} tones={tones} height={compact ? 120 : 160} />
      <div className="flex justify-center gap-3 text-xs text-stone-500 flex-wrap">
        {tones.map((t, i) => <span key={i}><b className="han text-base text-ink">{hanChars[i]}</b> <span className={TONE_CLASS[t]}>{targetPy[i]}</span></span>)}
      </div>

      {score !== null && (
        <div className="rounded-xl border border-stone-200 bg-white p-4 pop">
          <div className="flex items-center gap-4">
            <div className={`text-4xl font-bold tabular-nums ${score >= 80 ? 'text-emerald-600' : score >= 60 ? 'text-amber-600' : 'text-red-600'}`}>{score}</div>
            <div className="text-sm">
              <div className="font-semibold">{score >= 85 ? 'Rất tốt! 🎉' : score >= 70 ? 'Khá tốt, chỉnh thêm một chút' : score >= 50 ? 'Cần luyện thêm' : 'Hãy nghe mẫu và thử lại'}</div>
              {heard !== null && <div className="text-stone-500">Máy nghe được: <span className="han text-base text-ink">{heard || '(không nhận ra lời — hãy nói rõ, gần micro; điểm tạm tính theo cao độ)'}</span></div>}
              {!recognitionSupported() && <div className="text-stone-500">Trình duyệt không có nhận diện giọng nói, điểm chỉ dựa trên phân tích thanh điệu.</div>}
            </div>
          </div>
          {toneGuess && (
            <div className="text-sm mt-2">Phân tích cao độ: bạn đọc giống <b className={TONE_CLASS[toneGuess.tone || 0]}>{toneGuess.tone ? `thanh ${toneGuess.tone}` : 'không xác định'}</b> (độ tin cậy {toneGuess.confidence}){toneGuess.tone && toneGuess.tone !== tones[0] ? ` — cần đọc thanh ${tones[0]}.` : toneGuess.tone ? ' ✓' : ''}</div>
          )}
          {syl && (
            <div className="mt-3 space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {syl.map((s, i) => <span key={i} className={`chip ${STATUS[s.status][0]}`} title={STATUS[s.status][1]}><span className="han text-base">{s.han}</span> {s.target}{s.status !== 'ok' && s.heard ? ` → ${s.heard}` : ''}</span>)}
              </div>
              {syl.filter(s => s.status !== 'ok').slice(0, 4).map((s, i) => (
                <div key={i} className="text-sm bg-amber-50 border border-amber-100 rounded-lg p-2">
                  <b className="han">{s.han}</b> ({s.target}) — <span className="font-semibold">{STATUS[s.status][1]}</span>
                  <ul className="list-disc pl-5 text-stone-700">{s.tips.filter(Boolean).map((t, k) => <li key={k}>{t}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
