import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.css";
import Gate from "@/components/Gate";
import Boot from "@/components/Boot";

const serif = localFont({
  src: "./fonts/playfair-display.woff2",
  variable: "--font-serif",
  weight: "400 900",
  display: "swap",
});

const sans = localFont({
  src: "./fonts/inter.woff2",
  variable: "--font-sans",
  weight: "100 900",
  display: "swap",
});

/** Page metadata: title, description and the PWA manifest. */
export const metadata: Metadata = {
  title: "Trace - the lost & found detective",
  description:
    "Report something lost or found on campus. Trace matches it on the photo, the words and the place and time, then proves ownership before anything changes hands.",
  manifest: "/manifest.webmanifest",
  applicationName: "Trace",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Trace" },
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

/** Viewport settings, so the app renders at phone width without zoom-out. */
export const viewport: Viewport = {
  themeColor: "#f5f2ea",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Boot />
        <Gate>{children}</Gate>
      </body>
    </html>
  );
}
