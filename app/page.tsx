import type { Metadata } from "next";
import { profile } from "@/lib/profile";

export const metadata: Metadata = {
  title: "Kyle Chiem — software engineer",
  description: profile.summary,
};

export default function HomePage() {
  return null;
}
