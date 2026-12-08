import { currentUser, json } from "@/lib/auth";
import { addScan, listSignatures } from "@/lib/db";
import { MAX_FILE_BYTES, scanBuffer } from "@/lib/scanner";

/**
 * POST multipart/form-data with one or more "file" fields.
 * Files are scanned in memory and never stored on the server.
 * Anyone can scan for free; signed-in users also get a history.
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
    const result = scanBuffer(Buffer.from(await file.arrayBuffer()), file.name, custom);
    await addScan({
      userId: user?.id ?? null,
      fileName: result.fileName,
      size: result.size,
      sha256: result.sha256,
      status: result.status,
      threats: result.threats,
      durationMs: result.durationMs,
    });
    results.push(result);
  }

  return json({ results });
}
