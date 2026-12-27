import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--border-default)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 py-8 text-[13px] text-[var(--text-secondary)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-primary)] text-white">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="font-semibold text-[var(--text-primary)]">BeeE</span>
          <span className="text-[var(--text-muted)]">
            — Hệ thống học tập & kiểm tra Tiếng Anh
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-medium">
          <Link href="/" className="hover:text-[var(--color-primary)]">
            Trang chủ
          </Link>
          <Link href="/login" className="hover:text-[var(--color-primary)]">
            Đăng nhập
          </Link>
          <span className="text-[var(--text-muted)] tabular-nums">
            © {new Date().getFullYear()} BeeE
          </span>
        </div>
      </div>
    </footer>
  );
}
