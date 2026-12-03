import { SERVICE_CATEGORIES, SOURCE_ECOSYSTEMS, TARGET_ECOSYSTEMS, type BoundedContext, type Concept } from "@/lib/types";

const RUBY_TEMPLATE = "```ruby\n\n```";
const CSHARP_TEMPLATE = "```csharp\n\n```";

export default function ConceptForm({
  action,
  contexts,
  concept,
  defaultKind = "language",
}: {
  action: (fd: FormData) => Promise<void>;
  contexts: BoundedContext[];
  concept?: Concept | null;
  defaultKind?: "language" | "cloud";
}) {
  const c = concept;
  return (
    <form action={action} className="space-y-5">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="card grid gap-4 md:grid-cols-3">
        <div>
          <label className="label" htmlFor="kind">Mapping type</label>
          <select id="kind" name="kind" className="input" defaultValue={c?.kind ?? defaultKind}>
            <option value="language">Language / framework concept</option>
            <option value="cloud">Cloud service (AWS → Azure)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="service_category">Service category (cloud)</label>
          <select id="service_category" name="service_category" className="input" defaultValue={c?.service_category ?? ""}>
            <option value="">— None —</option>
            {SERVICE_CATEGORIES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="bounded_context_id">Bounded context</label>
          <select id="bounded_context_id" name="bounded_context_id" className="input" defaultValue={c?.bounded_context_id ?? ""}>
            <option value="">— Unassigned —</option>
            {contexts.map((x) => (
              <option key={x.id} value={x.id}>{x.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-3 border-t-4 border-t-rose-400">
          <h3 className="font-semibold text-rose-700">What I know</h3>
          <div>
            <label className="label" htmlFor="source_ecosystem">Ecosystem</label>
            <input id="source_ecosystem" name="source_ecosystem" list="source-eco" className="input" defaultValue={c?.source_ecosystem ?? (defaultKind === "cloud" ? "AWS" : "Rails")} />
            <datalist id="source-eco">{SOURCE_ECOSYSTEMS.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div>
            <label className="label" htmlFor="source_term">Concept</label>
            <input id="source_term" name="source_term" required className="input" placeholder="e.g. ActiveRecord callbacks / Amazon S3" defaultValue={c?.source_term ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="source_code">Code (markdown)</label>
            <textarea id="source_code" name="source_code" rows={10} className="input font-mono text-xs" defaultValue={c?.source_code ?? RUBY_TEMPLATE} />
          </div>
        </div>
        <div className="card space-y-3 border-t-4 border-t-indigo-500">
          <h3 className="font-semibold text-indigo-700">The .NET / Azure equivalent</h3>
          <div>
            <label className="label" htmlFor="target_ecosystem">Ecosystem</label>
            <input id="target_ecosystem" name="target_ecosystem" list="target-eco" className="input" defaultValue={c?.target_ecosystem ?? (defaultKind === "cloud" ? "Azure" : ".NET")} />
            <datalist id="target-eco">{TARGET_ECOSYSTEMS.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div>
            <label className="label" htmlFor="target_term">Concept</label>
            <input id="target_term" name="target_term" required className="input" placeholder="e.g. EF Core SaveChanges interceptors / Blob Storage" defaultValue={c?.target_term ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="target_code">Code (markdown)</label>
            <textarea id="target_code" name="target_code" rows={10} className="input font-mono text-xs" defaultValue={c?.target_code ?? CSHARP_TEMPLATE} />
          </div>
        </div>
      </div>

      <div className="card">
        <label className="label" htmlFor="summary">Translation notes (markdown)</label>
        <textarea id="summary" name="summary" rows={4} className="input" placeholder="How do these map? What's different?" defaultValue={c?.summary ?? ""} />
      </div>

      <div className="flex justify-end gap-2">
        <button className="btn-primary">{c ? "Save changes" : "Create mapping"}</button>
      </div>
    </form>
  );
}
