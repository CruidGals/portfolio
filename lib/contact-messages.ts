export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  timestamp: string;
};

export type ContactMessageResult = {
  messages: ContactMessage[];
  error: "unavailable" | "query" | null;
};

export function messageFileName(id: string) {
  const compact = id.replaceAll("-", "");
  return `msg_${compact.slice(0, 8) || "unknown"}.log`;
}

export function formatMessageTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
