import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Newsreader, Martian_Mono } from "next/font/google";
import "./globals.css";

/** The counter itself — condensed, heavy, with figures that hold up at 15rem. */
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  variable: "--font-display",
  display: "swap",
});

/** Prose voice. A serif keeps the page from reading like a dashboard. */
const body = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-body",
  display: "swap",
});

/** Labels, data, the ticker. */
const mono = Martian_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The paper — 27 January 2027",
  description:
    "A day counter running to the paper on 27 January 2027, drawn as every day you have left.",
};

export const viewport: Viewport = {
  themeColor: "#080b14",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
