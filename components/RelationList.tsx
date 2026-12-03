import { deleteRelation } from "@/lib/actions";
import type { TermRelation } from "@/lib/types";

export default function RelationList({ relations }: { relations: TermRelation[] }) {
  if (relations.length === 0) return <p className="muted">No relationships yet.</p>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {relations.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-2 py-2">
          <span>
            <strong>{r.from_term}</strong> <span className="text-indigo-600">— {r.relation} →</span> <strong>{r.to_term}</strong>
          </span>
          <form action={deleteRelation}>
            <input type="hidden" name="id" value={r.id} />
            <button className="text-xs text-red-500 hover:underline">Remove</button>
          </form>
        </li>
      ))}
    </ul>
  );
}
