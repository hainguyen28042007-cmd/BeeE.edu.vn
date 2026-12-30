"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound } from "lucide-react";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể đổi mật khẩu");
        return;
      }

      router.push(data.role === "TEACHER" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setError("Lỗi kết nối máy chủ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-12">
      <div className="academic-card w-full max-w-md overflow-hidden">
        <div className="border-b-4 border-[#FACC15] bg-[#18181B] px-8 py-6 text-white">
          <Link href="/" className="inline-flex items-center gap-3">
            <img
              src="/beee-logo.png"
              alt="BeeE Logo"
              className="h-10 w-10 rounded-xl border-2 border-[#FACC15] bg-white object-cover"
            />
            <div className="leading-tight">
              <span className="block text-lg font-bold">BeeE</span>
              <span className="block text-[11px] text-stone-300">
                Chance favors the prepared mind
              </span>
            </div>
          </Link>
        </div>

        <div className="p-8">
          <div className="flex items-center gap-2 text-[var(--color-primary)]">
            <KeyRound className="h-5 w-5" />
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Đổi mật khẩu
            </h1>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Vui lòng đổi mật khẩu mới để bảo mật tài khoản của bạn.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] px-4 py-3 text-sm text-[var(--status-wrong-text)]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-sm">
            <div>
              <label className="mb-1.5 block font-medium text-[var(--text-primary)]">
                Mật khẩu hiện tại
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-medium text-[var(--text-primary)]">
                Mật khẩu mới (tối thiểu 6 ký tự)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-medium text-[var(--text-primary)]">
                Nhập lại mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[var(--color-primary)] py-2.5 font-semibold text-white transition hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
            >
              {loading ? "Đang lưu..." : "Cập nhật mật khẩu"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
