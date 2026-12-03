import { addRelation } from "@/lib/actions";
import { RELATION_SUGGESTIONS, type GlossaryTerm } from "@/lib/types";

export default function RelationForm({ terms }: { terms: Pick<GlossaryTerm, "id" | "term">[] }) {
  if (terms.length < 2) return <p className="muted">Add at least two glossary terms to link them.</p>;
  return (
    <form action={addRelation} className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
      <div>
        <label className="label">From term</label>
        <select name="from_term_id" className="input" required>
          {terms.map((t) => <option key={t.id} value={t.id}>{t.term}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Relationship</label>
        <input name="relation" list="relations" className="input" placeholder="depends on" required />
        <datalist id="relations">{RELATION_SUGGESTIONS.map((r) => <option key={r} value={r} />)}</datalist>
      </div>
      <div>
        <label className="label">To term</label>
        <select name="to_term_id" className="input" required defaultValue={terms[1]?.id}>
          {terms.map((t) => <option key={t.id} value={t.id}>{t.term}</option>)}
        </select>
      </div>
      <button className="btn-primary">Link</button>
    </form>
  );
}
