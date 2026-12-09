import { currentUser, json } from "@/lib/auth";
import { addScan } from "@/lib/db";
import { firstError, scanReportSchema } from "@/lib/validation";

/**
 * The browser scans files on the user's device, then reports the RESULT here
 * (names, hashes, threats — never file contents) for history and admin stats.
 */
export async function POST(request: Request) {
  const parsed = scanReportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstError(parsed.error) }, 400);

  const user = await currentUser();
  const records = await Promise.all(
    parsed.data.reports.map((r) => addScan({ ...r, userId: user?.id ?? null })),
  );
  return json({ saved: records.length }, 201);
}
