import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LockSessionButton } from "@/components/dev/LockSessionButton";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { hasDevSession } from "@/lib/dev-session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "dev",
  robots: {
    index: false,
    follow: false,
  },
};

type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  timestamp: string;
};

function textValue(value: unknown) {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number" || typeof value === "bigint") {
    return String(value);
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return "";
}

function mapMessage(row: Record<string, unknown>, index: number): ContactMessage {
  return {
    id: textValue(row.id) || String(index),
    name: textValue(row.name),
    email: textValue(row.email),
    message: textValue(row.message),
    timestamp: textValue(row.timestamp),
  };
}

function messageFileName(id: string) {
  const compact = id.replaceAll("-", "");
  return `msg_${compact.slice(0, 8) || "unknown"}.log`;
}

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

async function getContactMessages() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    return { messages: [] as ContactMessage[], error: "unavailable" as const };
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
    return { messages: [] as ContactMessage[], error: "query" as const };
  }

  return {
    messages: ((data ?? []) as Record<string, unknown>[]).map(mapMessage),
    error: null,
  };
}

export default async function DevPage() {
  if (!(await hasDevSession())) {
    notFound();
  }

  const { messages, error } = await getContactMessages();

  return (
    <PageShell path="~/dev" title="root">
      <div className="space-y-10">
        <section>
          <SectionHeader>session</SectionHeader>
          <p className="mb-6 text-sm text-[var(--text-dim)]">
            <span className="text-[var(--accent)]">$</span> sudo -s
            <span className="blink">_</span>
          </p>
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-mute)]">
            tty1 · root
          </p>
          <h1 className="glow-text mt-2 text-2xl font-semibold text-[var(--accent)] sm:text-4xl">
            /dev
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-dim)]">
            privileged inbox. browser session only — lock to drop the cookie.
          </p>
          <div className="mt-6">
            <LockSessionButton />
          </div>
        </section>

        <section>
          <SectionHeader>form-response</SectionHeader>
          {error ? (
            <p className="text-sm text-[var(--danger)]">
              {error === "unavailable"
                ? "contact store is not configured."
                : "failed to read form-response."}
            </p>
          ) : messages.length === 0 ? (
            <div className="rounded-lg border border-[var(--line)] bg-[var(--bg-forest-deep)]/60 p-5 text-sm leading-7">
              <p className="text-[var(--text-mute)]">
                $ select * from form-response
              </p>
              <p className="text-[var(--danger)]">0 rows</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {messages.map((entry) => (
                <article
                  key={entry.id}
                  className="overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)]"
                >
                  <div className="terminal-chrome text-[10px] text-[var(--text-dim)] sm:text-xs">
                    <span className="dot bg-[#ff5f56]" />
                    <span className="dot bg-[#ffbd2e]" />
                    <span className="dot bg-[#27c93f]" />
                    <span className="ml-3 truncate">
                      {messageFileName(entry.id)}
                    </span>
                  </div>
                  <div className="grid gap-3 p-4 sm:p-5">
                    <header className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold text-[var(--text)]">
                          {entry.name}
                        </h2>
                        <p className="mt-1 break-all text-sm text-[var(--accent)]">
                          {entry.email}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs text-[var(--text-mute)] sm:text-sm">
                        {formatTimestamp(entry.timestamp)}
                      </p>
                    </header>
                    <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--text)]">
                      {entry.message}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageShell>
  );
}
