import "server-only";

import { createClient } from "@supabase/supabase-js";
import type {
  ContactMessage,
  ContactMessageResult,
} from "@/lib/contact-messages";

function textValue(value: unknown) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "bigint") {
    return String(value);
  }
  if (value instanceof Date) return value.toISOString();
  return "";
}

function mapMessage(
  row: Record<string, unknown>,
  index: number,
): ContactMessage {
  return {
    id: textValue(row.id) || String(index),
    name: textValue(row.name),
    email: textValue(row.email),
    message: textValue(row.message),
    timestamp: textValue(row.timestamp),
  };
}

export async function getContactMessages(): Promise<ContactMessageResult> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    return { messages: [], error: "unavailable" };
  }

  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data, error } = await supabase
    .from("form-response")
    .select("id, name, email, message, timestamp")
    .order("timestamp", { ascending: false });

  if (error) {
    console.error("Failed to load contact messages:", error.message);
    return { messages: [], error: "query" };
  }

  return {
    messages: ((data ?? []) as Record<string, unknown>[]).map(mapMessage),
    error: null,
  };
}
