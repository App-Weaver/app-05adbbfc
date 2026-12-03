import Link from "next/link";
import { COURSES, PATH, findLesson } from "@/lib/learning/curriculum";
import { completedCount, getProgressMap, isUnlocked, nextLesson } from "@/lib/learning/progress";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LearnPage() {
  const user = await requireUser();
  const progress = await getProgressMap(user.id);
  const done = completedCount(progress);
  const next = nextLesson(progress);
  const pct = Math.round((done / PATH.length) * 100);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1">Learning path</h1>
        <p className="muted">
          A guided route from Rails &amp; AWS to C#, ASP.NET Core, EF Core and Azure. Each lesson ends with a quiz and a coding
          challenge: rewrite a Rails snippet in C# and the checker tells you what&apos;s missing. Finish both to unlock the next lesson.
        </p>
      </div>

      <div className="card flex flex-wrap items-center gap-6">
        <div className="min-w-56 flex-1">
          <div className="mb-1 flex justify-between text-sm">
            <span className="font-medium">Overall progress</span>
            <span className="text-slate-500">{done}/{PATH.length} lessons · {pct}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
          </div>
        </div>
        {next ? (
          <Link href={next.href} className="btn-primary">
            {done === 0 ? "Start" : "Continue"}: {next.title} →
          </Link>
        ) : (
          <span className="badge bg-emerald-100 text-emerald-800">Path complete — nice work!</span>
        )}
      </div>

      <ol className="space-y-6">
        {COURSES.map((course, ci) => {
          const lessons = course.lessons.map((l) => findLesson(course.slug, l.slug)!);
          const courseDone = lessons.filter((l) => progress.get(l.id)?.completed_at).length;
          return (
            <li key={course.slug} className="card">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="label">Course {ci + 1}</div>
                  <h2 className="h2">{course.title}</h2>
                  <p className="muted">{course.description}</p>
                </div>
                <span className={`badge ${courseDone === lessons.length ? "bg-emerald-100 text-emerald-800" : ""}`}>
                  {courseDone}/{lessons.length} complete
                </span>
              </div>
              <ol className="divide-y divide-slate-100">
                {lessons.map((l, li) => {
                  const p = progress.get(l.id);
                  const unlocked = isUnlocked(l, progress);
                  const status = p?.completed_at ? "Complete" : unlocked ? (p ? "In progress" : "Ready") : "Locked";
                  const statusClass = p?.completed_at
                    ? "bg-emerald-100 text-emerald-800"
                    : unlocked
                      ? "bg-indigo-50 text-indigo-700"
                      : "bg-slate-100 text-slate-500";
                  const inner = (
                    <div className="flex flex-wrap items-center gap-3 py-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                        {li + 1}
                      </span>
                      <div className="min-w-48 flex-1">
                        <div className={`font-medium ${unlocked ? "text-slate-900" : "text-slate-400"}`}>{l.title}</div>
                        <div className="text-xs text-slate-500">{l.summary} · {l.minutes} min</div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <span className={`badge ${p?.quiz_passed ? "bg-emerald-50 text-emerald-700" : ""}`}>
                          Quiz {p?.quiz_passed ? "passed" : p?.quiz_score != null ? `${p.quiz_score}/${p.quiz_total}` : "—"}
                        </span>
                        <span className={`badge ${p?.exercise_passed ? "bg-emerald-50 text-emerald-700" : ""}`}>
                          Code {p?.exercise_passed ? "passed" : "—"}
                        </span>
                        <span className={`badge ${statusClass}`}>{status}</span>
                      </div>
                    </div>
                  );
                  return (
                    <li key={l.id}>
                      {unlocked ? (
                        <Link href={l.href} className="block rounded-md hover:bg-slate-50">{inner}</Link>
                      ) : (
                        <div title="Complete the previous lesson to unlock">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
