import { currentUser, json } from "@/lib/auth";
import { addScan, listSignatures } from "@/lib/db";
import { scanBytes } from "@/lib/engine";

/** Stays under Vercel's 4.5 MB request body limit. */
const MAX_FILE_BYTES = 4 * 1024 * 1024;

/**
 * Server-side scan API: POST multipart/form-data with one or more "file" fields.
 * The website itself scans on the user's device (lib/engine.ts runs in the
 * browser); this endpoint is for other clients. Files are never stored.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const files = (form?.getAll("file") ?? []).filter((f): f is File => f instanceof File);
  if (!files.length) return json({ error: "No file uploaded" }, 400);

  const user = await currentUser();
  const custom = await listSignatures();
  const results = [];

  for (const file of files.slice(0, 10)) {
    if (file.size > MAX_FILE_BYTES) {
      results.push({ fileName: file.name, error: "File is larger than 4 MB" });
      continue;
    }
    const { cleaned, ...result } = await scanBytes(new Uint8Array(await file.arrayBuffer()), file.name, custom);
    await addScan({
      userId: user?.id ?? null,
      kind: "file",
      fileName: result.fileName,
      size: result.size,
      sha256: result.sha256,
      status: result.status,
      threats: result.threats,
      durationMs: result.durationMs,
    });
    results.push({ ...result, cleanedBase64: cleaned ? Buffer.from(cleaned).toString("base64") : undefined });
  }

  return json({ results });
}
