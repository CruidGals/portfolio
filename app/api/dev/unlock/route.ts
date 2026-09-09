import { secretsMatch, setDevSessionCookie } from "@/lib/dev-session";

type UnlockPayload = {
  secret?: unknown;
};

function json(body: { unlocked: boolean; message?: string }, status: number) {
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  const secret = process.env.DEV_SECRET;

  if (!secret) {
    console.error("Unlock API is missing DEV_SECRET.");
    return json({ unlocked: false, message: "unavailable" }, 503);
  }

  let payload: UnlockPayload;

  try {
    payload = (await request.json()) as UnlockPayload;
  } catch {
    return json({ unlocked: false, message: "invalid" }, 400);
  }

  const submitted = typeof payload.secret === "string" ? payload.secret : "";

  if (!secretsMatch(submitted, secret)) {
    return json({ unlocked: false }, 401);
  }

  await setDevSessionCookie();
  return json({ unlocked: true }, 200);
}
