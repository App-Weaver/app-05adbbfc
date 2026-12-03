import type { GlossaryTerm, TermRelation } from "@/lib/types";

export default function RelationGraph({ terms, relations }: { terms: Pick<GlossaryTerm, "id" | "term">[]; relations: TermRelation[] }) {
  const ids = new Set<string>();
  relations.forEach((r) => {
    ids.add(r.from_term_id);
    ids.add(r.to_term_id);
  });
  const names = new Map<string, string>();
  terms.forEach((t) => names.set(t.id, t.term));
  relations.forEach((r) => {
    names.set(r.from_term_id, r.from_term);
    names.set(r.to_term_id, r.to_term);
  });
  const nodes = [...ids];
  if (nodes.length === 0) return <p className="muted">Link terms to see the relationship map.</p>;

  const W = 720;
  const H = 420;
  const R = Math.min(W, H) / 2 - 70;
  const pos = new Map<string, { x: number; y: number }>();
  nodes.forEach((id, i) => {
    const a = (2 * Math.PI * i) / nodes.length - Math.PI / 2;
    pos.set(id, { x: W / 2 + R * Math.cos(a) * 1.35, y: H / 2 + R * Math.sin(a) });
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Term relationship map">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#818cf8" />
        </marker>
      </defs>
      {relations.map((r) => {
        const a = pos.get(r.from_term_id)!;
        const b = pos.get(r.to_term_id)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const pad = 34;
        const x1 = a.x + (dx / len) * pad;
        const y1 = a.y + (dy / len) * pad * 0.6;
        const x2 = b.x - (dx / len) * pad;
        const y2 = b.y - (dy / len) * pad * 0.6;
        return (
          <g key={r.id}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#a5b4fc" strokeWidth={1.5} markerEnd="url(#arrow)" />
            <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 4} textAnchor="middle" fontSize="10" fill="#6366f1">
              {r.relation}
            </text>
          </g>
        );
      })}
      {nodes.map((id) => {
        const p = pos.get(id)!;
        const label = names.get(id) ?? "?";
        const w = Math.min(180, Math.max(60, label.length * 6.5 + 16));
        return (
          <g key={id}>
            <rect x={p.x - w / 2} y={p.y - 14} width={w} height={28} rx={8} fill="#eef2ff" stroke="#6366f1" />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight={600} fill="#1e1b4b">
              {label.length > 28 ? label.slice(0, 27) + "…" : label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
