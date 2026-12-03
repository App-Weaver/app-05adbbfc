import Link from "next/link";
import { ConfidenceBadge } from "@/components/Confidence";
import LineChart from "@/components/LineChart";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const user = await requireUser();
  const [series, dist, gaps, byContext, events] = await Promise.all([
    query<{ day: string; avg: number; count: number }>(
      `WITH bounds AS (SELECT min(created_at) AS first FROM confidence_ratings WHERE user_id=$1),
       days AS (
         SELECT generate_series(date_trunc('day', GREATEST(first, now() - interval '180 days')), date_trunc('day', now()), interval '1 day') AS d
         FROM bounds WHERE first IS NOT NULL
       )
       SELECT to_char(d, 'YYYY-MM-DD') AS day, avg(x.score)::float AS avg, count(*)::int AS count
       FROM days CROSS JOIN LATERAL (
         SELECT DISTINCT ON (r.concept_id) r.score FROM confidence_ratings r
         JOIN concepts c ON c.id = r.concept_id
         WHERE r.user_id=$1 AND r.created_at < d + interval '1 day'
         ORDER BY r.concept_id, r.created_at DESC
       ) x
       GROUP BY d ORDER BY d`,
      [user.id],
    ),
    query<{ score: number | null; n: number }>(
      `SELECT confidence AS score, count(*)::int AS n FROM concepts WHERE user_id=$1 GROUP BY confidence`,
      [user.id],
    ),
    query<{ id: string; source_term: string; target_term: string; confidence: number | null; last_reviewed_at: string | null }>(
      `SELECT id, source_term, target_term, confidence, last_reviewed_at FROM concepts
       WHERE user_id=$1 AND (confidence IS NULL OR confidence <= 2)
       ORDER BY confidence ASC NULLS FIRST, last_reviewed_at ASC NULLS FIRST LIMIT 15`,
      [user.id],
    ),
    query<{ name: string; avg: number | null; n: number }>(
      `SELECT COALESCE(bc.name, 'Unassigned') AS name, round(avg(c.confidence)::numeric, 2)::float AS avg, count(*)::int AS n
       FROM concepts c LEFT JOIN bounded_contexts bc ON bc.id = c.bounded_context_id
       WHERE c.user_id=$1 GROUP BY bc.name ORDER BY avg ASC NULLS FIRST`,
      [user.id],
    ),
    query<{ n: number }>(`SELECT count(*)::int AS n FROM confidence_ratings WHERE user_id=$1`, [user.id]),
  ]);

  const total = dist.reduce((s, d) => s + d.n, 0);
  const counts = [null, 1, 2, 3, 4, 5].map((s) => ({ score: s, n: dist.find((d) => d.score === s)?.n ?? 0 }));
  const latest = series.at(-1);
  const first = series[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Progress</h1>
        <p className="muted">How your confidence across the .NET/Azure stack is trending.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="card"><div className="label">Readiness now</div><div className="text-2xl font-bold">{latest ? latest.avg.toFixed(2) : "—"}/5</div></div>
        <div className="card">
          <div className="label">Change</div>
          <div className="text-2xl font-bold">{latest && first ? `${latest.avg - first.avg >= 0 ? "+" : ""}${(latest.avg - first.avg).toFixed(2)}` : "—"}</div>
        </div>
        <div className="card"><div className="label">Reviews logged</div><div className="text-2xl font-bold">{events[0]?.n ?? 0}</div></div>
        <div className="card"><div className="label">Concepts</div><div className="text-2xl font-bold">{total}</div></div>
      </div>

      <section className="card">
        <h2 className="h2 mb-1">Average confidence over time</h2>
        <p className="muted mb-3">Each point averages the latest rating of every concept rated so far, as of that day.</p>
        <LineChart points={series.map((s) => ({ label: s.day, value: s.avg, count: s.count }))} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2 mb-3">Confidence distribution</h2>
          <div className="space-y-2">
            {counts.map((c) => (
              <div key={String(c.score)} className="flex items-center gap-3 text-sm">
                <span className="w-20 text-slate-600">{c.score ? `${c.score} / 5` : "Unrated"}</span>
                <div className="h-3 flex-1 rounded-full bg-slate-100">
                  <div className="h-3 rounded-full bg-indigo-500" style={{ width: total ? `${(c.n / total) * 100}%` : 0 }} />
                </div>
                <span className="w-8 text-right tabular-nums">{c.n}</span>
              </div>
            ))}
          </div>
          <h3 className="mb-2 mt-6 font-semibold">By bounded context</h3>
          <ul className="divide-y divide-slate-100 text-sm">
            {byContext.map((b) => (
              <li key={b.name} className="flex justify-between py-1.5">
                <span>{b.name} <span className="text-slate-400">({b.n})</span></span>
                <span className="font-semibold tabular-nums">{b.avg ?? "—"}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2 className="h2 mb-3">Lingering knowledge gaps</h2>
          {gaps.length === 0 ? (
            <p className="muted">No gaps — every concept is rated 3 or higher.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {gaps.map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/concepts/${g.id}`} className="hover:underline">
                    {g.source_term} <span className="text-slate-400">→</span> {g.target_term}
                  </Link>
                  <ConfidenceBadge value={g.confidence} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
