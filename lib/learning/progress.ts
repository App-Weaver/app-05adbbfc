import "server-only";
import { query } from "../db";
import { PATH, type PathLesson } from "./curriculum";

export type LessonProgress = {
  lesson_id: string;
  quiz_score: number | null;
  quiz_total: number | null;
  quiz_passed: boolean;
  exercise_passed: boolean;
  completed_at: string | null;
};

export async function getProgressMap(userId: string): Promise<Map<string, LessonProgress>> {
  const rows = await query<LessonProgress>(
    `SELECT lesson_id, quiz_score, quiz_total, quiz_passed, exercise_passed, completed_at
       FROM lesson_progress WHERE user_id = $1`,
    [userId],
  );
  return new Map(rows.map((r) => [r.lesson_id, r]));
}

export function isUnlocked(lesson: PathLesson, progress: Map<string, LessonProgress>): boolean {
  if (lesson.index === 0) return true;
  return Boolean(progress.get(PATH[lesson.index - 1].id)?.completed_at);
}

export function nextLesson(progress: Map<string, LessonProgress>): PathLesson | null {
  return PATH.find((l) => !progress.get(l.id)?.completed_at) ?? null;
}

export function completedCount(progress: Map<string, LessonProgress>): number {
  return PATH.filter((l) => progress.get(l.id)?.completed_at).length;
}
