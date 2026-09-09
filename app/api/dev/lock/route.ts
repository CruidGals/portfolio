import { clearDevSessionCookie } from "@/lib/dev-session";

export async function POST() {
  await clearDevSessionCookie();
  return Response.json({ unlocked: false });
}
