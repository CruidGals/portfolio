import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { DesktopProvider } from "@/components/desktop/DesktopProvider";
import { DesktopShell } from "@/components/desktop/DesktopShell";
import { DevSessionProvider } from "@/components/dev/DevSessionProvider";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import "./globals.css";

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
    <html lang="en" className={`${ibmPlexMono.variable} h-full antialiased`}>
      <body className="relative h-dvh overflow-hidden font-mono">
        <SceneCanvas />
        <div className="scanlines" />
        <div className="vignette" />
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
