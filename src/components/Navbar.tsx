"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  LayoutDashboard,
  LogOut,
  Settings,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ThemeToggle from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

interface NavbarProps {
  user: {
    name: string;
    email: string;
    role: string;
    avatarUrl?: string | null;
  } | null;
}

const NAV_SUBJECTS = [
  { slug: "sat", label: "SAT" },
  { slug: "ielts", label: "IELTS" },
  { slug: "tieng-anh-co-ban", label: "Tiếng Anh cơ bản" },
  { slug: "tieng-anh-cambridge", label: "Cambridge" },
  { slug: "tieng-anh-hsg", label: "Tiếng Anh HSG" },
  { slug: "tu-vung-chung", label: "Từ vựng chung", featured: true },
];

export default function Navbar({ user }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const homeHref = user
    ? user.role === "TEACHER"
      ? "/teacher"
      : "/student"
    : "/";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[var(--border-default)] bg-[var(--bg-surface)]">
      {/* Tier 1: Brand & Account Strip */}
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href={homeHref}
          className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        >
          <img
            src="/beee-logo.png"
            alt="BeeE Logo"
            className="h-11 w-11 rounded-[6px] border-2 border-[#1A1814] bg-white object-cover shadow-[3px_3px_0px_#FFD23F]"
          />
          <div className="leading-tight">
            <span className="font-pixel block text-[19px] font-bold tracking-wider text-[var(--text-primary)]">
              BeeE
            </span>
            <span className="hidden text-[11px] font-medium text-[var(--text-secondary)] sm:block">
              Chance favors the prepared mind
            </span>
          </div>
        </Link>

        {user ? (
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href={homeHref}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "hidden sm:inline-flex"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              Bảng điều khiển
            </Link>
            <Link
              href="/settings"
              title="Cài đặt tài khoản"
              className={cn(
                "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[14px] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--bg-subtle)]",
                pathname === "/settings"
                  ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                  : "border-[var(--border-default)] bg-[var(--bg-subtle)]"
              )}
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-6 w-6 rounded-full border border-[#FACC15] object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#FACC15] bg-[var(--color-primary-soft)] text-[11px] font-bold text-[var(--text-primary)]">
                  {(user.name || user.email).trim().charAt(0).toUpperCase()}
                </span>
              )}
              <span className="hidden max-w-[140px] truncate font-medium text-[var(--text-primary)] md:inline">
                {user.name}
              </span>
              <Badge
                variant={user.role === "TEACHER" ? "solid" : "success"}
                className="hidden md:inline-flex"
              >
                {user.role === "TEACHER" ? "Giáo viên" : "Học sinh"}
              </Badge>
              <Settings className="h-4 w-4 text-[var(--text-secondary)]" />
            </Link>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link href="/login" className={buttonVariants({ size: "default" })}>
              Đăng nhập
            </Link>
          </div>
        )}
      </div>

      {/* Tier 2: BeeE Black Horizontal Subject Bar with Honey Yellow Accent */}
      <nav
        aria-label="Chuyên mục học tập"
        className="w-full border-b-[3px] border-[#FFD23F] bg-[#1A1814] text-white"
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between overflow-x-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center">
            <Link
              href={homeHref}
              aria-label="Trang chủ"
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                (pathname === "/" ||
                  pathname === "/student" ||
                  pathname === "/teacher") &&
                  "bg-[var(--color-primary-hover)]"
              )}
            >
              <Home className="h-4 w-4" />
            </Link>

            {NAV_SUBJECTS.map((sub) => {
              const targetHref = `/subjects/${sub.slug}`;
              const isActive =
                pathname === `/subjects/${sub.slug}` ||
                pathname === `/student/subjects/${sub.slug}`;

              return (
                <Link
                  key={sub.slug}
                  href={targetHref}
                  className={cn(
                    "relative flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap px-4 text-[14px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                    sub.featured
                      ? "bg-[#FFD23F] text-[#1A1814] hover:bg-[#FFE066]"
                      : isActive
                        ? "bg-[#FFD23F]/20 text-[#FFD23F] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-[#FFD23F]"
                        : "text-white/90 hover:bg-white/10 hover:text-[#FFD23F]"
                  )}
                >
                  <span>{sub.label}</span>
                  {sub.featured && (
                    <span className="font-pixel rounded-[3px] bg-[#1A1814] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FFD23F]">
                      OPEN
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {user?.role === "STUDENT" && (
            <div className="hidden shrink-0 items-center md:flex">
              <Link
                href="/student/mistakes"
                className={cn(
                  "flex h-12 items-center px-3.5 text-[13px] font-medium text-white/90 transition-colors hover:bg-[var(--color-primary-hover)] hover:text-white",
                  pathname === "/student/mistakes" &&
                    "bg-[var(--color-primary-hover)] text-white"
                )}
              >
                Sổ lỗi sai
              </Link>
              <Link
                href="/student/vocabulary"
                className={cn(
                  "flex h-12 items-center px-3.5 text-[13px] font-medium text-white/90 transition-colors hover:bg-[var(--color-primary-hover)] hover:text-white",
                  pathname === "/student/vocabulary" &&
                    "bg-[var(--color-primary-hover)] text-white"
                )}
              >
                Sổ từ vựng
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
