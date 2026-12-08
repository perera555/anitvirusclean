"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import Shield3D from "@/components/Shield3D";
import { useUser } from "@/components/useUser";
import { StatusBadge, SeverityBadge, formatBytes } from "@/components/ui";

interface Threat {
  name: string;
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  removed: boolean;
}
interface Result {
  fileName: string;
  size?: number;
  sha256?: string;
  status?: "clean" | "cleaned" | "quarantined";
  threats?: Threat[];
  durationMs?: number;
  cleanedBase64?: string;
  error?: string;
}

const MAX = 4 * 1024 * 1024;

function download(r: Result) {
  if (!r.cleanedBase64) return;
  const bytes = Uint8Array.from(atob(r.cleanedBase64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes]));
  const a = document.createElement("a");
  a.href = url;
  a.download = r.fileName; // same name — it's the same file, just repaired
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ScanPage() {
  const { user } = useUser();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState("");

  function pick(list: FileList | null) {
    if (!list) return;
    const picked = Array.from(list).slice(0, 10);
    const tooBig = picked.find((f) => f.size > MAX);
    setError(tooBig ? `"${tooBig.name}" is larger than 4 MB and will be skipped.` : "");
    setFiles(picked);
    setResults([]);
  }

  async function scan() {
    if (!files.length) return;
    setScanning(true);
    setError("");
    setResults([]);
    const form = new FormData();
    files.filter((f) => f.size <= MAX).forEach((f) => form.append("file", f));
    try {
      const [res] = await Promise.all([
        fetch("/api/scan", { method: "POST", body: form }),
        new Promise((r) => setTimeout(r, 1200)), // let the animation breathe
      ]);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scan failed");
      setResults(data.results);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  }

  const threatsFound = results.reduce((n, r) => n + (r.threats?.length ?? 0), 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-center text-3xl font-bold md:text-5xl">
        Free <span className="text-gradient">Virus Scan</span>
      </h1>
      <p className="mt-3 text-center text-white/65">
        Only the virus is removed — your file is repaired and handed back to you.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files);
        }}
        onClick={() => !scanning && input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && input.current?.click()}
        className={`glass relative mt-10 flex cursor-pointer flex-col items-center overflow-hidden p-10 text-center transition ${
          drag ? "scale-[1.02] border-cyan/70" : ""
        }`}
      >
        {scanning && <div className="scan-line" />}
        <Shield3D size={170} fast={scanning} />
        <p className="mt-6 text-lg font-semibold">
          {scanning ? "Scanning…" : files.length ? `${files.length} file(s) ready` : "Drop files here or tap to choose"}
        </p>
        <p className="mt-1 text-sm text-white/50">Up to 10 files · 4 MB each · any type</p>
        {files.length > 0 && !scanning && (
          <ul className="mt-4 max-w-full space-y-1 text-sm text-white/70">
            {files.map((f) => (
              <li key={f.name + f.size} className="truncate">
                📄 {f.name} <span className="text-white/40">({formatBytes(f.size)})</span>
              </li>
            ))}
          </ul>
        )}
        <input ref={input} type="file" multiple hidden onChange={(e) => pick(e.target.files)} />
      </div>

      <div className="mt-6 flex justify-center">
        <button className="btn-3d px-10 text-lg" disabled={!files.length || scanning} onClick={scan}>
          {scanning ? "Scanning…" : "Scan now"}
        </button>
      </div>

      {error && <p className="mt-4 text-center text-danger">{error}</p>}

      {results.length > 0 && (
        <section className="mt-10 space-y-4">
          <div className="glass flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="text-lg font-semibold">
              {threatsFound === 0 ? "✅ All files are clean" : `⚠️ ${threatsFound} threat(s) found`}
            </p>
            {!user && (
              <Link href="/register" className="text-sm text-cyan underline">
                Create a free account to save your scan history
              </Link>
            )}
          </div>

          {results.map((r, i) => (
            <article key={i} className="glass p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{r.fileName}</h3>
                  {r.sha256 && (
                    <p className="truncate font-mono text-xs text-white/40">
                      SHA-256 {r.sha256} · {formatBytes(r.size ?? 0)} · {r.durationMs} ms
                    </p>
                  )}
                </div>
                {r.error ? <span className="text-danger">{r.error}</span> : <StatusBadge status={r.status!} />}
              </div>

              {r.threats && r.threats.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {r.threats.map((t, j) => (
                    <li key={j} className="rounded-xl border border-white/10 bg-black/30 p-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={t.severity} />
                        <span className="font-mono font-semibold">{t.name}</span>
                        <span className="text-white/40">({t.type})</span>
                        <span className={`ml-auto ${t.removed ? "text-safe" : "text-warn"}`}>
                          {t.removed ? "✓ removed" : "isolated"}
                        </span>
                      </div>
                      <p className="mt-1 text-white/60">{t.description}</p>
                    </li>
                  ))}
                </ul>
              )}

              {r.status === "cleaned" && (
                <button onClick={() => download(r)} className="btn-3d mt-4">
                  ⬇ Download repaired file
                </button>
              )}
              {r.status === "quarantined" && (
                <p className="mt-4 rounded-xl bg-warn/10 p-3 text-sm text-warn">
                  This threat is inside a program or binary file that can&apos;t be safely repaired without breaking it.
                  Your original was <b>not deleted</b>. Don&apos;t open or run it — keep it aside and get a fresh copy
                  from the official source.
                </p>
              )}
            </article>
          ))}
        </section>
      )}

      <p className="mt-12 text-center text-xs text-white/40">
        Want to test it safely? Save the standard{" "}
        <a className="underline" href="https://www.eicar.org/download-anti-malware-testfile/" target="_blank" rel="noreferrer">
          EICAR test text
        </a>{" "}
        inside a .txt file with some other text and scan it.
      </p>
    </div>
  );
}
