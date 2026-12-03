import Link from "next/link";
import { createChecklist } from "@/lib/actions";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { PROTOCOLS } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ChecklistsPage() {
  const user = await requireUser();
  const lists = await query<{ id: string; title: string; protocol: string; description: string; total: number; done: number }>(
    `SELECT c.id, c.title, c.protocol, c.description,
       count(i.id)::int AS total, count(i.id) FILTER (WHERE i.done)::int AS done
     FROM checklists c LEFT JOIN checklist_items i ON i.checklist_id = c.id
     WHERE c.user_id=$1 GROUP BY c.id ORDER BY c.updated_at DESC`,
    [user.id],
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Identity protocol checklists</h1>
        <p className="muted">Step-by-step, repeatable implementation guides for Azure AD B2C auth flows.</p>
      </div>
      <form action={createChecklist} className="card grid gap-3 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" className="input" placeholder="Leave blank to use the template title" />
        </div>
        <div>
          <label className="label" htmlFor="protocol">Protocol</label>
          <select id="protocol" name="protocol" className="input" defaultValue="OIDC">
            {PROTOCOLS.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="description">Description</label>
          <input id="description" name="description" className="input" placeholder="What is this flow for?" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="use_template" defaultChecked /> Start from a recommended Azure AD B2C template (when available)
        </label>
        <div className="flex justify-end"><button className="btn-primary">Create checklist</button></div>
      </form>
      {lists.length === 0 && <div className="card text-center text-slate-500">No checklists yet.</div>}
      <div className="grid gap-4 md:grid-cols-2">
        {lists.map((l) => (
          <Link key={l.id} href={`/checklists/${l.id}`} className="card hover:border-indigo-300">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{l.title}</h3>
              <span className="badge bg-sky-50 text-sky-700">{l.protocol}</span>
            </div>
            <p className="muted mt-1 line-clamp-2">{l.description}</p>
            <div className="mt-3 h-2 rounded-full bg-slate-100">
              <div className="h-2 rounded-full bg-emerald-500" style={{ width: l.total ? `${(l.done / l.total) * 100}%` : 0 }} />
            </div>
            <div className="mt-1 text-xs text-slate-500">{l.done}/{l.total} steps done</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
