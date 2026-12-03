import Link from "next/link";
import { COURSES, PATH, findLesson } from "@/lib/learning/curriculum";
import { completedCount, getProgressMap, isUnlocked, nextLesson } from "@/lib/learning/progress";
import { dailyReview } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LearnPage() {
  const user = await requireUser();
  const [progress, review] = await Promise.all([getProgressMap(user.id), dailyReview(user.id)]);
  const quizzesPassed = PATH.filter((l) => progress.get(l.id)?.quiz_passed).length;
  const challengesPassed = PATH.filter((l) => progress.get(l.id)?.exercise_passed).length;

  const done = completedCount(progress);
  const next = nextLesson(progress);
  const pct = Math.round((done / PATH.length) * 100);
  const nextProgress = next ? progress.get(next.id) : undefined;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-600 p-6 text-white shadow-sm sm:p-8">
        <div className="text-sm font-semibold uppercase tracking-wide text-indigo-100">
          {user.name ? `${user.name.split(" ")[0]}'s learning path` : "Your learning path"}
        </div>
        {next ? (
          <>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">{done === 0 ? "Start here: " : "Up next: "}{next.title}</h1>
            <p className="mt-1 text-indigo-100">
              {next.courseTitle} · Lesson {next.index + 1} of {PATH.length} · {next.minutes} min
            </p>
            <p className="mt-3 max-w-2xl text-indigo-50">{next.summary}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href={next.href} className="inline-flex items-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow hover:bg-indigo-50">
                {nextProgress ? "Resume lesson" : done === 0 ? "Start lesson 1" : "Start lesson"} →
              </Link>
              {nextProgress && (
                <span className="text-sm text-indigo-100">
                  Quiz {nextProgress.quiz_passed ? "passed" : "to do"} · Code challenge {nextProgress.exercise_passed ? "passed" : "to do"}
                </span>
              )}
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">You finished the whole path!</h1>
            <p className="mt-2 text-indigo-50">Revisit any lesson below, or keep your skills fresh with the daily review.</p>
            <Link href="/dashboard" className="mt-5 inline-flex items-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow hover:bg-indigo-50">
              Open daily review →
            </Link>
          </>
        )}
        <div className="mt-6">
          <div className="mb-1 flex justify-between text-sm text-indigo-100">
            <span>Overall progress</span>
            <span>{done}/{PATH.length} lessons · {pct}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Lessons complete", value: `${done}/${PATH.length}` },
          { label: "Quizzes passed", value: quizzesPassed },
          { label: "Code challenges passed", value: challengesPassed },
        ].map((x) => (
          <div key={x.label} className="card">
            <div className="label">{x.label}</div>
            <div className="text-2xl font-bold">{x.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
      <div>
        <h2 className="h2">Courses</h2>
        <p className="muted">Each lesson ends with a quiz and a Rails → C# coding challenge. Pass both to unlock the next lesson.</p>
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

      <aside className="space-y-4">
        <div className="card">
          <h2 className="h2">Today&apos;s review</h2>
          <p className="muted mb-3">Short spaced-repetition practice between lessons.</p>
          {review.items.length === 0 ? (
            <p className="text-sm text-slate-600">
              No concept cards yet. <Link href="/dashboard" className="text-indigo-600 underline">Load the starter pack</Link> to get daily practice.
            </p>
          ) : (
            <ul className="space-y-2">
              {review.items.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <Link href={`/concepts/${c.id}`} className="block rounded-lg border border-slate-200 px-3 py-2 text-sm hover:border-indigo-300">
                    <span className="font-medium">{c.source_term}</span> <span className="text-slate-400">→</span> {c.target_term}
                    <span className="block text-xs text-slate-500">{c.confidence ? `Confidence ${c.confidence}/5` : "Not reviewed yet"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/dashboard" className="btn mt-3 w-full">Open daily review</Link>
        </div>
        <div className="card">
          <h2 className="h2 mb-2">Toolkit</h2>
          <ul className="space-y-1 text-sm">
            {[
              { href: "/concepts", label: "Rosetta mappings", body: "Your own concept cards" },
              { href: "/cloud", label: "Cloud dictionary", body: "AWS → Azure services" },
              { href: "/glossary", label: "Glossary", body: "Ubiquitous language" },
              { href: "/checklists", label: "Auth checklists", body: "Azure AD B2C flows" },
              { href: "/progress", label: "Progress chart", body: "Confidence over time" },
            ].map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="flex justify-between rounded-md px-2 py-1.5 hover:bg-slate-50">
                  <span className="font-medium text-slate-800">{t.label}</span>
                  <span className="text-slate-400">{t.body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      </div>
    </div>
  );
}
