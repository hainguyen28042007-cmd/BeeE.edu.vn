import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t-2 border-[var(--border-default)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 py-8 text-[13px] text-[var(--text-secondary)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <img
            src="/beee-logo.png"
            alt="BeeE Logo"
            className="h-8 w-8 rounded-[5px] border-2 border-[#1A1814] bg-white object-cover shadow-[2px_2px_0px_#FFD23F]"
          />
          <span className="font-pixel text-[14px] font-bold text-[var(--text-primary)]">BeeE</span>
          <span className="font-mono text-[12px] text-[var(--text-muted)]">
            — Chance favors the prepared mind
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
