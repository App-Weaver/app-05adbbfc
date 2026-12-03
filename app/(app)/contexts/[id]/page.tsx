import Link from "next/link";
import { notFound } from "next/navigation";
import ConceptCard from "@/components/ConceptCard";
import RelationForm from "@/components/RelationForm";
import RelationGraph from "@/components/RelationGraph";
import RelationList from "@/components/RelationList";
import { createTerm, deleteContext, updateContext } from "@/lib/actions";
import { isUuid, queryOne } from "@/lib/db";
import { listRelations, listTerms, searchConcepts } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import type { BoundedContext } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ContextPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const ctx = await queryOne<BoundedContext>(`SELECT * FROM bounded_contexts WHERE id=$1 AND user_id=$2`, [id, user.id]);
  if (!ctx) notFound();
  const [concepts, terms, relations] = await Promise.all([
    searchConcepts(user.id, { context: id }),
    listTerms(user.id, id),
    listRelations(user.id, id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/contexts" className="muted hover:underline">← All contexts</Link>
        <h1 className="h1 mt-1">{ctx.name}</h1>
        {ctx.description && <p className="muted">{ctx.description}</p>}
      </div>

      <details className="card">
        <summary className="cursor-pointer font-semibold">Edit context</summary>
        <form action={updateContext} className="mt-3 grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
          <input type="hidden" name="id" value={id} />
          <input name="name" required className="input" defaultValue={ctx.name} aria-label="Name" />
          <input name="description" className="input" defaultValue={ctx.description} aria-label="Description" />
          <button className="btn-primary">Save</button>
        </form>
        <form action={deleteContext} className="mt-3">
          <input type="hidden" name="id" value={id} />
          <button className="btn-danger">Delete context (items become unassigned)</button>
        </form>
      </details>

      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="h2">Concepts &amp; snippets ({concepts.length})</h2>
          <Link href="/concepts/new" className="btn">+ New mapping</Link>
        </div>
        {concepts.length === 0 ? (
          <p className="muted">Assign concepts to this context from the mapping editor.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {concepts.map((c) => <ConceptCard key={c.id} c={c} />)}
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="h2">Ubiquitous language ({terms.length})</h2>
          <form action={createTerm} className="card space-y-2">
            <input type="hidden" name="bounded_context_id" value={id} />
            <input name="term" required className="input" placeholder="Term, e.g. IHostedService" />
            <textarea name="definition" rows={2} className="input" placeholder="Standard definition" />
            <textarea name="notes" rows={2} className="input" placeholder="My notes" />
            <div className="flex justify-end"><button className="btn-primary">Add term</button></div>
          </form>
          <ul className="card divide-y divide-slate-100">
            {terms.length === 0 && <li className="muted">No terms yet.</li>}
            {terms.map((t) => (
              <li key={t.id} className="py-2">
                <Link href={`/glossary/${t.id}`} className="font-semibold text-indigo-700 hover:underline">{t.term}</Link>
                <p className="text-sm text-slate-700">{t.definition}</p>
                {t.notes && <p className="text-xs italic text-slate-500">Note: {t.notes}</p>}
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3">
          <h2 className="h2">Domain relationship map</h2>
          <div className="card space-y-4">
            <RelationGraph terms={terms} relations={relations} />
            <RelationForm terms={terms} />
            <RelationList relations={relations} />
          </div>
        </div>
      </section>
    </div>
  );
}
