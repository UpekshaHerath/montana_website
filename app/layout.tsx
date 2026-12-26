import type { Metadata, Viewport } from "next";
import { Geist, Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import "./globals.css";

const display = Red_Hat_Display({ variable: "--font-display", subsets: ["latin"] });
const text = Red_Hat_Text({ variable: "--font-text", subsets: ["latin"] });
// Admin screens only. Defined here so dialogs portalled to <body> get it too; not preloaded, so the public site never downloads it.
const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"], preload: false });

export const metadata: Metadata = {
  title: "Montana LearnHub | A/L classes",
  description:
    "Montana LearnHub is an Advanced Level institute for Science, Commerce, Technology and Arts students. Learn smart. Score higher.",
};

export const viewport: Viewport = { themeColor: "#00235b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${geist.variable}`}>
      <body>{children}</body>
    </html>
  );
}
