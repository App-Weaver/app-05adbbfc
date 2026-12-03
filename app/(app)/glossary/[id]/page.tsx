import Link from "next/link";
import { notFound } from "next/navigation";
import { updateTerm } from "@/lib/actions";
import { isUuid, queryOne } from "@/lib/db";
import { listContexts } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import type { GlossaryTerm } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function EditTermPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [term, contexts] = await Promise.all([
    queryOne<GlossaryTerm>(`SELECT * FROM glossary_terms WHERE id=$1 AND user_id=$2`, [id, user.id]),
    listContexts(user.id),
  ]);
  if (!term) notFound();
  return (
    <div className="max-w-2xl space-y-4">
      <Link href="/glossary" className="muted hover:underline">← Glossary</Link>
      <h1 className="h1">Edit term</h1>
      <form action={updateTerm} className="card space-y-3">
        <input type="hidden" name="id" value={id} />
        <div>
          <label className="label" htmlFor="term">Term</label>
          <input id="term" name="term" required className="input" defaultValue={term.term} />
        </div>
        <div>
          <label className="label" htmlFor="definition">Standard definition</label>
          <textarea id="definition" name="definition" rows={4} className="input" defaultValue={term.definition} />
        </div>
        <div>
          <label className="label" htmlFor="notes">My notes</label>
          <textarea id="notes" name="notes" rows={4} className="input" defaultValue={term.notes} />
        </div>
        <div>
          <label className="label" htmlFor="bounded_context_id">Bounded context</label>
          <select id="bounded_context_id" name="bounded_context_id" className="input" defaultValue={term.bounded_context_id ?? ""}>
            <option value="">— None —</option>
            {contexts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex justify-end"><button className="btn-primary">Save</button></div>
      </form>
    </div>
  );
}
