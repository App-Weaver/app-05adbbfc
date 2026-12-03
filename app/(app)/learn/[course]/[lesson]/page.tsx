import Link from "next/link";
import { notFound } from "next/navigation";
import CodeExercise from "@/components/CodeExercise";
import Markdown from "@/components/Markdown";
import QuizForm from "@/components/QuizForm";
import { queryOne } from "@/lib/db";
import { PATH, SOLUTION_AFTER_ATTEMPTS, findLesson, quizPassMark } from "@/lib/learning/curriculum";
import { getProgressMap, isUnlocked } from "@/lib/learning/progress";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: Promise<{ course: string; lesson: string }> }) {
  const { course, lesson: lessonSlug } = await params;
  const lesson = findLesson(course, lessonSlug);
  if (!lesson) notFound();

  const user = await requireUser();
  const progress = await getProgressMap(user.id);
  const prev = lesson.index > 0 ? PATH[lesson.index - 1] : null;
  const next = PATH[lesson.index + 1] ?? null;

  if (!isUnlocked(lesson, progress)) {
    return (
      <div className="card mx-auto max-w-xl text-center">
        <h1 className="h2 mb-2">{lesson.title} is locked</h1>
        <p className="mb-4 text-slate-600">Finish the quiz and coding challenge in <strong>{prev?.title}</strong> to unlock this lesson.</p>
        <div className="flex justify-center gap-2">
          <Link href="/learn" className="btn">Back to path</Link>
          {prev && <Link href={prev.href} className="btn-primary">Go to {prev.title}</Link>}
        </div>
      </div>
    );
  }

  const p = progress.get(lesson.id);
  const last = await queryOne<{ code: string; attempts: number; ever_passed: boolean }>(
    `SELECT (SELECT code FROM exercise_submissions WHERE user_id=$1 AND lesson_id=$2 ORDER BY created_at DESC LIMIT 1) AS code,
            count(*)::int AS attempts,
            COALESCE(bool_or(passed), false) AS ever_passed
       FROM exercise_submissions WHERE user_id=$1 AND lesson_id=$2`,
    [user.id, lesson.id],
  );
  const attempts = last?.attempts ?? 0;
  const revealSolution = Boolean(last?.ever_passed) || attempts >= SOLUTION_AFTER_ATTEMPTS;

  return (
    <div className="space-y-8">
      <div>
        <nav className="mb-2 text-sm text-slate-500">
          <Link href="/learn" className="hover:text-indigo-600">Learning path</Link> / {lesson.courseTitle}
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="h1">{lesson.title}</h1>
            <p className="muted">{lesson.summary} · {lesson.minutes} min · Lesson {lesson.index + 1} of {PATH.length}</p>
          </div>
          <div className="flex gap-1.5">
            <span className={`badge ${p?.quiz_passed ? "bg-emerald-100 text-emerald-800" : ""}`}>Quiz {p?.quiz_passed ? "passed" : "pending"}</span>
            <span className={`badge ${p?.exercise_passed ? "bg-emerald-100 text-emerald-800" : ""}`}>Code {p?.exercise_passed ? "passed" : "pending"}</span>
          </div>
        </div>
      </div>

      {p?.completed_at && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <p className="text-sm text-emerald-900"><strong>Lesson complete.</strong> You can revisit the quiz and challenge any time.</p>
          {next ? <Link href={next.href} className="btn-primary">Next: {next.title} →</Link> : <Link href="/learn" className="btn">Back to path</Link>}
        </div>
      )}

      <section className="card">
        <h2 className="h2 mb-2">Lesson</h2>
        <Markdown>{lesson.body}</Markdown>
      </section>

      <section className="card">
        <h2 className="h2">Quiz</h2>
        <p className="muted mb-4">Check your understanding before the coding challenge.</p>
        <QuizForm
          lessonId={lesson.id}
          questions={lesson.quiz.map(({ id, prompt, options }) => ({ id, prompt, options }))}
          passMark={quizPassMark(lesson.quiz.length)}
          alreadyPassed={Boolean(p?.quiz_passed)}
        />
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="h2">Coding challenge: Rails → C#</h2>
          <Markdown>{lesson.exercise.prompt}</Markdown>
        </div>
        <div>
          <div className="label">Rails / Ruby</div>
          <Markdown>{"```ruby\n" + lesson.exercise.rails + "\n```"}</Markdown>
        </div>
        <CodeExercise
          lessonId={lesson.id}
          starter={lesson.exercise.starter}
          initialCode={last?.code ?? ""}
          checkLabels={["Code is non-empty and brackets are balanced", ...lesson.exercise.checks.map((c) => c.label)]}
          initialSolution={revealSolution ? lesson.exercise.solution : null}
          attempts={attempts}
          revealAfter={SOLUTION_AFTER_ATTEMPTS}
        />
        <p className="text-xs text-slate-400">
          The checker looks for the C# constructs that reproduce the Rails behaviour (types, signatures, LINQ calls, attributes…); it
          doesn&apos;t compile or run your code.
        </p>
      </section>

      <div className="flex justify-between">
        {prev ? <Link href={prev.href} className="btn">← {prev.title}</Link> : <span />}
        {next && p?.completed_at ? <Link href={next.href} className="btn">{next.title} →</Link> : <span />}
      </div>
    </div>
  );
}
