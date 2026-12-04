import type { Metadata, Viewport } from "next";
import "./admin.css";

// Its own root layout: the admin has none of the shop's frame, and search engines stay out.
export const metadata: Metadata = {
  title: "Coffee Namu — Админ",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn">
      <body className="adm">{children}</body>
    </html>
  );
}
