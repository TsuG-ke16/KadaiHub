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
  metadataBase: new URL("https://kadaihub.vercel.app"),
  openGraph: { title: "KadaiHub", description: "課題を設問ごとに共有して、質問し合うアプリ", siteName: "KadaiHub", locale: "ja_JP", type: "website" },
  twitter: { card: "summary_large_image" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="flex min-h-screen flex-col">
        <DesktopBanner />
        <UpdateNotice />
        <LiveNotifier />
        <PwaRegister />
        <AppHeader />
        <div className="mx-auto w-full max-w-4xl flex-1 p-4 pb-10">{children}</div>
        <footer className="mx-auto flex w-full max-w-4xl flex-wrap justify-start gap-x-4 gap-y-1 px-4 pb-8 text-xs text-gray-500">
          <a href="/help" className="hover:text-indigo-700">使い方</a>
          <a href="/terms" className="hover:text-indigo-700">利用規約</a>
          <a href="/privacy" className="hover:text-indigo-700">プライバシーポリシー</a>
        </footer>
      </body>
    </html>
  );
}
