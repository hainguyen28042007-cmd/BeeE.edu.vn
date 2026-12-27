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
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-12">
      <div className="academic-card grid w-full max-w-4xl overflow-hidden md:grid-cols-12">
        {/* Left Academic Navy Panel */}
        <div className="hidden flex-col justify-between bg-[var(--color-primary)] p-8 text-white md:col-span-5 md:flex">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-[18px] font-bold"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary-hover)]">
                <BookOpen className="h-5 w-5" />
              </span>
              BeeE
            </Link>
            <h2 className="mt-8 text-[24px] font-bold leading-[1.3]">
              Cổng học tập và kiểm tra Tiếng Anh
            </h2>
            <p className="mt-2 text-[15px] leading-[1.6] text-[var(--color-primary-soft)]">
              Đăng nhập bằng tài khoản được giáo viên cấp để vào chuyên mục và làm bài kiểm tra.
            </p>
          </div>

          <ul className="space-y-3 text-[13px] text-[var(--color-primary-soft)]">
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
            className="mb-6 inline-flex items-center gap-2 text-[18px] font-bold text-[var(--text-primary)] md:hidden"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white">
              <BookOpen className="h-4 w-4" />
            </span>
            BeeE
          </Link>

          <h1 className="text-[32px] font-bold leading-[1.25] text-[var(--text-primary)]">
            Đăng nhập
          </h1>
          <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
            Nhập email và mật khẩu để tiếp tục.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] px-4 py-3 text-[14px] text-[var(--status-wrong-text)]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-[14px] font-medium text-[var(--text-primary)]"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@eduassign.local"
                  className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-10 pr-3 text-[15px] text-[var(--text-primary)] outline-none transition-colors placeholder:text-[var(--text-muted)] focus-visible:border-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-[14px] font-medium text-[var(--text-primary)]"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-10 pr-3 text-[15px] text-[var(--text-primary)] outline-none transition-colors placeholder:text-[var(--text-muted)] focus-visible:border-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </Button>
          </form>

          <div className="mt-6 rounded-lg border-l-4 border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-4 text-[13px] text-[var(--text-secondary)]">
            <p className="font-semibold text-[var(--text-primary)]">
              Tài khoản mẫu (mật khẩu: 123456):
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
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
                variant="secondary"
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
                variant="secondary"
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
