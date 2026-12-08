import { json, publicUser, requireAdmin } from "@/lib/auth";
import { listScans, listUsers, updateUser } from "@/lib/db";
import { firstError, updateUserSchema } from "@/lib/validation";

export async function GET() {
  if (!(await requireAdmin())) return json({ error: "Admins only" }, 403);
  const scans = await listScans();
  const users = (await listUsers()).map((u) => ({
    ...publicUser(u),
    scans: scans.filter((s) => s.userId === u.id).length,
  }));
  return json({ users });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return json({ error: "Admins only" }, 403);

  const parsed = updateUserSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstError(parsed.error) }, 400);
  const { id, ...patch } = parsed.data;
  if (id === admin.id) return json({ error: "You can't change your own account here" }, 400);

  const user = await updateUser(id, patch);
  return user ? json({ user: publicUser(user) }) : json({ error: "User not found" }, 404);
}
