import { createSession, json, publicUser, verifyPassword } from "@/lib/auth";
import { findUserByEmail } from "@/lib/db";
import { firstError, loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstError(parsed.error) }, 400);

  const user = await findUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return json({ error: "Wrong email or password" }, 401);
  }
  if (user.disabled) return json({ error: "This account has been disabled" }, 403);

  await createSession(user.id);
  return json({ user: publicUser(user) });
}
