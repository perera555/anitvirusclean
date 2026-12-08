import { currentUser, json, publicUser } from "@/lib/auth";

export async function GET() {
  const user = await currentUser();
  return json({ user: user ? publicUser(user) : null });
}
