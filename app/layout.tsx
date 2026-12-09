import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Nav from "@/components/Nav";
import { UserProvider } from "@/components/useUser";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VirusGuard 2026 — Free Virus Scan & Safe Clean",
  description:
    "Free antivirus scanner that removes only the virus and keeps your file. Works on Windows, Mac, Android and iPhone.",
  applicationName: "VirusGuard 2026",
  appleWebApp: { capable: true, title: "VirusGuard", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#05070f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <div className="grid-floor" aria-hidden />
        <UserProvider>
          <Nav />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-white/5 py-6 text-center text-xs text-white/40">
            VirusGuard 2026 · Free forever · Files are scanned on your device and never uploaded
          </footer>
        </UserProvider>
      </body>
    </html>
  );
}
