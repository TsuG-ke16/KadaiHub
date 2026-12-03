import type { Metadata } from "next";
import "./globals.css";
import DesktopBanner from "@/components/desktop-banner";

export const metadata: Metadata = {
  title: "KadaiHub",
  description: "課題を設問ごとに共有して、質問し合うアプリ",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
        <DesktopBanner />
        <div className="mx-auto max-w-4xl p-4">{children}</div>
      </body>
    </html>
  );
}
