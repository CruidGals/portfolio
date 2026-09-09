import type { Metadata } from "next";
import { profile } from "@/lib/profile";

export const metadata: Metadata = {
  title: "about",
  description: profile.summary,
};

export default function AboutPage() {
  return null;
}
