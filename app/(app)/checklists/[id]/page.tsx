import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addChecklistItem,
  deleteChecklist,
  deleteChecklistItem,
  moveChecklistItem,
  toggleChecklistItem,
  updateChecklistItem,
} from "@/lib/actions";
import { isUuid, query, queryOne } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { Checklist, ChecklistItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ChecklistPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const list = await queryOne<Checklist>(`SELECT * FROM checklists WHERE id=$1 AND user_id=$2`, [id, user.id]);
  if (!list) notFound();
  const items = await query<ChecklistItem>(
    `SELECT * FROM checklist_items WHERE checklist_id=$1 AND user_id=$2 ORDER BY position, created_at`,
    [id, user.id],
  );
  const done = items.filter((i) => i.done).length;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link href="/checklists" className="muted hover:underline">← All checklists</Link>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="h1">{list.title}</h1>
            <div className="mt-1 flex items-center gap-2">
              <span className="badge bg-sky-50 text-sky-700">{list.protocol}</span>
              <span className="muted">{done}/{items.length} done</span>
            </div>
          </div>
          <form action={deleteChecklist}>
            <input type="hidden" name="id" value={id} />
            <button className="btn-danger">Delete checklist</button>
          </form>
        </div>
        {list.description && <p className="mt-2 text-slate-600">{list.description}</p>}
      </div>

      <ol className="space-y-2">
        {items.map((item, idx) => (
          <li key={item.id} className={`card flex gap-3 p-3 ${item.done ? "bg-emerald-50/50" : ""}`}>
            <form action={toggleChecklistItem}>
              <input type="hidden" name="id" value={item.id} />
              <button
                aria-label={item.done ? "Mark as not done" : "Mark as done"}
                className={`mt-0.5 flex h-6 w-6 items-center justify-center rounded-md border text-sm ${
                  item.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white"
                }`}
              >
                {item.done ? "✓" : ""}
              </button>
            </form>
            <div className="flex-1">
              <div className={`text-sm ${item.done ? "text-slate-500 line-through" : "text-slate-900"}`}>
                <span className="mr-1 font-semibold text-slate-400">{idx + 1}.</span>
                {item.text}
              </div>
              {item.notes && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">{item.notes}</p>}
              <details className="mt-1">
                <summary className="cursor-pointer text-xs text-indigo-600">Edit</summary>
                <form action={updateChecklistItem} className="mt-2 space-y-2">
                  <input type="hidden" name="id" value={item.id} />
                  <input name="text" required className="input" defaultValue={item.text} aria-label="Step" />
                  <textarea name="notes" rows={2} className="input" defaultValue={item.notes} placeholder="Notes, commands, portal paths…" aria-label="Notes" />
                  <button className="btn">Save step</button>
                </form>
              </details>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
              <div className="flex gap-1">
                <form action={moveChecklistItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="dir" value="up" />
                  <button className="btn px-2 py-1" disabled={idx === 0} aria-label="Move up">↑</button>
                </form>
                <form action={moveChecklistItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="dir" value="down" />
                  <button className="btn px-2 py-1" disabled={idx === items.length - 1} aria-label="Move down">↓</button>
                </form>
              </div>
              <form action={deleteChecklistItem}>
                <input type="hidden" name="id" value={item.id} />
                <button className="text-red-500 hover:underline">Remove</button>
              </form>
            </div>
          </li>
        ))}
        {items.length === 0 && <p className="muted">No steps yet.</p>}
      </ol>

      <form action={addChecklistItem} className="card space-y-2">
        <input type="hidden" name="checklist_id" value={id} />
        <input name="text" required className="input" placeholder="Next step, e.g. Configure token lifetime in user flow properties" />
        <textarea name="notes" rows={2} className="input" placeholder="Optional notes" />
        <div className="flex justify-end"><button className="btn-primary">Add step</button></div>
      </form>
    </div>
  );
}
