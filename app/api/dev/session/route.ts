import { hasDevSession } from "@/lib/dev-session";

export async function GET() {
  const unlocked = await hasDevSession();
  return Response.json({ unlocked });
}
