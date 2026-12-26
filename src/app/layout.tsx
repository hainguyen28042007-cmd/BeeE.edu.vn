import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EduAssign — Hệ thống Giao bài & Kiểm tra Tiếng Anh",
  description:
    "Nền tảng học tập và kiểm tra trực tuyến theo chuyên mục SAT, IELTS, Tiếng Anh cơ bản, Cambridge, HSG và Từ vựng chung.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
