import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = { title: "Admin | Montana LearnHub", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="admin min-h-screen bg-muted/40 font-sans text-foreground antialiased">{children}</div>;
}
