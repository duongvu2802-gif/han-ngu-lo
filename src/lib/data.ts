// Loads and caches the static JSON data produced by scripts/build-data.mjs.
import { useEffect, useState } from 'react';
import type { CharInfo, CourseLevel, DictEntry, GrammarPoint, Level, Reading, SentenceFile, Word } from './types';

const BASE = `${import.meta.env.BASE_URL}data/`;
const cache = new Map<string, Promise<unknown>>();

export function load<T>(file: string): Promise<T> {
  if (!cache.has(file)) {
    const p = fetch(BASE + file).then(r => {
      if (!r.ok) throw new Error(`Không tải được ${file}`);
      return file.endsWith('.json') ? r.json() : r.text();
    });
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return cache.get(file) as Promise<T>;
}

export const LEVELS: Level[] = [1, 2, 3, 4, 5, 6, 7];
export const levelName = (lv: number) => (lv >= 7 ? 'HSK 7–9' : `HSK ${lv}`);
export const levelTier = (lv: number) => (lv <= 3 ? 'Sơ cấp' : lv <= 6 ? 'Trung cấp' : 'Cao cấp');

export const getCourse = () => load<CourseLevel[]>('course.json');
export const getWords = (lv: number) => load<Word[]>(`words-L${lv}.json`);
export const getSentences = (lv: number) => load<SentenceFile>(`sentences-L${lv}.json`);
export const getGrammar = (lv: number) => load<GrammarPoint[]>(`grammar-L${lv}.json`);
export const getReadings = (lv: number) => load<Reading[]>(`readings-L${lv}.json`);
export const getChars = () => load<CharInfo[]>('chars.json');
export const getSyllables = () => load<Record<string, string>>('syllables.json');

/** All sentences of levels 1..lv merged (examples can come from lower levels). */
export async function getSentencesUpTo(lv: number) {
  const files = await Promise.all(LEVELS.filter(l => l <= Math.max(lv, 2)).map(getSentences));
  return Object.assign({}, ...files.map(f => f.sentences)) as SentenceFile['sentences'];
}

let wordIndex: Promise<Map<string, Word>> | null = null;
export function getAllWords() {
  wordIndex ||= Promise.all(LEVELS.map(getWords)).then(ls => new Map(ls.flat().map(w => [w.id, w])));
  return wordIndex;
}

let dictP: Promise<{ entries: DictEntry[]; bySimp: Map<string, DictEntry[]>; maxLen: number }> | null = null;
export function getDict() {
  dictP ||= load<string>('dict.tsv').then(text => {
    const entries: DictEntry[] = [];
    const bySimp = new Map<string, DictEntry[]>();
    let maxLen = 1;
    for (const line of text.split('\n')) {
      const [s, t, py, vi, lv] = line.split('\t');
      if (!s) continue;
      const e = { s, t: t || s, py, vi, lv: lv ? Number(lv) : undefined };
      entries.push(e);
      const arr = bySimp.get(s); arr ? arr.push(e) : bySimp.set(s, [e]);
      if (e.t !== s) { const a2 = bySimp.get(e.t); a2 ? a2.push(e) : bySimp.set(e.t, [e]); }
      if (s.length > maxLen && s.length <= 8) maxLen = s.length;
    }
    return { entries, bySimp, maxLen };
  });
  return dictP;
}

/** Generic async-data hook. */
export function useData<T>(fn: () => Promise<T>, deps: unknown[] = []): { data: T | undefined; error?: string } {
  const [state, setState] = useState<{ data: T | undefined; error?: string }>({ data: undefined });
  useEffect(() => {
    let alive = true;
    setState({ data: undefined });
    fn().then(d => alive && setState({ data: d }), e => alive && setState({ data: undefined, error: String(e?.message || e) }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const pick = <T,>(arr: T[], n: number) => shuffle(arr).slice(0, n);
