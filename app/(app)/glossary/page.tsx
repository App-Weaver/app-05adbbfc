import Link from "next/link";
import RelationForm from "@/components/RelationForm";
import RelationGraph from "@/components/RelationGraph";
import RelationList from "@/components/RelationList";
import { createTerm, deleteTerm } from "@/lib/actions";
import { listContexts, listRelations, listTerms } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function GlossaryPage({ searchParams }: { searchParams: Promise<{ q?: string; context?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [allTerms, contexts, relations] = await Promise.all([listTerms(user.id), listContexts(user.id), listRelations(user.id)]);
  const q = sp.q?.trim().toLowerCase();
  const terms = allTerms.filter(
    (t) =>
      (!q || t.term.toLowerCase().includes(q) || t.definition.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q)) &&
      (!sp.context || (sp.context === "none" ? !t.bounded_context_id : t.bounded_context_id === sp.context)),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Ubiquitous language glossary</h1>
        <p className="muted">C#/.NET terminology with standard definitions and your own notes.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
        <form action={createTerm} className="card h-fit space-y-2">
          <h2 className="h2">Add term</h2>
          <input name="term" required className="input" placeholder="Term, e.g. Scoped lifetime" />
          <textarea name="definition" rows={3} className="input" placeholder="Standard definition" />
          <textarea name="notes" rows={3} className="input" placeholder="My notes (Rails analogy, gotchas…)" />
          <select name="bounded_context_id" className="input" defaultValue="" aria-label="Bounded context">
            <option value="">— No bounded context —</option>
            {contexts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="flex justify-end"><button className="btn-primary">Add term</button></div>
        </form>

        <div className="space-y-3">
          <form className="flex flex-wrap gap-2">
            <input name="q" className="input flex-1" placeholder="Search terms…" defaultValue={sp.q ?? ""} />
            <select name="context" className="input w-auto" defaultValue={sp.context ?? ""} aria-label="Filter by context">
              <option value="">All contexts</option>
              <option value="none">Unassigned</option>
              {contexts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button className="btn">Filter</button>
          </form>
          <div className="card divide-y divide-slate-100">
            {terms.length === 0 && <p className="muted">No terms found.</p>}
            {terms.map((t) => (
              <div key={t.id} className="flex items-start justify-between gap-3 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{t.term}</span>
                    {t.context_name && <span className="badge bg-violet-50 text-violet-700">{t.context_name}</span>}
                  </div>
                  <p className="text-sm text-slate-700">{t.definition || <em className="text-slate-400">No definition</em>}</p>
                  {t.notes && <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">{t.notes}</p>}
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  <Link href={`/glossary/${t.id}`} className="text-indigo-600 hover:underline">Edit</Link>
                  <form action={deleteTerm}>
                    <input type="hidden" name="id" value={t.id} />
                    <button className="text-red-500 hover:underline">Delete</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="card space-y-4">
        <h2 className="h2">Term relationships</h2>
        <RelationGraph terms={allTerms} relations={relations} />
        <RelationForm terms={allTerms} />
        <RelationList relations={relations} />
      </section>
    </div>
  );
}
