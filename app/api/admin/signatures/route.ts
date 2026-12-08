import { json, requireAdmin } from "@/lib/auth";
import { addSignature, deleteSignature, listSignatures } from "@/lib/db";
import { deleteSignatureSchema, firstError, signatureSchema } from "@/lib/validation";

export async function GET() {
  if (!(await requireAdmin())) return json({ error: "Admins only" }, 403);
  return json({ signatures: await listSignatures() });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) return json({ error: "Admins only" }, 403);
  const parsed = signatureSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstError(parsed.error) }, 400);
  const value = parsed.data.kind === "sha256" ? parsed.data.value.toLowerCase() : parsed.data.value;
  return json({ signature: await addSignature({ ...parsed.data, value }) }, 201);
}

export async function DELETE(request: Request) {
  if (!(await requireAdmin())) return json({ error: "Admins only" }, 403);
  const parsed = deleteSignatureSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstError(parsed.error) }, 400);
  await deleteSignature(parsed.data.id);
  return json({ ok: true });
}
