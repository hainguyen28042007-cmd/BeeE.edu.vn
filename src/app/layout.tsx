import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BeeE — Hệ thống Giao bài & Kiểm tra Tiếng Anh",
  description:
    "Nền tảng học tập và kiểm tra trực tuyến theo chuyên mục SAT, IELTS, Tiếng Anh cơ bản, Cambridge, HSG và Từ vựng chung.",
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('beee_theme');
    if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[var(--bg-page)] font-sans text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
