export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Word {
  id: string; s: string; alt: string[]; t?: string; py: string; pos: string; lv: Level;
  hv: string; vi: string[]; ex: number[]; f: number;
}
export interface Sentence { zh: string; py: string[]; vi?: string; en?: string }
export interface SentenceFile { sentences: Record<string, Sentence>; pool: number[] }

export interface CharInfo {
  c: string; lv: Level; wlv?: number; t?: string; py: string; hv: string; rad?: string; radHv?: string;
  dec?: string; comps: { c: string; hv: string }[]; ety?: string; ex: string[];
}

export type GrammarExercise =
  | { type: 'mcq'; q: string; vi?: string; options: string[]; answer: number; explain?: string }
  | { type: 'fill'; q: string; vi?: string; answer: string[]; explain?: string }
  | { type: 'order'; words: string[]; answer: string; vi?: string; explain?: string }
  | { type: 'judge'; q: string; answer: boolean; explain: string };

export interface GrammarPoint {
  no: number; level: Level; title: string; pattern: string; explain: string; tips?: string[];
  examples: { zh: string; vi: string; py: string[] }[]; exercises: GrammarExercise[];
}

export interface ReadingLine { sp?: string; zh: string; vi: string; py: string[] }
export interface Reading {
  id: string; level: Level; type: 'dialogue' | 'passage'; title: string; titleZh: string;
  lines: ReadingLine[]; questions: { q: string; vi?: string; options: string[]; answer: number }[];
}

export interface Lesson { id: string; idx: number; words: string[]; grammar: number[] }
export interface CourseLevel { level: Level; lessons: Lesson[]; readings: string[]; grammarCount: number }

export interface DictEntry { s: string; t: string; py: string; vi: string; lv?: number }
