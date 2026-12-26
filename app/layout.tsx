import type { Metadata, Viewport } from "next";
import { Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import "./globals.css";

const display = Red_Hat_Display({ variable: "--font-display", subsets: ["latin"] });
const text = Red_Hat_Text({ variable: "--font-text", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Montana LearnHub | A/L classes",
  description:
    "Montana LearnHub is an Advanced Level institute for Science, Commerce, Technology and Arts students. Learn smart. Score higher.",
};

export const viewport: Viewport = { themeColor: "#00235b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
