"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, LayoutDashboard, LogOut, User as UserIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavbarProps {
  user: {
    name: string;
    email: string;
    role: string;
  } | null;
}

export default function Navbar({ user }: NavbarProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href={
            user
              ? user.role === "TEACHER"
                ? "/teacher"
                : "/student"
              : "/"
          }
          className="flex items-center gap-2.5 rounded-lg font-bold text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="text-[18px] tracking-tight">BeeE</span>
        </Link>

        {user ? (
          <div className="flex items-center gap-2.5">
            <Link
              href={user.role === "TEACHER" ? "/teacher" : "/student"}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "hidden sm:inline-flex"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              Bảng điều khiển
            </Link>
            <div className="hidden items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-[14px] sm:flex">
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
          <Link href="/login" className={buttonVariants({ size: "default" })}>
            Đăng nhập
          </Link>
        )}
      </div>
    </header>
  );
}
