import type { Metadata } from "next";
import { FileDesktop } from "@/components/desktop/FileDesktop";

export const metadata: Metadata = {
  title: "desktop",
};

export default function DesktopPage() {
  return (
    <main className="relative z-10 flex min-h-0 flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="sr-only">desktop</h1>
      <FileDesktop />
    </main>
  );
}
