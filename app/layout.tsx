import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import Nav from "@/components/Nav";
import { LEGAL_DOCS } from "@/lib/legal";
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
            <nav className="mb-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
              {LEGAL_DOCS.map((d) => (
                <Link key={d.slug} href={`/legal/${d.slug}`} className="hover:text-white">
                  {d.title}
                </Link>
              ))}
            </nav>
            VirusGuard 2026 · Free forever · Files are scanned on your device and never uploaded
          </footer>
        </UserProvider>
      </body>
    </html>
  );
}
