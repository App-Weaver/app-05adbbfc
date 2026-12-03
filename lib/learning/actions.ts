"use server";

import { revalidatePath } from "next/cache";
import { query, queryOne } from "../db";
import { requireUser } from "../session";
import { checkExercise } from "./checker";
import { SOLUTION_AFTER_ATTEMPTS, lessonById, quizPassMark } from "./curriculum";
import { getProgressMap, isUnlocked } from "./progress";
import type { CheckResult } from "./types";

export type QuizResult = {
  id: string;
  chosen: number;
  answer: number;
  correct: boolean;
  explanation: string;
};

export type QuizState =
  | { ok: true; score: number; total: number; passed: boolean; lessonComplete: boolean; results: QuizResult[] }
  | { ok: false; error: string }
  | null;

export type ExerciseState =
  | { ok: true; passed: boolean; results: CheckResult[]; attempts: number; solution: string | null; lessonComplete: boolean }
  | { ok: false; error: string }
  | null;

async function unlockedLesson(userId: string, fd: FormData) {
  const id = fd.get("lesson_id");
  const lesson = typeof id === "string" ? lessonById(id) : null;
  if (!lesson) return null;
  const progress = await getProgressMap(userId);
  return isUnlocked(lesson, progress) ? lesson : null;
}

export async function submitQuiz(_prev: QuizState, fd: FormData): Promise<QuizState> {
  const user = await requireUser();
  const lesson = await unlockedLesson(user.id, fd);
  if (!lesson) return { ok: false, error: "This lesson is not available yet." };

  const results: QuizResult[] = lesson.quiz.map((q) => {
    const raw = fd.get(q.id);
    const chosen = typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : -1;
    return { id: q.id, chosen, answer: q.answer, correct: chosen === q.answer, explanation: q.explanation };
  });
  if (results.some((r) => r.chosen < 0)) return { ok: false, error: "Answer every question before submitting." };

  const total = results.length;
  const score = results.filter((r) => r.correct).length;
  const passed = score >= quizPassMark(total);

  await query(
    `INSERT INTO quiz_attempts (user_id, lesson_id, score, total, answers) VALUES ($1,$2,$3,$4,$5)`,
    [user.id, lesson.id, score, total, JSON.stringify(results.map((r) => r.chosen))],
  );
  const row = await queryOne<{ completed_at: string | null }>(
    `INSERT INTO lesson_progress (user_id, lesson_id, quiz_score, quiz_total, quiz_passed)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (user_id, lesson_id) DO UPDATE SET
       quiz_score = GREATEST(COALESCE(lesson_progress.quiz_score, 0), EXCLUDED.quiz_score),
       quiz_total = EXCLUDED.quiz_total,
       quiz_passed = lesson_progress.quiz_passed OR EXCLUDED.quiz_passed,
       completed_at = COALESCE(lesson_progress.completed_at,
         CASE WHEN (lesson_progress.quiz_passed OR EXCLUDED.quiz_passed) AND lesson_progress.exercise_passed THEN now() END),
       updated_at = now()
     RETURNING completed_at`,
    [user.id, lesson.id, score, total, passed],
  );
  revalidatePath("/", "layout");
  return { ok: true, score, total, passed, lessonComplete: Boolean(row?.completed_at), results };
}

export async function submitExercise(_prev: ExerciseState, fd: FormData): Promise<ExerciseState> {
  const user = await requireUser();
  const lesson = await unlockedLesson(user.id, fd);
  if (!lesson) return { ok: false, error: "This lesson is not available yet." };
  const raw = fd.get("code");
  const code = typeof raw === "string" ? raw.slice(0, 20000) : "";
  if (!code.trim()) return { ok: false, error: "Write some C# before checking." };

  const { passed, results } = checkExercise(code, lesson.exercise.checks);
  await query(
    `INSERT INTO exercise_submissions (user_id, lesson_id, code, passed, results) VALUES ($1,$2,$3,$4,$5)`,
    [user.id, lesson.id, code, passed, JSON.stringify(results)],
  );
  const row = await queryOne<{ completed_at: string | null }>(
    `INSERT INTO lesson_progress (user_id, lesson_id, exercise_passed)
     VALUES ($1,$2,$3)
     ON CONFLICT (user_id, lesson_id) DO UPDATE SET
       exercise_passed = lesson_progress.exercise_passed OR EXCLUDED.exercise_passed,
       completed_at = COALESCE(lesson_progress.completed_at,
         CASE WHEN (lesson_progress.exercise_passed OR EXCLUDED.exercise_passed) AND lesson_progress.quiz_passed THEN now() END),
       updated_at = now()
     RETURNING completed_at`,
    [user.id, lesson.id, passed],
  );
  const stats = await queryOne<{ attempts: number; ever_passed: boolean }>(
    `SELECT count(*)::int AS attempts, bool_or(passed) AS ever_passed
       FROM exercise_submissions WHERE user_id = $1 AND lesson_id = $2`,
    [user.id, lesson.id],
  );
  const attempts = stats?.attempts ?? 1;
  const reveal = passed || Boolean(stats?.ever_passed) || attempts >= SOLUTION_AFTER_ATTEMPTS;
  revalidatePath("/", "layout");
  return {
    ok: true,
    passed,
    results,
    attempts,
    solution: reveal ? lesson.exercise.solution : null,
    lessonComplete: Boolean(row?.completed_at),
  };
}
