import { getContactMessages } from "@/lib/contact-messages.server";
import { hasDevSession } from "@/lib/dev-session";

export async function GET() {
  if (!(await hasDevSession())) {
    return Response.json({ message: "unauthorized" }, { status: 401 });
  }

  return Response.json(await getContactMessages());
}
