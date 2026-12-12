import { MONTHS_SHORT, rupiah } from "@/lib/utils";

export default function BarChart({ data }: { data: { month: number; masuk: number; keluar: number }[] }) {
  const max = Math.max(10000, ...data.flatMap((d) => [d.masuk, d.keluar]));
  const W = 360, H = 170, top = 12, base = 140, bw = 10, step = 29, x0 = 14;
  const h = (v: number) => (v / max) * (base - top);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Grafik tren kas bulanan">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1="8" x2={W - 4} y1={base - f * (base - top)} y2={base - f * (base - top)} stroke="currentColor" opacity="0.12" />
            <text x="10" y={base - f * (base - top) - 2} fontSize="7" fill="currentColor" opacity="0.55">{f ? rupiah(max * f).replace("Rp ", "") : ""}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = x0 + i * step;
          return (
            <g key={d.month}>
              <rect x={x} y={base - h(d.masuk)} width={bw} height={h(d.masuk)} rx="3" fill="#10b981"><title>{`${MONTHS_SHORT[i]} masuk ${rupiah(d.masuk)}`}</title></rect>
              <rect x={x + bw + 1} y={base - h(d.keluar)} width={bw} height={h(d.keluar)} rx="3" fill="#f59e0b"><title>{`${MONTHS_SHORT[i]} keluar ${rupiah(d.keluar)}`}</title></rect>
              <text x={x + bw} y={base + 14} fontSize="8" textAnchor="middle" fill="currentColor" opacity="0.7">{MONTHS_SHORT[i]}</text>
            </g>
          );
        })}
      </svg>
      <div className="flex gap-4 text-xs muted justify-center mt-1">
        <span><b style={{ color: "#10b981" }}>■</b> Pemasukan iuran</span>
        <span><b style={{ color: "#f59e0b" }}>■</b> Kas keluar</span>
      </div>
    </div>
  );
}
