import { currentUser, json } from "@/lib/auth";
import { listScans } from "@/lib/db";

/** The signed-in user's own scan history. */
export async function GET() {
  const user = await currentUser();
  if (!user) return json({ error: "Please sign in" }, 401);
  return json({ scans: (await listScans(user.id)).slice(0, 200) });
}
