import Link from "next/link";
import ConceptCard from "@/components/ConceptCard";
import { ConfidenceForm } from "@/components/Confidence";
import { loadStarterPack, rateConcept } from "@/lib/actions";
import { queryOne } from "@/lib/db";
import { PATH } from "@/lib/learning/curriculum";
import { completedCount, getProgressMap, nextLesson } from "@/lib/learning/progress";
import { dailyReview } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = await requireUser();
  const [stats, review, learning] = await Promise.all([
    queryOne<{ total: number; rated: number; avg: number | null; gaps: number; terms: number; checklists: number }>(
      `SELECT
         (SELECT count(*)::int FROM concepts WHERE user_id=$1) AS total,
         (SELECT count(*)::int FROM concepts WHERE user_id=$1 AND confidence IS NOT NULL) AS rated,
         (SELECT round(avg(confidence)::numeric, 2)::float FROM concepts WHERE user_id=$1) AS avg,
         (SELECT count(*)::int FROM concepts WHERE user_id=$1 AND confidence <= 2) AS gaps,
         (SELECT count(*)::int FROM glossary_terms WHERE user_id=$1) AS terms,
         (SELECT count(*)::int FROM checklists WHERE user_id=$1) AS checklists`,
      [user.id],
    ),
    dailyReview(user.id),
    getProgressMap(user.id),
  ]);
  const lessonsDone = completedCount(learning);
  const upNext = nextLesson(learning);
  const s = stats ?? { total: 0, rated: 0, avg: null, gaps: 0, terms: 0, checklists: 0 };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1">Daily review</h1>
        <p className="muted">Spaced-repetition practice to reinforce your learning path{user.name ? `, ${user.name.split(" ")[0]}` : ""}.</p>
      </div>

      <section className="card flex flex-wrap items-center justify-between gap-4 border-indigo-200 bg-indigo-50/60">
        <div>
          <div className="label">Learning path</div>
          <div className="font-semibold">
            {upNext ? `Up next: ${upNext.title}` : "All lessons complete"}
          </div>
          <p className="muted">
            {lessonsDone}/{PATH.length} lessons complete{upNext ? ` · ${upNext.courseTitle}` : ""}
          </p>
        </div>
        <Link href={upNext?.href ?? "/learn"} className="btn-primary">
          {upNext ? (lessonsDone === 0 ? "Start learning" : "Continue lesson") : "Review path"} →
        </Link>
      </section>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {[
          { label: "Concepts", value: s.total },
          { label: "Rated", value: `${s.rated}/${s.total}` },
          { label: "Avg confidence", value: s.avg ? `${s.avg}/5` : "—" },
          { label: "Knowledge gaps", value: s.gaps },
          { label: "Glossary terms", value: s.terms },
        ].map((x) => (
          <div key={x.label} className="card">
            <div className="label">{x.label}</div>
            <div className="text-2xl font-bold">{x.value}</div>
          </div>
        ))}
      </div>

      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="h2">Concepts to review</h2>
            <p className="muted">
              {review.dueCount > 0
                ? `${review.dueCount} concept${review.dueCount === 1 ? "" : "s"} due. Rate each one 1 (lost) to 5 (mastered) after reviewing it.`
                : "Nothing is due — here are your lowest-confidence concepts for extra practice."}
            </p>
          </div>
          <Link href="/concepts/new" className="btn-primary">+ New mapping</Link>
        </div>

        {s.total === 0 ? (
          <div className="card text-center">
            <p className="mb-4 text-slate-600">You have no concept mappings yet. Create your first one or load a starter pack of common Rails/AWS → .NET/Azure mappings.</p>
            <div className="flex justify-center gap-2">
              <Link href="/concepts/new" className="btn">Create a mapping</Link>
              <form action={loadStarterPack}>
                <button className="btn-primary">Load starter pack</button>
              </form>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {review.items.map((c) => (
              <ConceptCard key={c.id} c={c}>
                <div className="mt-auto border-t border-slate-100 pt-3">
                  <div className="label">How confident are you?</div>
                  <ConfidenceForm action={rateConcept} conceptId={c.id} current={c.confidence} />
                </div>
              </ConceptCard>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Link href="/progress" className="card hover:border-indigo-300">
          <h3 className="font-semibold">Progress chart →</h3>
          <p className="muted">See how your confidence has evolved.</p>
        </Link>
        <Link href="/contexts" className="card hover:border-indigo-300">
          <h3 className="font-semibold">Bounded contexts →</h3>
          <p className="muted">Organize knowledge using DDD boundaries.</p>
        </Link>
        <Link href="/checklists" className="card hover:border-indigo-300">
          <h3 className="font-semibold">Auth checklists ({s.checklists}) →</h3>
          <p className="muted">Repeatable Azure AD B2C setups.</p>
        </Link>
      </section>
    </div>
  );
}
