import type { CourseLevel, Lesson } from './types';
import type { Progress } from './store';

export const PASS = 80;
export const UNIT_SIZE = 5; // lessons per unit test
export const LEVEL_INFO: Record<number, { goal: string; words: string; can: string }> = {
  1: { goal: 'Làm quen, giao tiếp cực cơ bản', words: '500 từ · 300 chữ', can: 'Chào hỏi, giới thiệu bản thân, số đếm, thời gian, mua bán đơn giản.' },
  2: { goal: 'Giao tiếp đời sống đơn giản', words: '1.272 từ · 600 chữ', can: 'Nói về gia đình, sở thích, công việc, đi lại, mua sắm, thời tiết.' },
  3: { goal: 'Tự xoay xở trong sinh hoạt hằng ngày', words: '2.245 từ · 900 chữ', can: 'Kể việc đã làm, so sánh, nêu kế hoạch, đọc tin nhắn và đoạn văn ngắn.' },
  4: { goal: 'Trao đổi trôi chảy chủ đề quen thuộc', words: '3.245 từ · 1.200 chữ', can: 'Bày tỏ quan điểm, đọc bài báo đơn giản, viết đoạn văn ngắn.' },
  5: { goal: 'Đọc hiểu báo chí, giao tiếp công việc', words: '4.316 từ · 1.500 chữ', can: 'Thảo luận vấn đề xã hội, đọc văn bản dài, viết thư/báo cáo ngắn.' },
  6: { goal: 'Sử dụng thành thạo trong học tập, làm việc', words: '5.456 từ · 1.800 chữ', can: 'Hiểu phim, tin tức, văn bản chuyên ngành phổ thông; thuyết trình.' },
  7: { goal: 'Trình độ cao cấp, học thuật – chuyên môn', words: '11.092 từ · 3.000 chữ', can: 'Đọc học thuật, văn viết trang trọng, thành ngữ, biên – phiên dịch.' },
};

export const lessonDone = (p: Progress, id: string) => (p.lessons[id] || 0) >= PASS;
export function levelProgress(p: Progress, lv: CourseLevel) {
  const done = lv.lessons.filter(l => lessonDone(p, l.id)).length;
  return { done, total: lv.lessons.length, pct: Math.round((100 * done) / Math.max(1, lv.lessons.length)) };
}
export function units(lv: CourseLevel) {
  const out: { idx: number; lessons: Lesson[] }[] = [];
  for (let i = 0; i < lv.lessons.length; i += UNIT_SIZE) out.push({ idx: out.length + 1, lessons: lv.lessons.slice(i, i + UNIT_SIZE) });
  return out;
}
/** The lesson the learner should do next: first unfinished lesson of the most relevant level. */
export function nextLesson(p: Progress, course: CourseLevel[]): { level: CourseLevel; lesson: Lesson } | null {
  const started = course.filter(c => c.lessons.some(l => p.lessons[l.id] !== undefined)).map(c => c.level);
  const startLv = started.length ? Math.max(...started) : 1;
  for (const c of course.filter(c => c.level >= startLv)) {
    const l = c.lessons.find(x => !lessonDone(p, x.id));
    if (l) return { level: c, lesson: l };
  }
  return null;
}
