// Turns the saved test history into per-skill scores and a concrete next step.
import type { Progress } from './store';

export type SkillKey = 'nghe' | 'tuvung' | 'doc' | 'nguphap';
export const SKILL_NAME: Record<SkillKey, string> = { nghe: 'Nghe', tuvung: 'Từ vựng', doc: 'Đọc hiểu', nguphap: 'Ngữ pháp – Viết' };
export const SKILL_ICON: Record<SkillKey, string> = { nghe: '🎧', tuvung: '🔤', doc: '📖', nguphap: '📐' };
/** Where to practise a skill outside the tests. */
export const SKILL_PRACTICE: Record<SkillKey, { to: string; label: string }> = {
  nghe: { to: '/listening', label: 'Luyện nghe' },
  tuvung: { to: '/review', label: 'Ôn từ vựng' },
  doc: { to: '/reading', label: 'Bài đọc' },
  nguphap: { to: '/grammar', label: 'Ngữ pháp' },
};

/** Level a test belongs to, from its id (lesson-L2-007, level-2, skill-nghe-2, unit-2-3, review-2). */
export function testLevel(id: string): number | null {
  const m = /^lesson-L(\d)-/.exec(id) || /^(?:level|review)-(\d)$/.exec(id) || /^skill-\w+-(\d)$/.exec(id) || /^unit-(\d)-/.exec(id);
  return m ? Number(m[1]) : null;
}
/** Which skill a section of a test measures. Skill tests measure their own skill throughout. */
function sectionSkill(testId: string, section: string): SkillKey | null {
  const sk = /^skill-(\w+)-/.exec(testId)?.[1];
  if (sk === 'nghe' || sk === 'tuvung' || sk === 'doc' || sk === 'nguphap') return sk;
  if (/Nghe/i.test(section)) return 'nghe';
  if (/Từ vựng/i.test(section)) return 'tuvung';
  if (/Ngữ pháp/i.test(section)) return 'nguphap';
  if (/Đọc/i.test(section)) return 'doc';
  return null;
}

export interface SkillScore { skill: SkillKey; score: number; n: number; last: number }
const WINDOW = 5;            // the most recent measurements of a skill that count
const RECENT = 60 * 864e5;   // ignore results older than 60 days

/**
 * Skill scores for one level: the average of the most recent section results of that skill
 * across all tests of the level (lesson tests, unit tests, mock tests, skill tests).
 */
export function skillScores(p: Progress, lv: number, now = Date.now()): SkillScore[] {
  const pts: Record<SkillKey, { at: number; v: number }[]> = { nghe: [], tuvung: [], doc: [], nguphap: [] };
  for (const [id, atts] of Object.entries(p.attempts)) {
    if (testLevel(id) !== lv) continue;
    for (const a of atts) {
      if (now - a.at > RECENT) continue;
      const isSkill = id.startsWith('skill-');
      const secs = isSkill ? { all: a.score } : a.sections;
      if (!secs) continue;
      // A skill measured by several sections of one attempt counts once, as their mean.
      const per: Partial<Record<SkillKey, number[]>> = {};
      for (const [s, v] of Object.entries(secs)) { const k = sectionSkill(id, s); if (k) (per[k] ||= []).push(v); }
      for (const [k, vs] of Object.entries(per) as [SkillKey, number[]][]) pts[k].push({ at: a.at, v: vs.reduce((x, y) => x + y, 0) / vs.length });
    }
  }
  return (Object.keys(pts) as SkillKey[]).flatMap(skill => {
    const recent = pts[skill].sort((a, b) => b.at - a.at).slice(0, WINDOW);
    if (!recent.length) return [];
    return [{ skill, score: Math.round(recent.reduce((x, y) => x + y.v, 0) / recent.length), n: recent.length, last: recent[0].at }];
  });
}

/** The level the learner has most recently been tested on. */
export function activeLevel(p: Progress): number | null {
  let best: { lv: number; at: number } | null = null;
  for (const [id, atts] of Object.entries(p.attempts)) {
    const lv = testLevel(id); const at = atts[atts.length - 1]?.at;
    if (lv && at && (!best || at > best.at)) best = { lv, at };
  }
  return best?.lv ?? null;
}

export const WEAK = 80;
/** The weakest skill below WEAK, if any. */
export function weakest(scores: SkillScore[]) {
  const w = scores.filter(s => s.score < WEAK).sort((a, b) => a.score - b.score);
  return w[0] || null;
}
