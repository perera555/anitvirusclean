import type { ReactNode } from "react";

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

const statusStyle = {
  clean: { cls: "bg-safe/15 text-safe border-safe/30", label: "Clean" },
  cleaned: { cls: "bg-cyan/15 text-cyan border-cyan/30", label: "Virus removed · file kept" },
  quarantined: { cls: "bg-warn/15 text-warn border-warn/30", label: "Isolated · not deleted" },
} as const;

export function StatusBadge({ status }: { status: keyof typeof statusStyle }) {
  const s = statusStyle[status];
  return <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}

const sevStyle = {
  low: "bg-white/10 text-white/70",
  medium: "bg-warn/15 text-warn",
  high: "bg-danger/15 text-danger",
  critical: "bg-danger text-black",
} as const;

export function SeverityBadge({ severity }: { severity: keyof typeof sevStyle }) {
  return <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${sevStyle[severity]}`}>{severity}</span>;
}

export function StatCard({ label, value, accent = "text-cyan", icon }: { label: string; value: ReactNode; accent?: string; icon?: string }) {
  return (
    <div className="glass tilt p-5">
      <div className="flex items-center justify-between text-sm text-white/55">
        {label} <span className="text-xl">{icon}</span>
      </div>
      <div className={`mt-2 text-3xl font-bold ${accent}`}>{value}</div>
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 text-white/60">{subtitle}</p>}
    </div>
  );
}
