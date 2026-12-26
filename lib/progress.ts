export type Progress = { attempted: number; correct: number; quizzes: number; bestScore: number; lessons: string[] };
export const EMPTY_PROGRESS: Progress = { attempted: 0, correct: 0, quizzes: 0, bestScore: 0, lessons: [] };
export function accuracy(p: Progress) { return p.attempted ? Math.round(p.correct / p.attempted * 100) : 0; }
