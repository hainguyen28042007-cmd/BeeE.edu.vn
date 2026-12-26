"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Lock, Mail } from "lucide-react";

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

      router.push(data.user.role === "TEACHER" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Link
        href="/"
        className="mb-8 flex items-center gap-2.5 text-2xl font-bold text-slate-900"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
          <BookOpen className="h-6 w-6" />
        </span>
        EduAssign
      </Link>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Đăng nhập tài khoản</h1>
        <p className="mt-1 text-sm text-slate-500">
          Sử dụng tài khoản được giáo viên cấp để truy cập khóa học và bài kiểm tra.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@eduassign.local"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        <div className="mt-6 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
          <p className="font-semibold text-slate-700">Tài khoản mẫu (mật khẩu: 123456):</p>
          <ul className="mt-1.5 space-y-1">
            <li>
              • Giáo viên:{" "}
              <button
                type="button"
                onClick={() => {
                  setEmail("teacher@eduassign.local");
                  setPassword("123456");
                }}
                className="font-medium text-indigo-600 hover:underline"
              >
                teacher@eduassign.local
              </button>
            </li>
            <li>
              • Học sinh IELTS:{" "}
              <button
                type="button"
                onClick={() => {
                  setEmail("student.ielts@eduassign.local");
                  setPassword("123456");
                }}
                className="font-medium text-indigo-600 hover:underline"
              >
                student.ielts@eduassign.local
              </button>
            </li>
            <li>
              • Học sinh SAT:{" "}
              <button
                type="button"
                onClick={() => {
                  setEmail("student.sat@eduassign.local");
                  setPassword("123456");
                }}
                className="font-medium text-indigo-600 hover:underline"
              >
                student.sat@eduassign.local
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
