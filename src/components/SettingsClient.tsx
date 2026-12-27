"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  KeyRound,
  Palette,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SettingsClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    role: string;
  };
  assignedSubjects: { id: string; name: string }[];
  assignedCourses: { id: string; title: string; subjectName: string }[];
}

export default function SettingsClient({
  user,
  assignedSubjects,
  assignedCourses,
}: SettingsClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const initials = (name || user.email)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "err", text: data.error || "Không thể cập nhật tên" });
        return;
      }
      setName(data.user.name);
      setProfileMsg({ type: "ok", text: "Đã lưu thay đổi hồ sơ!" });
      router.refresh();
    } catch {
      setProfileMsg({ type: "err", text: "Lỗi kết nối. Vui lòng thử lại." });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setUploadingAvatar(true);
    setProfileMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "err", text: data.error || "Không thể tải ảnh lên" });
        return;
      }
      setAvatarUrl(data.user.avatarUrl);
      setProfileMsg({ type: "ok", text: "Đã cập nhật ảnh đại diện!" });
      router.refresh();
    } catch {
      setProfileMsg({ type: "err", text: "Lỗi tải ảnh. Vui lòng thử lại." });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setUploadingAvatar(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: null }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "err", text: data.error || "Không thể gỡ ảnh đại diện" });
        return;
      }
      setAvatarUrl(null);
      setProfileMsg({ type: "ok", text: "Đã gỡ ảnh đại diện." });
      router.refresh();
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "err", text: "Mật khẩu xác nhận không khớp" });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordMsg({ type: "err", text: data.error || "Không thể đổi mật khẩu" });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg({ type: "ok", text: "Đã đổi mật khẩu thành công!" });
    } catch {
      setPasswordMsg({ type: "err", text: "Lỗi kết nối. Vui lòng thử lại." });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="border-b border-[var(--border-default)] pb-5">
        <h1 className="text-[26px] font-bold tracking-tight text-[var(--text-primary)]">
          Cài đặt tài khoản
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Tùy chỉnh tên hiển thị, ảnh đại diện, mật khẩu và giao diện học tập của bạn.
        </p>
      </div>

      {/* Profile Card */}
      <section className="academic-card p-6">
        <div className="mb-5 flex items-center gap-2">
          <UserIcon className="h-5 w-5 text-[var(--color-primary)]" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Hồ sơ cá nhân
          </h2>
        </div>

        {/* Avatar Row */}
        <div className="mb-6 flex flex-col items-start gap-4 border-b border-[var(--border-default)] pb-6 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#FACC15] bg-[var(--color-primary-soft)]">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xl font-bold text-[var(--text-primary)]">
                {initials || "B"}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <Button
                type="button"
                size="sm"
                variant="default"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-4 w-4" />
                {uploadingAvatar ? "Đang tải..." : "Đổi ảnh đại diện"}
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploadingAvatar}
                  onClick={handleRemoveAvatar}
                >
                  <Trash2 className="h-4 w-4" />
                  Gỡ ảnh
                </Button>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Hỗ trợ JPG, PNG, WebP hoặc GIF. Dung lượng tối đa 2 MB.
            </p>
          </div>
        </div>

        {/* Name Form */}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Tên hiển thị
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Email đăng nhập
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-secondary)]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span className="text-[var(--text-secondary)]">Vai trò:</span>
            <Badge variant={user.role === "TEACHER" ? "solid" : "success"}>
              {user.role === "TEACHER" ? "Giáo viên" : "Học sinh"}
            </Badge>
          </div>

          {profileMsg && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                profileMsg.type === "ok"
                  ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                  : "border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={savingProfile}>
              <Check className="h-4 w-4" />
              {savingProfile ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
        </form>
      </section>

      {/* Theme Card */}
      <section className="academic-card flex items-center justify-between gap-4 p-6">
        <div className="flex items-start gap-3">
          <Palette className="mt-0.5 h-5 w-5 text-[var(--color-primary)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Giao diện sáng / tối
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Tùy chỉnh chế độ hiển thị phù hợp khi đọc bài và làm đề lâu.
            </p>
          </div>
        </div>
        <ThemeToggle />
      </section>

      {/* Password Card */}
      <section className="academic-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[var(--color-primary)]" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Đổi mật khẩu
          </h2>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Mật khẩu hiện tại
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Nhập lại mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          {passwordMsg && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                passwordMsg.type === "ok"
                  ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                  : "border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
              }`}
            >
              {passwordMsg.text}
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" variant="outline" disabled={savingPassword}>
              <KeyRound className="h-4 w-4" />
              {savingPassword ? "Đang đổi..." : "Cập nhật mật khẩu"}
            </Button>
          </div>
        </form>
      </section>

      {/* Access Summary for Students */}
      {user.role === "STUDENT" && (
        <section className="academic-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--color-primary)]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Quyền truy cập học tập
            </h2>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Chuyên mục được phân công
              </p>
              <div className="flex flex-wrap gap-2">
                {assignedSubjects.length > 0 ? (
                  assignedSubjects.map((s) => (
                    <Badge key={s.id} variant="success">
                      {s.name}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">
                    Chưa được phân công chuyên mục riêng (mục Từ vựng chung luôn mở).
                  </span>
                )}
              </div>
            </div>

            {assignedCourses.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Khóa học được mở riêng
                </p>
                <div className="flex flex-wrap gap-2">
                  {assignedCourses.map((c) => (
                    <Badge key={c.id} variant="default">
                      {c.subjectName}: {c.title}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
