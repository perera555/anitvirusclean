import { connection } from "next/server";
import { json } from "@/lib/auth";
import { listSignatures } from "@/lib/db";

/** Public signature database for the in-browser engine (like any AV definition update). */
export async function GET() {
  // Always serve the live list — without this, Cache Components prerenders it at build time.
  await connection();
  const signatures = (await listSignatures()).map(({ name, kind, value, severity }) => ({ name, kind, value, severity }));
  return json({ signatures }, 200);
}
