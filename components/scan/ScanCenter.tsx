"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Shield3D from "@/components/Shield3D";
import { useUser } from "@/components/useUser";
import { SeverityBadge, formatBytes } from "@/components/ui";
import { ENGINE_INFO, remedyFor, scanBytes, type ScanResult, type SignatureDef, type Threat } from "@/lib/engine";
import {
  MAX_SCAN_BYTES,
  backupOriginal,
  downloadBytes,
  fetchSignatures,
  pickFolder,
  sendReports,
  supportsFolderAccess,
  toReport,
  walk,
  writeRepaired,
  yieldToUI,
  type FSDirHandle,
  type FolderEntry,
} from "@/lib/client-scan";

type Tab = "files" | "folder" | "full";
type ItemState = "found" | "repaired" | "downloaded" | "failed";

interface Root {
  label: string;
  handle?: FSDirHandle;
  writable: boolean;
  files?: File[]; // fallback (no folder access API)
}
interface Item {
  path: string;
  result: ScanResult;
  root?: Root;
  entry?: FolderEntry;
  state: ItemState;
  error?: string;
}

const PRESETS = [
  { id: "downloads", label: "Downloads", icon: "⬇️" },
  { id: "desktop", label: "Desktop", icon: "🖥️" },
  { id: "documents", label: "Documents", icon: "📄" },
  { id: "pictures", label: "Pictures", icon: "🖼️" },
  { id: "videos", label: "Videos", icon: "🎬" },
  { id: "music", label: "Music", icon: "🎵" },
] as const;

