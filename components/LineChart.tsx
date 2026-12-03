type Point = { label: string; value: number; count: number };

export default function LineChart({ points }: { points: Point[] }) {
  if (points.length === 0) return <p className="muted">Rate some concepts to start your history.</p>;
  const W = 760;
  const H = 260;
  const P = { l: 36, r: 16, t: 16, b: 32 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const x = (i: number) => P.l + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => P.t + ih - ((v - 1) / 4) * ih;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = `${path} L${x(points.length - 1).toFixed(1)},${y(1)} L${x(0).toFixed(1)},${y(1)} Z`;
  const step = Math.max(1, Math.ceil(points.length / 8));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Average confidence over time">
      {[1, 2, 3, 4, 5].map((v) => (
        <g key={v}>
          <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
          <text x={P.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#64748b">{v}</text>
        </g>
      ))}
      <path d={area} fill="#6366f1" opacity={0.08} />
      <path d={path} fill="none" stroke="#6366f1" strokeWidth={2.5} strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={p.label}>
          <circle cx={x(i)} cy={y(p.value)} r={3.5} fill="#4f46e5">
            <title>{`${p.label}: avg ${p.value.toFixed(2)} across ${p.count} concept${p.count === 1 ? "" : "s"}`}</title>
          </circle>
          {i % step === 0 || i === points.length - 1 ? (
            <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="10" fill="#64748b">{p.label.slice(5)}</text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
