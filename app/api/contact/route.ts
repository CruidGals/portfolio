import { createClient } from "@supabase/supabase-js";

type ContactPayload = {
  name?: unknown;
  email?: unknown;
  message?: unknown;
  website?: unknown;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 8_000;

function textField(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function json(message: string, status: number) {
  return Response.json({ message }, { status });
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return json("Submission is too large.", 413);
  }

  let payload: ContactPayload;

  try {
    payload = (await request.json()) as ContactPayload;
  } catch {
    return json("Invalid request body.", 400);
  }

  const name = textField(payload.name);
  const email = textField(payload.email).toLowerCase();
  const message = textField(payload.message);
  const website = textField(payload.website);

  // Silently accept honeypot submissions without storing them.
  if (website) {
    return json("Message received.", 201);
  }

  if (name.length < 1 || name.length > 100) {
    return json("Enter a valid name.", 400);
  }

  if (
    email.length < 3 ||
    email.length > 254 ||
    !EMAIL_PATTERN.test(email)
  ) {
    return json("Enter a valid email address.", 400);
  }

  if (message.length < 10 || message.length > 5_000) {
    return json("Message must be between 10 and 5,000 characters.", 400);
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    console.error("Contact API is missing Supabase environment variables.");
    return json("The contact form is temporarily unavailable.", 503);
  }

  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { error } = await supabase.from("form-response").insert({
    name,
    email,
    message,
    timestamp: new Date().toISOString(),
  });

  if (error) {
    console.error("Failed to store contact message:", error.message);
    return json("Message failed to send. Please try again later.", 500);
  }

  return json("Message sent. I’ll get back to you soon.", 201);
}
