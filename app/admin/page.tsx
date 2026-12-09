"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useUser } from "@/components/useUser";
import { PageTitle, SeverityBadge, StatCard, StatusBadge } from "@/components/ui";
import { firstError, signatureSchema } from "@/lib/validation";

type Severity = "low" | "medium" | "high" | "critical";
interface Stats {
  totals: { users: number; scans: number; clean: number; cleaned: number; quarantined: number; customSignatures: number };
  engine: { version: string; signatures: number; heuristics: number };
  topThreats: { name: string; count: number }[];
  days: { day: string; scans: number; threats: number }[];
  recentScans: { id: string; kind?: "file" | "folder"; files?: number; fileName: string; status: "clean" | "cleaned" | "quarantined"; userId: string | null; createdAt: string; threats: { name: string }[] }[];
}
interface AdminUser { id: string; name: string; email: string; role: "user" | "admin"; disabled: boolean; scans: number; createdAt: string }
interface Sig { id: string; name: string; kind: "text" | "sha256"; value: string; severity: Severity }

const tabs = ["Overview", "Users", "Signatures"] as const;

export default function AdminPage() {
  const { user, loading } = useUser();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [sigs, setSigs] = useState<Sig[]>([]);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [s, u, g] = await Promise.all(
      ["/api/admin/stats", "/api/admin/users", "/api/admin/signatures"].map((url) =>
        fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      ),
    );
    if (s) setStats(s);
    if (u) setUsers(u.users);
    if (g) setSigs(g.signatures);
  }, []);

  useEffect(() => {
    if (user?.role === "admin") load();
  }, [user, load]);

  if (loading) return <p className="p-10 text-center text-white/50">Loading…</p>;
  if (user?.role !== "admin")
    return <p className="p-10 text-center text-danger">Admins only. Please sign in with an admin account.</p>;

  async function patchUser(id: string, patch: { role?: "user" | "admin"; disabled?: boolean }) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    setMsg(res.ok ? "User updated" : (await res.json()).error);
    load();
  }

  async function addSig(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = signatureSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) return setMsg(firstError(parsed.error));
    const res = await fetch("/api/admin/signatures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    setMsg(res.ok ? "Signature added — active on the next scan" : (await res.json()).error);
    if (res.ok) form.reset();
    load();
  }

  async function delSig(id: string) {
    await fetch("/api/admin/signatures", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    load();
  }

  const maxDay = Math.max(1, ...(stats?.days.map((d) => d.scans) ?? [1]));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageTitle title={<>Admin <span className="text-gradient">Control Center</span></>} subtitle="Monitor scans, manage users and update the virus database." />

      <div className="mb-6 flex gap-2">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-5 py-2 text-sm font-medium ${tab === t ? "bg-cyan text-black" : "bg-white/5 text-white/70 hover:bg-white/10"}`}>
            {t}
          </button>
        ))}
      </div>
      {msg && <p className="mb-4 rounded-xl bg-white/5 p-3 text-sm" onClick={() => setMsg("")}>{msg}</p>}

      {tab === "Overview" && stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Users" value={stats.totals.users} icon="👥" />
            <StatCard label="Total scans" value={stats.totals.scans} icon="🔍" />
            <StatCard label="Files repaired" value={stats.totals.cleaned} icon="🧬" accent="text-safe" />
            <StatCard label="Isolated" value={stats.totals.quarantined} icon="⚠️" accent="text-warn" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="glass p-6 lg:col-span-2">
              <h2 className="font-semibold">Scans · last 14 days</h2>
              <div className="mt-6 flex h-48 items-end gap-2">
                {stats.days.map((d) => (
                  <div key={d.day} className="group flex flex-1 flex-col items-center gap-1" title={`${d.day}: ${d.scans} scans, ${d.threats} infected`}>
                    <div className="relative w-full rounded-t-md bg-gradient-to-t from-violet to-cyan shadow-[0_0_20px_rgba(34,227,255,.3)] transition-all" style={{ height: `${(d.scans / maxDay) * 100}%`, minHeight: 3 }}>
                      {d.threats > 0 && <div className="absolute bottom-0 w-full rounded-t-md bg-danger/80" style={{ height: `${(d.threats / d.scans) * 100}%` }} />}
                    </div>
                    <span className="text-[10px] text-white/40">{d.day.slice(8)}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-white/40">Red = files with threats</p>
            </div>
            <div className="glass p-6">
              <h2 className="font-semibold">Top threats</h2>
              <ul className="mt-4 space-y-2 text-sm">
                {stats.topThreats.length === 0 && <li className="text-white/50">No threats seen yet 🎉</li>}
                {stats.topThreats.map((t) => (
                  <li key={t.name} className="flex justify-between gap-2">
                    <span className="truncate font-mono">{t.name}</span>
                    <span className="text-danger">{t.count}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 border-t border-white/10 pt-4 text-xs text-white/50">
                Engine v{stats.engine.version} · {stats.engine.signatures} built-in signatures · {stats.engine.heuristics} heuristics · {stats.totals.customSignatures} custom
              </div>
            </div>
          </div>

          <div className="glass mt-6 overflow-x-auto">
            <h2 className="p-5 font-semibold">Recent scans (all users)</h2>
            <table className="w-full text-left text-sm">
              <tbody>
                {stats.recentScans.map((s) => (
                  <tr key={s.id} className="border-t border-white/5">
                    <td className="max-w-[260px] truncate p-4">{s.kind === "folder" ? `📁 ${s.fileName} · ${(s.files ?? 0).toLocaleString()} files` : s.fileName}</td>
                    <td className="p-4 text-white/50">{s.userId ? users.find((u) => u.id === s.userId)?.email ?? "user" : "guest"}</td>
                    <td className="max-w-[260px] truncate p-4 font-mono text-xs">{s.threats.length > 2 ? `${s.threats.length} threats` : s.threats.map((t) => t.name).join(", ") || "—"}</td>
                    <td className="p-4"><StatusBadge status={s.status} /></td>
                    <td className="whitespace-nowrap p-4 text-white/50">{new Date(s.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "Users" && (
        <div className="glass overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-white/45">
              <tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Role</th><th className="p-4">Scans</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-white/5">
                  <td className="p-4 font-medium">{u.name}</td>
                  <td className="p-4 text-white/60">{u.email}</td>
                  <td className="p-4">{u.role === "admin" ? <span className="text-violet">admin</span> : "user"}</td>
                  <td className="p-4">{u.scans}</td>
                  <td className="p-4">{u.disabled ? <span className="text-danger">disabled</span> : <span className="text-safe">active</span>}</td>
                  <td className="space-x-2 whitespace-nowrap p-4">
                    {u.id !== user.id && (
                      <>
                        <button className="btn-ghost !px-3 !py-1 text-xs" onClick={() => patchUser(u.id, { role: u.role === "admin" ? "user" : "admin" })}>
                          {u.role === "admin" ? "Make user" : "Make admin"}
                        </button>
                        <button className="btn-ghost !px-3 !py-1 text-xs" onClick={() => patchUser(u.id, { disabled: !u.disabled })}>
                          {u.disabled ? "Enable" : "Disable"}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "Signatures" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={addSig} className="glass space-y-3 p-6" noValidate>
            <h2 className="font-semibold">Add virus signature</h2>
            <p className="text-xs text-white/50">Text patterns are cut out of text files. SHA-256 hashes flag an exact file.</p>
            <input name="name" placeholder="Threat name e.g. JS.Skimmer.Magecart" className="input" />
            <select name="kind" className="input" defaultValue="text">
              <option value="text">Text pattern</option>
              <option value="sha256">SHA-256 file hash</option>
            </select>
            <textarea name="value" placeholder="Malicious text or hash" className="input min-h-24 font-mono text-xs" />
            <select name="severity" className="input" defaultValue="high">
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
            </select>
            <button className="btn-3d w-full">Add signature</button>
          </form>
          <div className="glass p-6 lg:col-span-2">
            <h2 className="font-semibold">Custom signatures ({sigs.length})</h2>
            <ul className="mt-4 space-y-2">
              {sigs.length === 0 && <li className="text-sm text-white/50">None yet. Built-in signatures are always active.</li>}
              {sigs.map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl bg-black/30 p-3 text-sm">
                  <SeverityBadge severity={s.severity} />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono font-semibold">{s.name}</p>
                    <p className="truncate font-mono text-xs text-white/45">{s.kind}: {s.value}</p>
                  </div>
                  <button className="text-danger hover:underline" onClick={() => delSig(s.id)}>Delete</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
