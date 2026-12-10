import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geist = localFont({
  src: "./fonts/geist-latin.woff2",
  weight: "100 900",
  display: "swap",
});
const title = "Fire Guard — Connected Fire Detection and Emergency Monitoring";
const description =
  "Fire Guard is a centralized IoT fire safety platform for real-time fire detection, incident localization, establishment monitoring, connected device management, and emergency incident monitoring.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.FIRE_GUARD_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
        : "http://localhost:3000"),
  ),
  title,
  description,
  applicationName: "Fire Guard",
  keywords: [
    "Fire Guard",
    "IoT Fire Detection",
    "Fire Safety Monitoring",
    "Emergency Monitoring System",
    "Incident Localization",
    "Centralized Fire Monitoring",
    "Smoke Detection",
    "Heat Detection",
    "Establishment Monitoring",
    "Connected Fire Safety",
  ],
  openGraph: { type: "website", siteName: "Fire Guard", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.className}>
      <body>{children}</body>
    </html>
  );
}
