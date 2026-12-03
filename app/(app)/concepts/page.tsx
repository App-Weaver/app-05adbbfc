import Link from "next/link";
import ConceptCard from "@/components/ConceptCard";
import { listContexts, searchConcepts } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { SERVICE_CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = { q?: string; side?: string; kind?: string; category?: string; context?: string };

export default async function ConceptsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const side = sp.side === "source" || sp.side === "target" ? sp.side : "both";
  const [concepts, contexts] = await Promise.all([
    searchConcepts(user.id, { q: sp.q, side, kind: sp.kind, category: sp.category, context: sp.context }),
    listContexts(user.id),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">Rosetta Stone</h1>
          <p className="muted">Concept mappings from Ruby/Rails &amp; AWS to C#/.NET &amp; Azure.</p>
        </div>
        <Link href="/concepts/new" className="btn-primary">+ New mapping</Link>
      </div>

      <form className="card grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] md:items-end">
        <div>
          <label className="label" htmlFor="q">Search</label>
          <input id="q" name="q" className="input" placeholder="e.g. ActiveRecord, LINQ, S3…" defaultValue={sp.q ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="side">Search in</label>
          <select id="side" name="side" className="input" defaultValue={side}>
            <option value="both">Both ecosystems</option>
            <option value="source">Source (Ruby/Rails/AWS)</option>
            <option value="target">Target (C#/.NET/Azure)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="kind">Type</label>
          <select id="kind" name="kind" className="input" defaultValue={sp.kind ?? ""}>
            <option value="">All</option>
            <option value="language">Language</option>
            <option value="cloud">Cloud</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" name="category" className="input" defaultValue={sp.category ?? ""}>
            <option value="">All</option>
            {SERVICE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="context">Context</label>
          <select id="context" name="context" className="input" defaultValue={sp.context ?? ""}>
            <option value="">All</option>
            <option value="none">Unassigned</option>
            {contexts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button className="btn-primary">Filter</button>
          <Link href="/concepts" className="btn">Reset</Link>
        </div>
      </form>

      {concepts.length === 0 ? (
        <div className="card text-center text-slate-500">No mappings match. <Link className="text-indigo-600 underline" href="/concepts/new">Create one</Link>.</div>
      ) : (
        <>
          <p className="muted">{concepts.length} mapping{concepts.length === 1 ? "" : "s"}</p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {concepts.map((c) => (
              <ConceptCard key={c.id} c={c} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
