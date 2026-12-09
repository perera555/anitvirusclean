/**
 * Browser helpers for scanning files and folders ON THE USER'S DEVICE.
 * Uses the File System Access API (Chrome/Edge on Windows, macOS, Linux,
 * ChromeOS) to read folders and to write repaired files back in place.
 * Other browsers fall back to <input webkitdirectory> (read-only) or plain
 * file picking (phones).
 */
import type { ScanResult, ScanStatus, SignatureDef, Threat } from "./engine";

/* ---- Minimal File System Access API types (not in TypeScript's DOM lib) ---- */
export interface FSFileHandle {
  kind: "file";
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<{ write(data: BufferSource | Blob): Promise<void>; close(): Promise<void> }>;
}
export interface FSDirHandle {
  kind: "directory";
  name: string;
  values(): AsyncIterable<FSFileHandle | FSDirHandle>;
  getDirectoryHandle(name: string, opts?: { create?: boolean }): Promise<FSDirHandle>;
  getFileHandle(name: string, opts?: { create?: boolean }): Promise<FSFileHandle>;
  queryPermission(opts: { mode: "read" | "readwrite" }): Promise<PermissionState>;
  requestPermission(opts: { mode: "read" | "readwrite" }): Promise<PermissionState>;
}
type WellKnownDir = "desktop" | "documents" | "downloads" | "music" | "pictures" | "videos";

declare global {
  interface Window {
    showDirectoryPicker?: (opts?: { id?: string; mode?: "read" | "readwrite"; startIn?: WellKnownDir }) => Promise<FSDirHandle>;
  }
}

export const supportsFolderAccess = () => typeof window !== "undefined" && typeof window.showDirectoryPicker === "function";

export async function pickFolder(writable: boolean, startIn?: WellKnownDir) {
  return window.showDirectoryPicker!({ id: `vg-${startIn ?? "any"}`, mode: writable ? "readwrite" : "read", startIn });
}

export const BACKUP_DIR = "VirusGuard-Backup";
const SKIP_DIRS = new Set(["node_modules", ".git", BACKUP_DIR, "$RECYCLE.BIN", "System Volume Information"]);
export const MAX_SCAN_BYTES = 100 * 1024 * 1024;

export interface FolderEntry {
  path: string;
  getFile: () => Promise<File>;
  handle?: FSFileHandle;
}

/** Recursively lists every file in a folder (skipping heavy/system folders). */
export async function* walk(dir: FSDirHandle, skipHeavy: boolean, prefix = dir.name): AsyncGenerator<FolderEntry> {
  for await (const entry of dir.values()) {
    const path = `${prefix}/${entry.name}`;
    if (entry.kind === "directory") {
      if (skipHeavy && SKIP_DIRS.has(entry.name)) continue;
      try {
        yield* walk(entry, skipHeavy, path);
      } catch {
        /* folder we aren't allowed to read — skip it */
      }
    } else {
      yield { path, handle: entry, getFile: () => entry.getFile() };
    }
  }
}

/** Saves the untouched original (renamed so it can't run) before repairing. */
export async function backupOriginal(root: FSDirHandle, path: string, bytes: Uint8Array, stamp: string) {
  const backups = await root.getDirectoryHandle(BACKUP_DIR, { create: true });
  const run = await backups.getDirectoryHandle(stamp, { create: true });
  const safeName = path.split("/").slice(1).join("__") + ".vgquarantine";
  const fh = await run.getFileHandle(safeName, { create: true });
  const w = await fh.createWritable();
  await w.write(bytes as Uint8Array<ArrayBuffer>);
  await w.close();
}

/** Overwrites the file in place with the repaired bytes. */
export async function writeRepaired(handle: FSFileHandle, bytes: Uint8Array) {
  const w = await handle.createWritable();
  await w.write(bytes as Uint8Array<ArrayBuffer>);
  await w.close();
}

export function downloadBytes(bytes: Uint8Array, fileName: string) {
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>]));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.split("/").pop() ?? fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Auto-update: latest signatures from the server every time a scan starts. */
export async function fetchSignatures(): Promise<SignatureDef[]> {
  try {
    const res = await fetch("/api/signatures", { cache: "no-store" });
    return res.ok ? (await res.json()).signatures : [];
  } catch {
    return []; // offline: built-in signatures still work
  }
}

export interface Report {
  kind: "file" | "folder";
  fileName: string;
  size: number;
  files?: number;
  sha256: string;
  status: ScanStatus;
  threats: Threat[];
  durationMs: number;
}

/** Sends results (never file contents) to the history. Failures are ignored. */
export async function sendReports(reports: Report[]) {
  for (let i = 0; i < reports.length; i += 20) {
    await fetch("/api/scans/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reports: reports.slice(i, i + 20) }),
    }).catch(() => {});
  }
}

export function toReport(r: ScanResult): Report {
  return {
    kind: "file",
    fileName: r.fileName,
    size: r.size,
    sha256: r.sha256,
    status: r.status,
    threats: r.threats,
    durationMs: r.durationMs,
  };
}

/** Let the page repaint during long scans. */
let lastYield = 0;
export async function yieldToUI() {
  if (performance.now() - lastYield < 40) return;
  await new Promise((r) => setTimeout(r, 0));
  lastYield = performance.now();
}
