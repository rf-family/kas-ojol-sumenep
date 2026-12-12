import type { Metadata, Viewport } from "next";
import "./globals.css";
import ThemeScript from "@/components/ThemeScript";
import SwRegister from "@/components/SwRegister";

export const metadata: Metadata = {
  title: { default: "Kas Ojol Sumenep", template: "%s · Kas Ojol Sumenep" },
  description: "Pencatatan kas iuran komunitas ojol Sumenep",
  manifest: "/manifest.json",
  icons: { icon: "/favicon.ico", apple: "/apple-icon.png" },
  appleWebApp: { capable: true, title: "Kas Ojol", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#d1fae5" },
    { media: "(prefers-color-scheme: dark)", color: "#03100e" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><ThemeScript /></head>
      <body className="min-h-screen antialiased">
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
