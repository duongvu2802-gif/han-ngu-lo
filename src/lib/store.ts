// Learner progress, stored locally in the browser (no account needed).
import { useSyncExternalStore } from 'react';
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade } from 'ts-fsrs';
import type { Exercise } from './exercises';

export interface Settings { showPinyin: boolean; showHv: boolean; toneColors: boolean; rate: number; dailyGoal: number; voice?: string }
/** One finished test. `form` = id of the fixed form used (its creation time), absent for a random form. */
export interface Attempt { at: number; score: number; correct: number; total: number; secs?: number; sections?: Record<string, number>; form?: number }
export interface TestMeta { title: string; link: string; pass: number }
export interface FixedForm { created: number; exercises: Exercise[] }
export interface Progress {
  version: 1;
  lessons: Record<string, number>;      // lessonId -> best score (0-100)
  tests: Record<string, number>;        // testId -> best score
  grammar: Record<string, number>;      // "lv-no" -> best score
  readings: Record<string, number>;     // readingId -> best score
  pinyin: Record<string, number>;       // pinyin lesson -> best score
  cards: Record<string, Card>;          // wordId -> FSRS card
  xpByDay: Record<string, number>;      // YYYY-MM-DD -> xp
  attempts: Record<string, Attempt[]>;  // testId -> every attempt, oldest first
  testMeta: Record<string, TestMeta>;   // testId -> how to show / reopen it
  fixedForms: Record<string, FixedForm>; // testId -> the saved fixed question set
  settings: Settings;
}

const KEY = 'hanngulo-progress-v1';
const defaults = (): Progress => ({
  version: 1, lessons: {}, tests: {}, grammar: {}, readings: {}, pinyin: {}, cards: {}, xpByDay: {}, attempts: {}, testMeta: {}, fixedForms: {},
  settings: { showPinyin: true, showHv: true, toneColors: true, rate: 0.85, dailyGoal: 50 },
});

function revive(p: Progress): Progress {
  for (const c of Object.values(p.cards)) {
    c.due = new Date(c.due);
    if (c.last_review) c.last_review = new Date(c.last_review);
  }
  return p;
}

let state: Progress = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); return revive({ ...defaults(), ...p, settings: { ...defaults().settings, ...p.settings } }); }
  } catch { /* corrupted storage → start fresh */ }
  return defaults();
})();

const listeners = new Set<() => void>();
function commit(next: Progress) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota */ }
  listeners.forEach(l => l());
}
export function update(fn: (draft: Progress) => void) {
  const draft: Progress = structuredClone(state);
  fn(draft);
  commit(revive(draft));
}
export const getProgress = () => state;
export function useProgress() {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => state);
}

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function addXp(n: number) { update(p => { const k = today(); p.xpByDay[k] = (p.xpByDay[k] || 0) + n; }); }
export function streak(p: Progress) {
  let s = 0; const d = new Date();
  const key = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  if (!p.xpByDay[key(d)]) d.setDate(d.getDate() - 1); // today not yet studied: streak still alive from yesterday
  while (p.xpByDay[key(d)]) { s++; d.setDate(d.getDate() - 1); }
  return s;
}
export const totalXp = (p: Progress) => Object.values(p.xpByDay).reduce((a, b) => a + b, 0);
export function recordBest(kind: 'lessons' | 'tests' | 'grammar' | 'readings' | 'pinyin', id: string, score: number) {
  update(p => { p[kind][id] = Math.max(p[kind][id] || 0, score); });
}

// ---------- Test history ----------
const MAX_ATTEMPTS = 200;
export function recordAttempt(id: string, meta: TestMeta, a: Attempt) {
  update(p => {
    p.testMeta[id] = meta;
    (p.attempts[id] ||= []).push(a);
    if (p.attempts[id].length > MAX_ATTEMPTS) p.attempts[id].splice(0, p.attempts[id].length - MAX_ATTEMPTS);
    p.tests[id] = Math.max(p.tests[id] || 0, a.score);
  });
}
export function clearAttempts(id: string) { update(p => { delete p.attempts[id]; }); }
export function saveFixedForm(id: string, exercises: Exercise[]) {
  const form = { created: Date.now(), exercises: structuredClone(exercises) };
  update(p => { p.fixedForms[id] = form; });
  return form;
}
/** Percentage correct per exercise section (e.g. Nghe / Đọc), from the exercises and the wrong ones. */
export function sectionScores(exercises: Exercise[], wrong: Exercise[]) {
  const tot: Record<string, number> = {}, bad: Record<string, number> = {};
  const wrongIds = new Set(wrong.map(e => e.id));
  for (const e of exercises) { const s = e.section || 'Chung'; tot[s] = (tot[s] || 0) + 1; if (wrongIds.has(e.id)) bad[s] = (bad[s] || 0) + 1; }
  if (Object.keys(tot).length < 2) return undefined;
  return Object.fromEntries(Object.entries(tot).map(([s, n]) => [s, Math.round(100 * (n - (bad[s] || 0)) / n)]));
}

// ---------- Spaced repetition (FSRS) ----------
const scheduler = fsrs(generatorParameters({ enable_fuzz: true, request_retention: 0.9 }));
export { Rating };
export function addCards(wordIds: string[]) {
  update(p => { const now = new Date(); for (const id of wordIds) if (!p.cards[id]) p.cards[id] = createEmptyCard(now); });
}
export function reviewCard(wordId: string, rating: Grade) {
  update(p => {
    const card = p.cards[wordId] || createEmptyCard(new Date());
    p.cards[wordId] = scheduler.next(card, new Date(), rating).card;
  });
}
export function previewIntervals(wordId: string) {
  const card = state.cards[wordId] || createEmptyCard(new Date());
  const now = new Date();
  const r = scheduler.repeat(card, now);
  const fmt = (d: Date) => {
    const m = (d.getTime() - now.getTime()) / 60000;
    return m < 60 ? `${Math.max(1, Math.round(m))} phút` : m < 1440 ? `${Math.round(m / 60)} giờ` : m < 43200 ? `${Math.round(m / 1440)} ngày` : `${Math.round(m / 43200)} tháng`;
  };
  return { [Rating.Again]: fmt(r[Rating.Again].card.due), [Rating.Hard]: fmt(r[Rating.Hard].card.due), [Rating.Good]: fmt(r[Rating.Good].card.due), [Rating.Easy]: fmt(r[Rating.Easy].card.due) } as Record<number, string>;
}
export const dueCards = (p: Progress, now = new Date()) => Object.entries(p.cards).filter(([, c]) => c.due <= now).map(([id]) => id);

export function exportProgress() { return JSON.stringify(state); }
export function importProgress(json: string) { const p = JSON.parse(json); if (p.version !== 1) throw new Error('File không hợp lệ'); commit(revive({ ...defaults(), ...p })); }
export function resetProgress() { commit(defaults()); }
