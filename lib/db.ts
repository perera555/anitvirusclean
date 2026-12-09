import "server-only";
import { promises as fs } from "fs";
import path from "path";
import os from "os";

/**
 * Tiny JSON-file data store.
 * Locally it writes to ./data/db.json. On Vercel the filesystem is read-only
 * except /tmp (which is wiped between cold starts), so replace this module with
 * a hosted database (Postgres, Upstash Redis, etc.) before going to production.
 * Every other file only talks to the functions exported here.
 */

export type Role = "user" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
  disabled?: boolean;
}

import type { ScanStatus, Threat } from "./engine";
export type { ScanStatus, Threat };

export interface ScanRecord {
  id: string;
  userId: string | null;
  /** "file" = single file; "folder" = summary of a folder / full scan. */
  kind?: "file" | "folder";
  /** File name, or folder name(s) for folder scans. */
  fileName: string;
  /** Bytes scanned. */
  size: number;
  /** Number of files scanned (folder scans). */
  files?: number;
  sha256: string;
  status: ScanStatus;
  threats: Threat[];
  durationMs: number;
  createdAt: string;
}

export interface CustomSignature {
  id: string;
  name: string;
  /** "text" = literal text pattern, "sha256" = whole-file hash */
  kind: "text" | "sha256";
  value: string;
  severity: Threat["severity"];
  createdAt: string;
}

interface Data {
  users: User[];
  scans: ScanRecord[];
  signatures: CustomSignature[];
}

const DB_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "antivirusclean")
  : path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

let cache: Data | null = null;
let writeChain: Promise<void> = Promise.resolve();

async function load(): Promise<Data> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(DB_FILE, "utf8")) as Data;
  } catch {
    cache = { users: [], scans: [], signatures: [] };
  }
  return cache;
}

async function save() {
  const snapshot = JSON.stringify(cache, null, 2);
  writeChain = writeChain.then(async () => {
    await fs.mkdir(DB_DIR, { recursive: true });
    const tmp = DB_FILE + ".tmp";
    await fs.writeFile(tmp, snapshot);
    await fs.rename(tmp, DB_FILE);
  });
  return writeChain;
}

export const newId = () => crypto.randomUUID();

/* ---------- users ---------- */
export async function listUsers() {
  return (await load()).users;
}
export async function findUserByEmail(email: string) {
  return (await load()).users.find((u) => u.email === email.toLowerCase());
}
export async function findUserById(id: string) {
  return (await load()).users.find((u) => u.id === id);
}
export async function createUser(u: Omit<User, "id" | "createdAt" | "role">) {
  const db = await load();
  const email = u.email.toLowerCase();
  // Admin = the account whose email matches ADMIN_EMAIL.
  // Only for local development without ADMIN_EMAIL does the first account become admin;
  // on Vercel that would let a stranger claim admin after storage is reset.
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const isAdmin = adminEmail
    ? email === adminEmail
    : process.env.NODE_ENV !== "production" && db.users.length === 0;
  const user: User = {
    ...u,
    email,
    id: newId(),
    role: isAdmin ? "admin" : "user",
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  await save();
  return user;
}
export async function updateUser(id: string, patch: Partial<Pick<User, "role" | "disabled">>) {
  const db = await load();
  const user = db.users.find((u) => u.id === id);
  if (!user) return null;
  Object.assign(user, patch);
  await save();
  return user;
}

/* ---------- scans ---------- */
export async function addScan(s: Omit<ScanRecord, "id" | "createdAt">) {
  const db = await load();
  const rec: ScanRecord = { ...s, id: newId(), createdAt: new Date().toISOString() };
  db.scans.unshift(rec);
  if (db.scans.length > 5000) db.scans.length = 5000;
  await save();
  return rec;
}
export async function listScans(userId?: string) {
  const scans = (await load()).scans;
  return userId ? scans.filter((s) => s.userId === userId) : scans;
}

/* ---------- custom signatures ---------- */
export async function listSignatures() {
  return (await load()).signatures;
}
export async function addSignature(s: Omit<CustomSignature, "id" | "createdAt">) {
  const db = await load();
  const sig: CustomSignature = { ...s, id: newId(), createdAt: new Date().toISOString() };
  db.signatures.push(sig);
  await save();
  return sig;
}
export async function deleteSignature(id: string) {
  const db = await load();
  db.signatures = db.signatures.filter((s) => s.id !== id);
  await save();
}
