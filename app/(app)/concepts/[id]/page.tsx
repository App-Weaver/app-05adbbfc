import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfidenceBadge, ConfidenceForm } from "@/components/Confidence";
import Markdown from "@/components/Markdown";
import {
  addReflection,
  addTestScript,
  deleteConcept,
  deleteReflection,
  deleteTestScript,
  rateConcept,
} from "@/lib/actions";
import { isUuid, query } from "@/lib/db";
import { getConcept } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { REFLECTION_CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

const PLAYWRIGHT_TEMPLATE = `import { test, expect } from '@playwright/test';

test('GET /api/posts/1 returns the post', async ({ request }) => {
  const res = await request.get('/api/posts/1');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toMatchObject({ id: 1 });
});`;

const CATEGORY_STYLE: Record<string, string> = {
  bug: "bg-red-50 text-red-700",
  config: "bg-amber-50 text-amber-700",
  gotcha: "bg-orange-50 text-orange-700",
  insight: "bg-emerald-50 text-emerald-700",
};

export default async function ConceptPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const concept = await getConcept(user.id, id);
  if (!concept) notFound();

  const [ratings, reflections, tests] = await Promise.all([
    query<{ score: number; created_at: string }>(
      `SELECT score, created_at FROM confidence_ratings WHERE concept_id=$1 AND user_id=$2 ORDER BY created_at DESC LIMIT 20`,
      [id, user.id],
    ),
    query<{ id: string; category: string; body: string; created_at: string }>(
      `SELECT id, category, body, created_at FROM reflections WHERE concept_id=$1 AND user_id=$2 ORDER BY created_at DESC`,
      [id, user.id],
    ),
    query<{ id: string; title: string; description: string; code: string; created_at: string }>(
      `SELECT id, title, description, code, created_at FROM test_scripts WHERE concept_id=$1 AND user_id=$2 ORDER BY created_at DESC`,
      [id, user.id],
    ),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/concepts" className="muted hover:underline">← All mappings</Link>
          <h1 className="h1 mt-1">
            <span className="text-rose-600">{concept.source_term}</span> <span className="text-slate-400">→</span>{" "}
            <span className="text-indigo-700">{concept.target_term}</span>
          </h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="badge">{concept.source_ecosystem} → {concept.target_ecosystem}</span>
            {concept.service_category && <span className="badge bg-sky-50 text-sky-700">{concept.service_category}</span>}
            {concept.context_name ? (
              <Link href={`/contexts/${concept.bounded_context_id}`} className="badge bg-violet-50 text-violet-700">{concept.context_name}</Link>
            ) : (
              <span className="badge text-slate-500">No bounded context</span>
            )}
            <ConfidenceBadge value={concept.confidence} />
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/concepts/${id}/edit`} className="btn">Edit</Link>
          <form action={deleteConcept}>
            <input type="hidden" name="id" value={id} />
            <button className="btn-danger">Delete</button>
          </form>
        </div>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-semibold">Confidence self-assessment</div>
          <p className="muted">
            1 = lost · 5 = mastered.{" "}
            {concept.last_reviewed_at ? `Last reviewed ${new Date(concept.last_reviewed_at).toLocaleDateString()}.` : "Not reviewed yet."}
          </p>
        </div>
        <ConfidenceForm action={rateConcept} conceptId={id} current={concept.confidence} />
        {ratings.length > 0 && (
          <div className="w-full text-xs text-slate-500">
            History: {ratings.map((r) => r.score).reverse().join(" → ")}
          </div>
        )}
      </div>

      {concept.summary && (
        <div className="card">
          <h2 className="h2 mb-2">Translation notes</h2>
          <Markdown>{concept.summary}</Markdown>
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card border-t-4 border-t-rose-400">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-rose-700">{concept.source_ecosystem}</h2>
          <Markdown empty="No source snippet.">{concept.source_code}</Markdown>
        </div>
        <div className="card border-t-4 border-t-indigo-500">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-indigo-700">{concept.target_ecosystem}</h2>
          <Markdown empty="No target snippet.">{concept.target_code}</Markdown>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="h2">Implementation roadblocks</h2>
          <form action={addReflection} className="card space-y-2">
            <input type="hidden" name="concept_id" value={id} />
            <div className="flex gap-2">
              <select name="category" className="input w-40" defaultValue="bug" aria-label="Category">
                {REFLECTION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <textarea name="body" required rows={3} className="input" placeholder="What went wrong? What config did you miss? (markdown)" />
            <div className="flex justify-end"><button className="btn-primary">Add note</button></div>
          </form>
          {reflections.length === 0 && <p className="muted">No reflection notes yet.</p>}
          {reflections.map((r) => (
            <div key={r.id} className="card">
              <div className="mb-1 flex items-center justify-between">
                <span className={`badge ${CATEGORY_STYLE[r.category] ?? ""}`}>{r.category}</span>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  {new Date(r.created_at).toLocaleString()}
                  <form action={deleteReflection}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="text-red-500 hover:underline">Delete</button>
                  </form>
                </div>
              </div>
              <Markdown>{r.body}</Markdown>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <h2 className="h2">Playwright test scenarios</h2>
          <form action={addTestScript} className="card space-y-2">
            <input type="hidden" name="concept_id" value={id} />
            <input name="title" required className="input" placeholder="Scenario title, e.g. Returns 401 without bearer token" />
            <input name="description" className="input" placeholder="What does this verify about the .NET API response?" />
            <textarea name="code" rows={8} className="input font-mono text-xs" defaultValue={PLAYWRIGHT_TEMPLATE} />
            <div className="flex justify-end"><button className="btn-primary">Attach script</button></div>
          </form>
          {tests.length === 0 && <p className="muted">No test scripts attached yet.</p>}
          {tests.map((t) => (
            <div key={t.id} className="card">
              <div className="mb-1 flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{t.title}</div>
                  {t.description && <p className="muted">{t.description}</p>}
                </div>
                <form action={deleteTestScript}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="text-xs text-red-500 hover:underline">Delete</button>
                </form>
              </div>
              <Markdown>{"```typescript\n" + t.code + "\n```"}</Markdown>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
