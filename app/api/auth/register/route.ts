import { createSession, hashPassword, json, publicUser } from "@/lib/auth";
import { createUser, findUserByEmail } from "@/lib/db";
import { firstError, registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstError(parsed.error) }, 400);

  const { name, email, password } = parsed.data;
  if (await findUserByEmail(email)) return json({ error: "That email is already registered" }, 409);

  const user = await createUser({ name, email, passwordHash: hashPassword(password) });
  await createSession(user.id);
  return json({ user: publicUser(user) }, 201);
}
