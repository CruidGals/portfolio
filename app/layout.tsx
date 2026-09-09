import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { DevSessionProvider } from "@/components/dev/DevSessionProvider";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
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
      <body className="relative flex min-h-full flex-col overflow-x-hidden font-mono">
        <SceneCanvas />
        <div className="scanlines" />
        <div className="vignette" />
        <DevSessionProvider>
          <Navbar />
          {children}
          <Footer />
        </DevSessionProvider>
      </body>
    </html>
  );
}
