"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, CheckCircle2, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại");
        return;
      }

      if (data.user.mustChangePassword) {
        router.push("/change-password");
      } else {
        router.push(data.user.role === "TEACHER" ? "/teacher" : "/student");
      }
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8fbff] px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-sky-200 bg-white shadow-sm md:grid-cols-12">
        {/* Left Info Panel */}
        <div className="hidden flex-col justify-between bg-sky-600 p-8 text-white md:col-span-5 md:flex">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-xl font-bold"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
                <BookOpen className="h-5 w-5" />
              </span>
              BeeE
            </Link>
            <h2 className="mt-8 text-2xl font-bold leading-snug">
              Cổng học tập và kiểm tra Tiếng Anh
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-sky-100">
              Đăng nhập bằng tài khoản được giáo viên cấp để vào chuyên mục và làm bài kiểm tra.
            </p>
          </div>

          <ul className="space-y-3 text-xs text-sky-50">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              6 chuyên mục học tập và kho Từ vựng chung
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Phòng thi tính giờ, tự lưu nháp và chống chuyển tab
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Định vị bằng chứng, lưu từ mới và sổ lỗi sai
            </li>
          </ul>
        </div>

        {/* Right Login Form */}
        <div className="p-8 md:col-span-7">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 text-lg font-bold text-slate-900 md:hidden"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
              <BookOpen className="h-4 w-4" />
            </span>
            BeeE
          </Link>

          <h1 className="text-2xl font-bold text-slate-900">Đăng nhập</h1>
          <p className="mt-1 text-sm text-slate-600">
            Nhập email và mật khẩu để tiếp tục.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@eduassign.local"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full py-2.5">
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-sky-100 bg-sky-50/60 p-4 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              Tài khoản mẫu (mật khẩu: 123456):
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEmail("teacher@eduassign.local");
                  setPassword("123456");
                }}
              >
                Giáo viên
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEmail("student.ielts@eduassign.local");
                  setPassword("123456");
                }}
              >
                Học sinh IELTS
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEmail("student.sat@eduassign.local");
                  setPassword("123456");
                }}
              >
                Học sinh SAT
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
