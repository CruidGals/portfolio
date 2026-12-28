"use client";

import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Pixelated } from "@/components/ui/Pixelated";

type FormStatus =
  | { state: "idle" }
  | { state: "submitting" }
  | { state: "success"; message: string }
  | { state: "error"; message: string };

const fieldClass =
  "w-full rounded-md border border-[var(--green)] bg-[var(--black)] px-3 py-2.5 text-sm text-[var(--green)] outline-none transition-colors placeholder:text-[var(--green)] focus:border-[var(--green)]";

export function ContactForm() {
  const [status, setStatus] = useState<FormStatus>({ state: "idle" });

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    setStatus({ state: "submitting" });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          message: formData.get("message"),
          website: formData.get("website"),
        }),
      });

      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(result.message ?? "Message failed to send.");
      }

      form.reset();
      setStatus({
        state: "success",
        message: result.message ?? "Message sent. I’ll get back to you soon.",
      });
    } catch (error) {
      setStatus({
        state: "error",
        message:
          error instanceof Error
            ? error.message
            : "Message failed to send. Please try again later.",
      });
    }
  }

  const submitting = status.state === "submitting";

  return (
    <form
      onSubmit={submitMessage}
      className="mt-8 max-w-2xl space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm text-[var(--green)]">
          <span>name</span>
          <input
            type="text"
            name="name"
            autoComplete="name"
            required
            maxLength={100}
            className={fieldClass}
            placeholder="Your name"
          />
        </label>

        <label className="grid gap-1.5 text-sm text-[var(--green)]">
          <span>email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={254}
            className={fieldClass}
            placeholder="you@example.com"
          />
        </label>
      </div>

      <label className="grid gap-1.5 text-sm text-[var(--green)]">
        <span>message</span>
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          className={`${fieldClass} resize-y`}
          placeholder="What would you like to talk about?"
        />
      </label>

      <label className="hidden" aria-hidden="true">
        Leave this field empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-md border border-[var(--green)] bg-[var(--black)] px-4 py-2.5 text-sm text-[var(--green)] transition-colors hover:bg-[var(--green)] hover:text-[var(--black)] disabled:cursor-wait"
        >
          <Pixelated className="h-4 w-4">
            <Send />
          </Pixelated>
          {submitting ? "sending..." : "send message"}
        </button>

        {status.state === "success" || status.state === "error" ? (
          <p
            role="status"
            className={
              status.state === "success"
                ? "text-sm text-[var(--green)]"
                : "text-sm text-[var(--green)]"
            }
          >
            {status.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
