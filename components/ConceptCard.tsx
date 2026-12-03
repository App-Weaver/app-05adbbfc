import Link from "next/link";
import { ConfidenceBadge } from "./Confidence";
import type { Concept } from "@/lib/types";

export default function ConceptCard({ c, children }: { c: Concept; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <span className="badge">{c.kind === "cloud" ? "Cloud" : "Language"}</span>
          {c.service_category && <span className="badge bg-sky-50 text-sky-700">{c.service_category}</span>}
          {c.context_name && <span className="badge bg-violet-50 text-violet-700">{c.context_name}</span>}
        </div>
        <ConfidenceBadge value={c.confidence} />
      </div>
      <Link href={`/concepts/${c.id}`} className="group grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-rose-600">{c.source_ecosystem}</div>
          <div className="font-semibold text-slate-900 group-hover:text-indigo-700">{c.source_term}</div>
        </div>
        <span className="text-slate-400">→</span>
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">{c.target_ecosystem}</div>
          <div className="font-semibold text-slate-900 group-hover:text-indigo-700">{c.target_term}</div>
        </div>
      </Link>
      {children}
    </div>
  );
}
