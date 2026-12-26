"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, LayoutDashboard, LogOut, User as UserIcon } from "lucide-react";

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
    <header className="sticky top-0 z-30 border-b border-sky-100 bg-white/95 shadow-xs backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href={
            user
              ? user.role === "TEACHER"
                ? "/teacher"
                : "/student"
              : "/"
          }
          className="flex items-center gap-2.5 font-bold text-slate-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-600 text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="text-lg tracking-tight">
            Edu<span className="text-sky-600">Assign</span>
          </span>
        </Link>

        {user ? (
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href={user.role === "TEACHER" ? "/teacher" : "/student"}
              className="hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-sky-50 hover:text-sky-700 sm:inline-flex"
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
            <div className="hidden items-center gap-2 rounded-full border border-sky-100 bg-sky-50/70 px-3 py-1.5 text-sm sm:flex">
              <UserIcon className="h-4 w-4 text-sky-600" />
              <span className="font-medium text-slate-800">{user.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  user.role === "TEACHER"
                    ? "bg-sky-600 text-white"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {user.role === "TEACHER" ? "Giáo viên" : "Học sinh"}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
            >
              <LogOut className="h-4 w-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            Đăng nhập
          </Link>
        )}
      </div>
    </header>
  );
}
