import { json, requireAdmin } from "@/lib/auth";
import { listScans, listSignatures, listUsers } from "@/lib/db";
import { ENGINE_INFO } from "@/lib/scanner";

export async function GET() {
  if (!(await requireAdmin())) return json({ error: "Admins only" }, 403);

  const [scans, users, sigs] = await Promise.all([listScans(), listUsers(), listSignatures()]);
  const threatCounts = new Map<string, number>();
  for (const s of scans) for (const t of s.threats) threatCounts.set(t.name, (threatCounts.get(t.name) ?? 0) + 1);

  // Scans per day, last 14 days
  const days: { day: string; scans: number; threats: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const today = scans.filter((s) => s.createdAt.startsWith(d));
    days.push({ day: d, scans: today.length, threats: today.filter((s) => s.status !== "clean").length });
  }

  return json({
    totals: {
      users: users.length,
      scans: scans.length,
      clean: scans.filter((s) => s.status === "clean").length,
      cleaned: scans.filter((s) => s.status === "cleaned").length,
      quarantined: scans.filter((s) => s.status === "quarantined").length,
      customSignatures: sigs.length,
    },
    engine: ENGINE_INFO,
    topThreats: [...threatCounts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count]) => ({ name, count })),
    days,
    recentScans: scans.slice(0, 25),
  });
}
