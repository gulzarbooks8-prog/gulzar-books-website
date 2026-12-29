import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/SiteChrome";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#0A66A6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Gulzar Books — Bookstore & Lending Library",
  description:
    "Discover print editions, digital PDF & EPUB books, and community library lending at Gulzar Books.",
  applicationName: "Gulzar Books",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Gulzar Books",
  },
  icons: {
    icon: "/gulzar-mark.png",
    shortcut: "/gulzar-mark.png",
    apple: "/gulzar-mark.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-[#141414]">
        <Suspense fallback={<main className="min-h-screen bg-white">{children}</main>}>
          <SiteChrome>{children}</SiteChrome>
        </Suspense>
        <PwaInstallPrompt appName="Gulzar Books" />
      </body>
    </html>
  );
}
