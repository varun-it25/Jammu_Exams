import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "Jammu Archive — Previous Year Question Papers",
    template: "%s | Jammu Archive",
  },
  description:
    "Browse, preview, and download previous year question papers from colleges across Jammu and Kashmir universities — organised by college, subject, semester, and year.",
  applicationName: "Jammu Archive",
  keywords: [
    "Jammu Archive",
    "previous year question papers",
    "PYQ",
    "Jammu University",
    "Kashmir University",
    "Jammu and Kashmir colleges",
    "exam papers",
  ],
  openGraph: {
    title: "Jammu Archive — Previous Year Question Papers",
    description:
      "A calm, searchable archive of previous year question papers for colleges across Jammu and Kashmir.",
    siteName: "Jammu Archive",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f4" },
    { media: "(prefers-color-scheme: dark)", color: "#111110" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-canvas-soft text-ink antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
