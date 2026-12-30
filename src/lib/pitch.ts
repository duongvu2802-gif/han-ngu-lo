// Pitch (F0) tracking with a simplified YIN detector, plus Mandarin tone templates and tone classification.

export interface PitchTrack { times: number[]; semis: (number | null)[]; hz: (number | null)[]; voicedStart: number; voicedEnd: number; medianHz: number }

const TARGET_SR = 16000;
function downsample(pcm: Float32Array, sr: number) {
  const f = Math.max(1, Math.round(sr / TARGET_SR));
  const out = new Float32Array(Math.floor(pcm.length / f));
  for (let i = 0; i < out.length; i++) { let s = 0; for (let k = 0; k < f; k++) s += pcm[i * f + k]; out[i] = s / f; }
  return { x: out, sr: sr / f };
}

function yin(frame: Float32Array, sr: number, fmin = 70, fmax = 450, thr = 0.15): number | null {
  const maxLag = Math.min(Math.floor(sr / fmin), frame.length >> 1), minLag = Math.floor(sr / fmax);
  const W = frame.length - maxLag;
  const d = new Float32Array(maxLag + 1);
  for (let tau = 1; tau <= maxLag; tau++) { let s = 0; for (let i = 0; i < W; i++) { const v = frame[i] - frame[i + tau]; s += v * v; } d[tau] = s; }
  let run = 0; const cmnd = new Float32Array(maxLag + 1); cmnd[0] = 1;
  for (let tau = 1; tau <= maxLag; tau++) { run += d[tau]; cmnd[tau] = run ? (d[tau] * tau) / run : 1; }
  let tau = -1;
  for (let t = minLag; t <= maxLag; t++) if (cmnd[t] < thr) { while (t + 1 <= maxLag && cmnd[t + 1] < cmnd[t]) t++; tau = t; break; }
  if (tau < 0) return null;
  const a = cmnd[tau - 1] ?? cmnd[tau], b = cmnd[tau], c = cmnd[tau + 1] ?? cmnd[tau];
  const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
  return sr / (tau + (Number.isFinite(shift) ? shift : 0));
}

export function trackPitch(pcm: Float32Array, sampleRate: number): PitchTrack {
  const { x, sr } = downsample(pcm, sampleRate);
  const win = Math.round(sr * 0.04), hop = Math.round(sr * 0.01);
  let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
  const hz: (number | null)[] = [], times: number[] = [];
  for (let i = 0; i + win < x.length; i += hop) {
    const fr = x.subarray(i, i + win);
    let e = 0; for (const v of fr) e += v * v;
    const rms = Math.sqrt(e / win);
    times.push(i / sr);
    hz.push(rms > Math.max(0.01, peak * 0.08) ? yin(fr, sr) : null);
  }
  // median smoothing + octave-jump correction
  const sm = hz.map((v, i) => {
    if (v == null) return null;
    const n = hz.slice(Math.max(0, i - 2), i + 3).filter((y): y is number => y != null).sort((a, b) => a - b);
    const med = n[n.length >> 1];
    if (v > med * 1.7) return v / 2; if (v < med / 1.7) return v * 2;
    return med;
  });
  // drop isolated voiced frames
  for (let i = 0; i < sm.length; i++) if (sm[i] != null && sm[i - 1] == null && sm[i + 1] == null) sm[i] = null;
  const voiced = sm.filter((v): v is number => v != null).sort((a, b) => a - b);
  const medianHz = voiced[voiced.length >> 1] || 0;
  const semis = sm.map(v => (v == null || !medianHz ? null : 12 * Math.log2(v / medianHz)));
  const first = semis.findIndex(v => v != null);
  let last = -1; for (let i = semis.length - 1; i >= 0; i--) if (semis[i] != null) { last = i; break; }
  return { times, semis, hz: sm, voicedStart: first < 0 ? 0 : times[first], voicedEnd: last < 0 ? 0 : times[last], medianHz };
}

/** Chao tone letters converted to semitones relative to the speaker's middle pitch. */
export const TONE_TEMPLATES: Record<number, number[]> = { 1: [5, 5], 2: [3, 5], 3: [2, 1, 1.2, 3], 4: [5, 1], 5: [3, 2.6] };
export const chaoToSemi = (c: number) => (c - 3) * 2.4;

let baseline: number | null = null; // speaker's habitual median (Hz), learnt over the session
export function updateBaseline(hz: number) { if (hz > 0) baseline = baseline ? baseline * 0.7 + hz * 0.3 : hz; }

/** Estimates the tone of a single isolated syllable from its pitch track. */
export function classifyTone(tr: PitchTrack): { tone: number | null; confidence: 'cao' | 'vừa' | 'thấp' } {
  const ref = baseline || tr.medianHz;
  const pts = tr.hz.map(v => (v == null ? null : 12 * Math.log2(v / ref))).filter((v): v is number => v != null);
  if (pts.length < 6) return { tone: null, confidence: 'thấp' };
  const k = (f: number) => { const i = Math.min(pts.length - 1, Math.round(f * (pts.length - 1))); const s = pts.slice(Math.max(0, i - 1), i + 2); return s.reduce((a, b) => a + b, 0) / s.length; };
  const p = [0, 0.25, 0.5, 0.75, 1].map(k);
  const range = Math.max(...p) - Math.min(...p);
  const minIdx = p.indexOf(Math.min(...p)), maxIdx = p.indexOf(Math.max(...p));
  const rise = p[4] - p[0];
  if (range < 1.6) return { tone: 1, confidence: range < 1 ? 'cao' : 'vừa' };
  if (minIdx >= 1 && minIdx <= 3 && p[minIdx] < p[0] - 0.8 && p[4] > p[minIdx] + 1.2) return { tone: 3, confidence: 'vừa' };
  if (rise > 1.5 && minIdx <= 1) return { tone: 2, confidence: rise > 3 ? 'cao' : 'vừa' };
  if (-rise > 2 && maxIdx <= 1) return { tone: p[0] < 0.5 && baseline ? 3 : 4, confidence: -rise > 4 ? 'cao' : 'vừa' };
  if (Math.min(...p) < -2.5) return { tone: 3, confidence: 'thấp' };
  return { tone: rise > 0 ? 2 : 4, confidence: 'thấp' };
}
