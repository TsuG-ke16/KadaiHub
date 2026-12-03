import type { Metadata } from "next";
import "./globals.css";
import DesktopBanner from "@/components/desktop-banner";
import UpdateNotice from "@/components/update-notice";
import LiveNotifier from "@/components/live-notifier";
import AppHeader from "@/components/app-header";
import PwaRegister from "@/components/pwa-register";

export const metadata: Metadata = {
  title: "KadaiHub",
  description: "課題を設問ごとに共有して、質問し合うアプリ",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="min-h-screen">
        <DesktopBanner />
        <UpdateNotice />
        <LiveNotifier />
        <PwaRegister />
        <AppHeader />
        <div className="mx-auto max-w-4xl p-4 pb-16">{children}</div>
      </body>
    </html>
  );
}
