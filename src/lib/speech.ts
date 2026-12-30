// Text-to-speech and speech recognition through the browser's built-in engines (free, no server).
import { pinyin } from 'pinyin-pro';
import { getProgress } from './store';

let voices: SpeechSynthesisVoice[] = [];
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
function refreshVoices() { voices = synth?.getVoices() || []; }
refreshVoices();
synth?.addEventListener?.('voiceschanged', refreshVoices);

export function chineseVoices() {
  return voices.filter(v => /^zh[-_](CN|Hans)/i.test(v.lang) || v.lang === 'zh' || /普通话|Mandarin|Xiaoxiao|Yunxi|Huihui|Kangkang|Yaoyao/i.test(v.name));
}
function bestVoice() {
  const pref = getProgress().settings.voice;
  const zh = chineseVoices();
  return zh.find(v => v.name === pref)
    || zh.find(v => /Xiaoxiao|Natural|Online/i.test(v.name))
    || zh.find(v => /Google/i.test(v.name))
    || zh[0];
}
export const ttsSupported = () => !!synth;
export const hasChineseVoice = () => chineseVoices().length > 0;

export function speak(text: string, opts: { rate?: number; onEnd?: () => void } = {}) {
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  const v = bestVoice(); if (v) u.voice = v;
  u.rate = opts.rate ?? getProgress().settings.rate;
  if (opts.onEnd) u.onend = opts.onEnd;
  synth.speak(u);
}
export const stopSpeaking = () => synth?.cancel();

// ---------- Speech recognition ----------
type SR = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
const SRClass = typeof window !== 'undefined' ? ((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => SR) | undefined : undefined;
export const recognitionSupported = () => !!SRClass;

export function listen(): Promise<string[]> {
  return new Promise((resolve, reject) => {
    if (!SRClass) return reject(new Error('Trình duyệt không hỗ trợ nhận diện giọng nói (hãy dùng Chrome hoặc Edge).'));
    const r = new SRClass();
    r.lang = 'zh-CN'; r.interimResults = false; r.maxAlternatives = 5;
    let done = false;
    r.onresult = e => { done = true; resolve(Array.from(e.results[0]).map(a => a.transcript)); };
    r.onerror = e => { done = true; reject(new Error(e.error === 'not-allowed' ? 'Bạn chưa cho phép dùng micro.' : e.error === 'no-speech' ? 'Không nghe thấy giọng nói, hãy thử lại.' : `Lỗi nhận diện: ${e.error}`)); };
    r.onend = () => { if (!done) reject(new Error('Không nghe thấy giọng nói, hãy thử lại.')); };
    r.start();
  });
}

/** Scores a spoken attempt against the target: character match and tone-accurate pinyin match (0-100). */
export function scoreSpeech(target: string, heard: string[]) {
  const clean = (s: string) => [...s].filter(c => /\p{Script=Han}/u.test(c)).join('');
  const t = clean(target);
  const tp = pinyin(t, { type: 'array', toneType: 'num' });
  let best = { score: 0, text: heard[0] || '' };
  for (const h of heard) {
    const hc = clean(h);
    const hp = pinyin(hc, { type: 'array', toneType: 'num' });
    const charSim = 1 - levenshtein([...t], [...hc]) / Math.max(t.length, hc.length, 1);
    const pySim = 1 - levenshtein(tp, hp) / Math.max(tp.length, hp.length, 1);
    const score = Math.round(100 * Math.max(charSim, pySim * 0.95));
    if (score > best.score) best = { score, text: h };
  }
  return best;
}

export function levenshtein<T>(a: T[], b: T[]) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