export default function ScanCenter() {
  const { user } = useUser();
  const [tab, setTab] = useState<Tab>("files");
  const [fsa, setFsa] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [roots, setRoots] = useState<Root[]>([]);
  const [autoClean, setAutoClean] = useState(true);
  const [backup, setBackup] = useState(true);
  const [skipHeavy, setSkipHeavy] = useState(true);
  const [phase, setPhase] = useState<"idle" | "scanning" | "done">("idle");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [, setTick] = useState(0);
  const stats = useRef({ files: 0, bytes: 0, threats: 0, skipped: 0, current: "", started: 0, ended: 0, defs: 0 });
  const cancel = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const dirInput = useRef<HTMLInputElement>(null);

  useEffect(() => setFsa(supportsFolderAccess()), []);

  const busy = phase === "scanning";
  const s = stats.current;

  function reset() {
    setItems([]);
    setPhase("idle");
    setError("");
  }

  async function addFolder(startIn?: (typeof PRESETS)[number]["id"]) {
    setError("");
    try {
      const writable = autoClean;
      const handle = await pickFolder(writable, startIn);
      setRoots((r) => (r.some((x) => x.handle?.name === handle.name && x.label === handle.name) ? r : [...r, { label: handle.name, handle, writable }]));
      reset();
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // user closed the picker
      setError(
        e instanceof DOMException && e.name === "SecurityError"
          ? "Your browser blocks system folders (like C:\\ or Windows). Pick a personal folder or another drive instead."
          : "Couldn't open that folder.",
      );
    }
  }

  function addFallbackFolder(list: FileList | null) {
    if (!list?.length) return;
    const arr = Array.from(list);
    const label = arr[0].webkitRelativePath.split("/")[0] || "Folder";
    setRoots((r) => [...r, { label, writable: false, files: arr }]);
    reset();
  }

  /** Repairs one item: in place when allowed, otherwise as a download. */
  async function repair(item: Item, stamp: string, allowPrompt: boolean): Promise<Item> {
    const cleaned = item.result.cleaned;
    if (!cleaned) return item;
    try {
      const handle = item.entry?.handle;
      const root = item.root?.handle;
      if (handle && root) {
        if ((await root.queryPermission({ mode: "readwrite" })) !== "granted") {
          if (!allowPrompt || (await root.requestPermission({ mode: "readwrite" })) !== "granted")
            return { ...item, state: "failed", error: "No permission to edit this folder" };
        }
        if (backup) {
          const original = new Uint8Array(await (await handle.getFile()).arrayBuffer());
          await backupOriginal(root, item.path, original, stamp);
        }
        await writeRepaired(handle, cleaned);
        return { ...item, state: "repaired" };
      }
      downloadBytes(cleaned, item.path);
      return { ...item, state: "downloaded" };
    } catch (e) {
      return { ...item, state: "failed", error: e instanceof Error ? e.message : "Repair failed" };
    }
  }

  async function run() {
    cancel.current = false;
    setPhase("scanning");
    setItems([]);
    setError("");
    Object.assign(stats.current, { files: 0, bytes: 0, threats: 0, skipped: 0, current: "Updating virus definitions…", started: performance.now(), ended: 0 });
    setTick((t) => t + 1);

    const sigs: SignatureDef[] = await fetchSignatures();
    stats.current.defs = ENGINE_INFO.signatures + ENGINE_INFO.heuristics + sigs.length;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const found: Item[] = [];

    const scanOne = async (path: string, getFile: () => Promise<File>, root?: Root, entry?: FolderEntry) => {
      stats.current.current = path;
      try {
        const file = await getFile();
        if (file.size > MAX_SCAN_BYTES) {
          stats.current.skipped++;
          return;
        }
        const bytes = new Uint8Array(await file.arrayBuffer());
        const result = await scanBytes(bytes, path, sigs);
        stats.current.files++;
        stats.current.bytes += bytes.length;
        if (result.threats.length || tab === "files") {
          stats.current.threats += result.threats.length;
          let item: Item = { path, result, root, entry, state: "found" };
          if (autoClean && result.status === "cleaned" && entry?.handle && root?.writable) {
            item = await repair(item, stamp, false);
          }
          found.push(item);
          setItems([...found]);
        }
      } catch {
        stats.current.skipped++;
      }
      await yieldToUI();
      setTick((t) => t + 1);
    };

    if (tab === "files") {
      for (const f of files) {
        if (cancel.current) break;
        await scanOne(f.name, async () => f);
      }
    } else {
      for (const root of roots) {
        if (cancel.current) break;
        if (root.handle) {
          try {
            for await (const entry of walk(root.handle, skipHeavy)) {
              if (cancel.current) break;
              await scanOne(entry.path, entry.getFile, root, entry);
            }
          } catch {
            setError(`Lost access to "${root.label}". Add it again and re-scan.`);
          }
        } else {
          for (const f of root.files ?? []) {
            if (cancel.current) break;
            const path = f.webkitRelativePath || f.name;
            if (skipHeavy && /(^|\/)(node_modules|\.git)\//.test(path)) continue;
            await scanOne(path, async () => f, root);
          }
        }
      }
    }

    stats.current.ended = performance.now();
    stats.current.current = "";
    setPhase("done");
    setTick((t) => t + 1);

    // Save results (never file contents) to history & admin stats.
    const durationMs = Math.round(stats.current.ended - stats.current.started);
    if (tab === "files") {
      if (found.length) await sendReports(found.map((i) => toReport(i.result)));
    } else {
      const infected = found.filter((i) => i.result.threats.length);
      const threats: Threat[] = infected.flatMap((i) =>
        i.result.threats.map((t) => ({ ...t, removed: i.state === "repaired" || i.state === "downloaded", file: i.path })),
      );
      await sendReports([
        {
          kind: "folder",
          fileName: roots.map((r) => r.label).join(", ").slice(0, 500),
          size: stats.current.bytes,
          files: stats.current.files,
          sha256: "",
          status: !threats.length ? "clean" : threats.every((t) => t.removed) ? "cleaned" : "quarantined",
          threats: threats.slice(0, 1000),
          durationMs,
        },
      ]);
    }
  }

  async function repairAll() {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const next: Item[] = [];
    for (const it of items) {
      next.push(it.state === "found" && it.result.status === "cleaned" ? await repair(it, stamp, true) : it);
    }
    setItems(next);
  }

  async function repairOne(idx: number) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const updated = await repair(items[idx], stamp, true);
    setItems((all) => all.map((x, i) => (i === idx ? updated : x)));
  }

  const infected = items.filter((i) => i.result.threats.length);
  const pendingRepairs = infected.filter((i) => i.state === "found" && i.result.status === "cleaned").length;
  const canStart = tab === "files" ? files.length > 0 : roots.length > 0;
  const elapsed = ((s.ended || performance.now()) - s.started) / 1000;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-center text-3xl font-bold md:text-5xl">
        Scan <span className="text-gradient">Center</span>
      </h1>
      <p className="mt-3 text-center text-white/65">
        Everything is scanned <b>on your own device</b> — your files are never uploaded. Only the virus is removed.
      </p>

      {/* Tabs */}
      <div className="mt-8 flex justify-center">
        <div className="glass inline-flex gap-1 !rounded-full p-1">
          {(
            [
              ["files", "📄 Files"],
              ["folder", "📁 Folder"],
              ["full", "💻 Full Scan"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              disabled={busy}
              onClick={() => {
                setTab(id);
                reset();
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition sm:px-6 ${tab === id ? "bg-cyan text-black" : "text-white/70 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_280px]">
        {/* Picker panel */}
        <div className="glass relative overflow-hidden p-6">
          {busy && <div className="scan-line" />}

          {tab === "files" && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                setFiles(Array.from(e.dataTransfer.files));
                reset();
              }}
              onClick={() => !busy && fileInput.current?.click()}
              className="flex cursor-pointer flex-col items-center py-6 text-center"
            >
              <Shield3D size={150} fast={busy} />
              <p className="mt-5 text-lg font-semibold">{files.length ? `${files.length} file(s) selected` : "Drop files or tap to choose"}</p>
              <p className="mt-1 text-sm text-white/50">Works on every phone, tablet and computer · no size limit up to 100 MB each</p>
              <input ref={fileInput} type="file" multiple hidden onChange={(e) => { setFiles(Array.from(e.target.files ?? [])); reset(); }} />
            </div>
          )}

          {tab !== "files" && (
            <div>
              <div className="flex flex-col items-center py-2 text-center">
                <Shield3D size={130} fast={busy} />
              </div>

              {tab === "full" && (
                <>
                  <p className="mt-4 text-sm text-white/65">
                    Add the places where viruses usually hide. Your browser asks you to confirm each one. You can also add a whole
                    second drive (like <b>D:</b>).
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {PRESETS.map((p) => (
                      <button key={p.id} disabled={!fsa || busy} onClick={() => addFolder(p.id)} className="btn-ghost !justify-start !rounded-xl !px-3 text-sm disabled:opacity-40">
                        {p.icon} {p.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {fsa ? (
                  <button disabled={busy} onClick={() => addFolder()} className="btn-3d text-sm">
                    + {tab === "full" ? "Add drive or folder" : "Choose folder"}
                  </button>
                ) : (
                  <>
                    <button disabled={busy} onClick={() => dirInput.current?.click()} className="btn-3d text-sm">
                      + Choose folder
                    </button>
                    <input ref={dirInput} type="file" hidden multiple {...{ webkitdirectory: "" }} onChange={(e) => addFallbackFolder(e.target.files)} />
                  </>
                )}
                {roots.length > 0 && (
                  <button disabled={busy} onClick={() => { setRoots([]); reset(); }} className="btn-ghost text-sm">
                    Clear list
                  </button>
                )}
              </div>

              {roots.length > 0 && (
                <ul className="mt-4 space-y-1 text-sm">
                  {roots.map((r, i) => (
                    <li key={i} className="flex items-center gap-2 rounded-lg bg-black/30 px-3 py-2">
                      📁 <span className="font-medium">{r.label}</span>
                      <span className="ml-auto text-xs text-white/40">{r.writable ? "can repair in place" : "read-only · repaired copies download"}</span>
                    </li>
                  ))}
                </ul>
              )}

              {!fsa && (
                <p className="mt-4 rounded-xl bg-warn/10 p-3 text-xs text-warn">
                  For in-place repair and Full Scan, open this page in <b>Chrome or Edge on a computer</b>. Here you can still scan a
                  folder; repaired files will download. On iPhone/iPad use the <b>Files</b> tab.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Options panel */}
        <div className="glass space-y-4 p-6 text-sm">
          <h2 className="font-semibold">Options</h2>
          <Toggle label="Auto-clean" hint="Remove viruses automatically right after the scan" checked={autoClean} onChange={setAutoClean} disabled={busy || tab === "files"} />
          <Toggle label="Keep a backup" hint={`Original saved (renamed so it can't run) in VirusGuard-Backup`} checked={backup} onChange={setBackup} disabled={busy} />
          <Toggle label="Skip heavy folders" hint="node_modules, .git, Recycle Bin" checked={skipHeavy} onChange={setSkipHeavy} disabled={busy || tab === "files"} />
          <p className="border-t border-white/10 pt-3 text-xs text-white/45">
            Virus definitions update automatically from the server before every scan.
          </p>
          {busy ? (
            <button className="btn-ghost w-full" onClick={() => (cancel.current = true)}>
              Stop scan
            </button>
          ) : (
            <button className="btn-3d w-full" disabled={!canStart} onClick={run}>
              {tab === "full" ? "Start Full Scan" : "Scan now"}
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-4 text-center text-danger">{error}</p>}

      {/* Progress / summary */}
      {phase !== "idle" && (
        <section className="glass mt-6 p-6">
          <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
            <Metric label="Files scanned" value={s.files.toLocaleString()} />
            <Metric label="Data checked" value={formatBytes(s.bytes)} />
            <Metric label="Threats" value={s.threats} accent={s.threats ? "text-danger" : "text-safe"} />
            <Metric label="Time" value={`${elapsed.toFixed(1)}s`} />
          </div>
          {busy && <p className="mt-4 truncate font-mono text-xs text-white/50">🔍 {s.current}</p>}
          {phase === "done" && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <p className="text-lg font-semibold">
                {infected.length === 0
                  ? "✅ No threats found — you're safe"
                  : pendingRepairs
                    ? `⚠️ ${infected.length} infected file(s) · ${pendingRepairs} ready to clean`
                    : `🛡️ ${infected.length} infected file(s) handled`}
              </p>
              <div className="flex items-center gap-3">
                {s.defs > 0 && <span className="text-xs text-white/40">{s.defs} definitions used{s.skipped ? ` · ${s.skipped} skipped` : ""}</span>}
                {pendingRepairs > 0 && (
                  <button onClick={repairAll} className="btn-3d text-sm">
                    🧬 Clean all
                  </button>
                )}
              </div>
            </div>
          )}
          {phase === "done" && !user && (
            <p className="mt-3 text-sm">
              <Link href="/register" className="text-cyan underline">Create a free account</Link> to keep your scan history.
            </p>
          )}
        </section>
      )}

      {/* Results */}
      {items.length > 0 && (
        <section className="mt-6 space-y-3">
          {items.map((it, idx) => (
            <ResultCard key={it.path + idx} item={it} onRepair={() => repairOne(idx)} />
          ))}
        </section>
      )}

      <p className="mt-12 text-center text-xs text-white/40">
        Want to test it safely? Put the standard{" "}
        <a className="underline" href="https://www.eicar.org/download-anti-malware-testfile/" target="_blank" rel="noreferrer">
          EICAR test text
        </a>{" "}
        inside a .txt file with some other text and scan it.
      </p>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 ${disabled ? "opacity-50" : ""}`}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition peer-focus-visible:ring-2 peer-focus-visible:ring-cyan ${checked ? "bg-cyan" : "bg-white/20"}`}>
        <span className={`h-4 w-4 rounded-full bg-white shadow transition ${checked ? "translate-x-4" : ""}`} />
      </span>
      <span>
        <span className="font-medium">{label}</span>
        <span className="block text-xs text-white/45">{hint}</span>
      </span>
    </label>
  );
}

function Metric({ label, value, accent = "text-cyan" }: { label: string; value: React.ReactNode; accent?: string }) {
  return (
    <div>
      <div className={`text-2xl font-bold ${accent}`}>{value}</div>
      <div className="text-xs text-white/50">{label}</div>
    </div>
  );
}

const stateLabel: Record<ItemState, [string, string]> = {
  found: ["", ""],
  repaired: ["✓ Virus removed · file kept", "bg-safe/15 text-safe"],
  downloaded: ["✓ Repaired copy downloaded", "bg-cyan/15 text-cyan"],
  failed: ["Repair failed", "bg-danger/15 text-danger"],
};

function ResultCard({ item, onRepair }: { item: Item; onRepair: () => void }) {
  const r = item.result;
  const clean = r.threats.length === 0;
  const [label, cls] =
    item.state !== "found"
      ? stateLabel[item.state]
      : clean
        ? ["Clean", "bg-safe/15 text-safe"]
        : r.status === "cleaned"
          ? ["Infected · can be cleaned", "bg-danger/15 text-danger"]
          : ["Isolated · not deleted", "bg-warn/15 text-warn"];

  return (
    <article className="glass p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{item.path}</h3>
          <p className="truncate font-mono text-xs text-white/40">
            {formatBytes(r.size)} · SHA-256 {r.sha256.slice(0, 16)}…
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>{label}</span>
      </div>

      {r.threats.map((t, j) => (
        <div key={j} className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <SeverityBadge severity={t.severity} />
            <span className="font-mono font-semibold">{t.name}</span>
            <span className="text-white/40">({t.type})</span>
          </div>
          <p className="mt-1 text-white/60">{t.description}</p>
          <p className="mt-2 text-white/80">💊 <b>Remedy:</b> {remedyFor(t)}</p>
        </div>
      ))}

      {item.error && <p className="mt-3 text-sm text-danger">{item.error}</p>}
      {r.status === "cleaned" && (item.state === "found" || item.state === "failed") && (
        <button onClick={onRepair} className="btn-3d mt-4 text-sm">
          🧬 {item.entry?.handle ? "Remove virus & keep file" : "Download repaired file"}
        </button>
      )}
    </article>
  );
}
