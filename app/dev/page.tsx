import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasDevSession } from "@/lib/dev-session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "dev",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DevPage() {
  if (!(await hasDevSession())) notFound();
  return null;
}
