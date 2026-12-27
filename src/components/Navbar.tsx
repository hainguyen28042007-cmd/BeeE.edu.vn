"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Home,
  LayoutDashboard,
  LogOut,
  User as UserIcon,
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
    <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-surface)]">
      {/* Tier 1: Brand & Account Strip */}
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href={homeHref}
          className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white">
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
              BeeE
            </span>
            <span className="hidden text-[12px] text-[var(--text-secondary)] sm:block">
              Hệ thống học tập & kiểm tra Tiếng Anh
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
            <div className="hidden items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-[14px] md:flex">
              <UserIcon className="h-4 w-4 text-[var(--color-primary)]" />
              <span className="font-medium text-[var(--text-primary)]">
                {user.name}
              </span>
              <Badge variant={user.role === "TEACHER" ? "solid" : "success"}>
                {user.role === "TEACHER" ? "Giáo viên" : "Học sinh"}
              </Badge>
            </div>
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

      {/* Tier 2: Deep Academic Blue Horizontal Subject Bar (inspired by ieltsonlinetests.com/vi) */}
      <nav
        aria-label="Chuyên mục học tập"
        className="w-full bg-[var(--color-primary)] text-white"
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
              const targetHref =
                user?.role === "TEACHER"
                  ? "/teacher"
                  : user?.role === "STUDENT"
                    ? `/student/subjects/${sub.slug}`
                    : "/login";
              const isActive = pathname === `/student/subjects/${sub.slug}`;

              return (
                <Link
                  key={sub.slug}
                  href={targetHref}
                  className={cn(
                    "flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                    sub.featured
                      ? "bg-[var(--color-accent)] text-white hover:opacity-95"
                      : isActive
                        ? "bg-[var(--color-primary-hover)] text-white"
                        : "text-white/95 hover:bg-[var(--color-primary-hover)]"
                  )}
                >
                  <span>{sub.label}</span>
                  {sub.featured && (
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-accent)]">
                      Mở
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
