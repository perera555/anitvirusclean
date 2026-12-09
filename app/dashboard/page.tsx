"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useUser } from "@/components/useUser";
import { PageTitle, StatCard, StatusBadge, formatBytes } from "@/components/ui";

interface Scan {
  id: string;
  kind?: "file" | "folder";
  fileName: string;
  size: number;
  files?: number;
  status: "clean" | "cleaned" | "quarantined";
  threats: { name: string; file?: string; removed: boolean }[];
  createdAt: string;
}

export default function Dashboard() {
  const { user } = useUser();
  const [scans, setScans] = useState<Scan[] | null>(null);

  useEffect(() => {
    fetch("/api/scans", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { scans: [] }))
      .then((d) => setScans(d.scans));
  }, []);

  const total = scans?.reduce((n, s) => n + (s.kind === "folder" ? s.files ?? 0 : 1), 0) ?? 0;
  const removed = scans?.reduce((n, s) => n + s.threats.filter((t) => t.removed).length, 0) ?? 0;
  const isolated = scans?.filter((s) => s.status === "quarantined").length ?? 0;
  const protection = scans?.length ? Math.round(((scans.length - isolated) / scans.length) * 100) : 100;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageTitle
        title={
          <>
            Hi {user?.name?.split(" ")[0] ?? "there"} 👋
          </>
        }
        subtitle="Your protection overview and scan history."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Files scanned" value={total} icon="📁" />
        <StatCard label="Viruses removed" value={removed} icon="🧬" accent="text-safe" />
        <StatCard label="Isolated files" value={isolated} icon="⚠️" accent="text-warn" />
        <StatCard label="Protection score" value={`${protection}%`} icon="🛡️" accent="text-gradient" />
      </div>

      <div className="glass mt-8 overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <h2 className="text-lg font-semibold">Scan history</h2>
          <Link href="/scan" className="btn-3d !py-2 text-sm">
            New scan
          </Link>
        </div>
        {scans === null ? (
          <p className="p-6 text-white/50">Loading…</p>
        ) : scans.length === 0 ? (
          <p className="p-6 text-white/50">No scans yet. Scan your first file to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-white/45">
                <tr>
                  <th className="p-4">File</th>
                  <th className="p-4">Size</th>
                  <th className="p-4">Threats</th>
                  <th className="p-4">Result</th>
                  <th className="p-4">Date</th>
                </tr>
              </thead>
              <tbody>
                {scans.map((s) => (
                  <tr key={s.id} className="border-t border-white/5">
                    <td className="max-w-[260px] truncate p-4 font-medium">
                      {s.kind === "folder" ? `📁 ${s.fileName} · ${(s.files ?? 0).toLocaleString()} files` : s.fileName}
                    </td>
                    <td className="p-4 text-white/60">{formatBytes(s.size)}</td>
                    <td className="max-w-[260px] truncate p-4 font-mono text-xs text-white/70" title={s.threats.map((t) => (t.file ? `${t.file}: ${t.name}` : t.name)).join("\n")}>
                      {s.threats.length > 2 ? `${s.threats.length} threats` : s.threats.map((t) => t.name).join(", ") || "—"}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="whitespace-nowrap p-4 text-white/50">{new Date(s.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
