import Link from "next/link";
import { createContext } from "@/lib/actions";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ContextsPage() {
  const user = await requireUser();
  const contexts = await query<{ id: string; name: string; description: string; concepts: number; terms: number; avg: number | null }>(
    `SELECT bc.id, bc.name, bc.description,
       (SELECT count(*)::int FROM concepts c WHERE c.bounded_context_id = bc.id) AS concepts,
       (SELECT count(*)::int FROM glossary_terms t WHERE t.bounded_context_id = bc.id) AS terms,
       (SELECT round(avg(confidence)::numeric, 1)::float FROM concepts c WHERE c.bounded_context_id = bc.id) AS avg
     FROM bounded_contexts bc WHERE bc.user_id=$1 ORDER BY bc.name`,
    [user.id],
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Bounded contexts</h1>
        <p className="muted">Organize concepts, snippets and vocabulary inside explicit DDD boundaries.</p>
      </div>
      <form action={createContext} className="card grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" required className="input" placeholder="e.g. Ordering, Identity & Access" />
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <input id="description" name="description" className="input" placeholder="What belongs inside this boundary?" />
        </div>
        <button className="btn-primary">Add context</button>
      </form>
      {contexts.length === 0 && <div className="card text-center text-slate-500">No bounded contexts yet.</div>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {contexts.map((c) => (
          <Link key={c.id} href={`/contexts/${c.id}`} className="card hover:border-indigo-300">
            <h3 className="font-semibold text-slate-900">{c.name}</h3>
            <p className="muted mt-1 line-clamp-2">{c.description || "No description"}</p>
            <div className="mt-3 flex gap-2 text-xs">
              <span className="badge">{c.concepts} concepts</span>
              <span className="badge">{c.terms} terms</span>
              <span className="badge">avg {c.avg ?? "—"}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
