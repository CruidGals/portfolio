import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import { DesktopProvider } from "@/components/desktop/DesktopProvider";
import { DesktopShell } from "@/components/desktop/DesktopShell";
import { DevSessionProvider } from "@/components/dev/DevSessionProvider";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import "./globals.css";

const terminalFont = VT323({
  variable: "--font-terminal",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Kyle Chiem — software engineer",
    template: "%s // kyle.chiem",
  },
  description:
    "Portfolio of Kyle Chiem, a CS & Math junior at Penn State focused on scalable full-stack development, distributed systems, and applied machine learning.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${terminalFont.variable} h-full`}>
      <body className="relative h-dvh overflow-hidden font-mono">
        <SceneCanvas />
        <DevSessionProvider>
          <DesktopProvider>
            <DesktopShell />
            <div hidden>{children}</div>
          </DesktopProvider>
        </DevSessionProvider>
      </body>
    </html>
  );
}
