import Link from "next/link";
import { ConfidenceBadge } from "@/components/Confidence";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { SERVICE_CATEGORIES, type Concept } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CloudPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const { q } = await searchParams;
  const params: unknown[] = [user.id];
  let filter = "";
  if (q?.trim()) {
    params.push(`%${q.trim().replace(/[\\%_]/g, (m) => "\\" + m)}%`);
    filter = `AND (source_term ILIKE $2 OR target_term ILIKE $2 OR summary ILIKE $2)`;
  }
  const rows = await query<Concept>(
    `SELECT * FROM concepts WHERE user_id=$1 AND (kind='cloud' OR service_category IS NOT NULL) ${filter} ORDER BY source_term`,
    params,
  );
  const groups = new Map<string, Concept[]>();
  for (const r of rows) {
    const key = r.service_category ?? "Other";
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const ordered = [...SERVICE_CATEGORIES].filter((c) => groups.has(c));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">Cloud service dictionary</h1>
          <p className="muted">AWS → Azure infrastructure mappings grouped by service type.</p>
        </div>
        <div className="flex gap-2">
          <form className="flex gap-2">
            <input name="q" className="input" placeholder="Find a service…" defaultValue={q ?? ""} />
            <button className="btn">Search</button>
          </form>
          <Link href="/concepts/new?kind=cloud" className="btn-primary">+ Add service</Link>
        </div>
      </div>

      {ordered.length === 0 && <div className="card text-center text-slate-500">No cloud mappings yet.</div>}

      {ordered.map((cat) => (
        <section key={cat} className="card">
          <h2 className="h2 mb-3">{cat} <span className="muted font-normal">({groups.get(cat)!.length})</span></h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-4">AWS</th>
                  <th className="py-2 pr-4">Azure</th>
                  <th className="py-2 pr-4">Notes</th>
                  <th className="py-2">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {groups.get(cat)!.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="py-2 pr-4 font-medium text-rose-700">{c.source_term}</td>
                    <td className="py-2 pr-4 font-medium">
                      <Link href={`/concepts/${c.id}`} className="text-indigo-700 hover:underline">{c.target_term}</Link>
                    </td>
                    <td className="py-2 pr-4 text-slate-600">{c.summary.slice(0, 160)}</td>
                    <td className="py-2"><ConfidenceBadge value={c.confidence} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
