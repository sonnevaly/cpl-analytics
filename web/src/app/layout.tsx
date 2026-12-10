import type { Metadata } from "next";
import Link from "next/link";
import { Barlow_Condensed, Kantumruy_Pro } from "next/font/google";
import { MainNav } from "@/components/MainNav";
import "./globals.css";

// Fonts are downloaded at build time and served from our own site:
// visitors' browsers never contact Google.
// Kantumruy Pro covers both Khmer and Latin, so club names in either script match.
const kantumruy = Kantumruy_Pro({
  variable: "--font-kantumruy",
  subsets: ["latin", "khmer"],
});

// Condensed, scoreboard-style numerals for positions, points and scores.
const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "CPL Analytics: Cambodian Premier League table and results",
  description: "The Cambodian Premier League table and every result since 2022, updated every morning.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${kantumruy.variable} ${barlow.variable}`}>
      <body className="flex min-h-dvh flex-col bg-white font-sans text-ink antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <header className="bg-royal text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="font-display text-2xl font-bold">
              CPL Analytics
            </Link>
            <MainNav />
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-rule">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-8 gap-y-2 px-4 py-6 text-sm text-slate">
            <p>
              Results from{" "}
              <a href="https://www.cpl-cambodia.com" className="text-royal underline">
                cpl-cambodia.com
              </a>
              , updated every morning. Not affiliated with the Cambodian Premier League.
            </p>
            <p>
              Built by{" "}
              {/* rel="noopener noreferrer": the new tab can't control this page or see where the visitor came from */}
              <a
                href="https://github.com/sonnevaly"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-royal underline"
              >
                @sonnevaly
              </a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
