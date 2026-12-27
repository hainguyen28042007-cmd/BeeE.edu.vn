"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  KeyRound,
  Layers,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import TeacherClassesPanel from "@/components/TeacherClassesPanel";

interface Subject {
  id: string;
  slug: string;
  name: string;
  description: string;
  isPublic: boolean;
  _count: { courses: number };
}

interface Student {
  id: string;
  name: string;
  email: string;
  isActive?: boolean;
  assignedSubjects: { subjectId: string; subject: { id: string; name: string; slug: string } }[];
  _count: { testAttempts: number };
}

interface Course {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  _count: { materials: number; flashcards: number; tests: number };
}

interface Props {
  initialSubjects: Subject[];
  initialStudents: Student[];
  initialCourses: Course[];
  allTests?: { id: string; title: string; subjectName: string }[];
}

export default function TeacherDashboardClient({
  initialSubjects,
  initialStudents,
  initialCourses,
  allTests = [],
}: Props) {
  const [activeTab, setActiveTab] = useState<"courses" | "students" | "classes">("courses");
  const [subjects] = useState<Subject[]>(initialSubjects);
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [courses, setCourses] = useState<Course[]>(initialCourses);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    initialSubjects[0]?.id ?? ""
  );

  // Create course state
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Create student state
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentPassword, setStudentPassword] = useState("123456");
  const [studentSubjects, setStudentSubjects] = useState<string[]>([]);
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<{ id: string; name: string } | null>(null);
  const [newPassword, setNewPassword] = useState("123456");

  const coreSubjects = subjects.filter((s) => !s.isPublic);
  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);
  const filteredCourses = courses.filter((c) => c.subjectId === selectedSubjectId);

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSubjectId || !courseTitle.trim()) return;
    setCreatingCourse(true);
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: selectedSubjectId,
          title: courseTitle,
          description: courseDesc,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCourses((prev) => [
          ...prev,
          { ...data.course, _count: { materials: 0, flashcards: 0, tests: 0 } },
        ]);
        setCourseTitle("");
        setCourseDesc("");
      } else {
        alert(data.error || "Lỗi tạo khóa học");
      }
    } finally {
      setCreatingCourse(false);
    }
  }

  async function handleDeleteCourse(courseId: string) {
    if (!confirm("Xóa khóa học này sẽ xóa toàn bộ tài liệu và bài kiểm tra bên trong. Tiếp tục?")) {
      return;
    }
    const res = await fetch(`/api/courses/${courseId}`, { method: "DELETE" });
    if (res.ok) {
      setCourses((prev) => prev.filter((c) => c.id !== courseId));
    }
  }

  async function handleCreateStudent(e: React.FormEvent) {
    e.preventDefault();
    setCreatingStudent(true);
    setFeedbackMsg("");
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: studentName,
          email: studentEmail,
          password: studentPassword,
          subjectIds: studentSubjects,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStudents((prev) => [
          { ...data.student, _count: { testAttempts: 0 } },
          ...prev,
        ]);
        setStudentName("");
        setStudentEmail("");
        setStudentPassword("123456");
        setStudentSubjects([]);
        setFeedbackMsg("Đã tạo tài khoản học sinh thành công!");
      } else {
        alert(data.error || "Lỗi tạo học sinh");
      }
    } finally {
      setCreatingStudent(false);
    }
  }

  async function toggleStudentSubject(student: Student, subjectId: string) {
    const currentIds = student.assignedSubjects.map((a) => a.subjectId);
    const nextIds = currentIds.includes(subjectId)
      ? currentIds.filter((id) => id !== subjectId)
      : [...currentIds, subjectId];

    const res = await fetch(`/api/students/${student.id}/subjects`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subjectIds: nextIds }),
    });
    const data = await res.json();
    if (res.ok) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === student.id
            ? { ...s, assignedSubjects: data.student.assignedSubjects }
            : s
        )
      );
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    const res = await fetch(`/api/students/${resetTarget.id}/reset-password`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    if (res.ok) {
      setFeedbackMsg(`Đã đặt lại mật khẩu cho ${resetTarget.name}`);
      setResetTarget(null);
      setNewPassword("123456");
    } else {
      const data = await res.json();
      alert(data.error || "Lỗi đặt lại mật khẩu");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Bảng điều khiển Giáo viên
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Quản lý 6 chuyên mục, khóa học, bài kiểm tra và phân quyền học sinh.
          </p>
        </div>

        <div className="flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1 shadow-xs">
          <button
            onClick={() => setActiveTab("courses")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "courses"
                ? "bg-[var(--color-primary)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <Layers className="h-4 w-4" />
            Chuyên mục & Khóa học
          </button>
          <button
            onClick={() => setActiveTab("students")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "students"
                ? "bg-[var(--color-primary)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <Users className="h-4 w-4" />
            Học sinh & Phân công ({students.length})
          </button>
          <button
            onClick={() => setActiveTab("classes")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "classes"
                ? "bg-[var(--color-primary)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Lớp học & Giao bài
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="flex items-center justify-between rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-4 py-3 text-sm text-[var(--status-correct-text)]">
          <span>{feedbackMsg}</span>
          <button
            onClick={() => setFeedbackMsg("")}
            className="text-xs font-semibold underline"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Teacher KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="academic-card p-4">
          <p className="text-[12px] text-[var(--text-secondary)]">Chuyên mục</p>
          <p className="mt-0.5 font-mono text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
            {subjects.length}
          </p>
        </div>
        <div className="academic-card p-4">
          <p className="text-[12px] text-[var(--text-secondary)]">Khóa học</p>
          <p className="mt-0.5 font-mono text-[20px] font-bold text-[var(--color-primary)] tabular-nums">
            {courses.length}
          </p>
        </div>
        <div className="academic-card p-4">
          <p className="text-[12px] text-[var(--text-secondary)]">Học sinh</p>
          <p className="mt-0.5 font-mono text-[20px] font-bold text-[var(--status-correct-text)] tabular-nums">
            {students.length}
          </p>
        </div>
        <div className="academic-card p-4">
          <p className="text-[12px] text-[var(--text-secondary)]">Đề kiểm tra</p>
          <p className="mt-0.5 font-mono text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
            {allTests.length}
          </p>
        </div>
      </div>

      {activeTab === "classes" ? (
        <TeacherClassesPanel
          students={students.map((s) => ({
            id: s.id,
            name: s.name,
            email: s.email,
          }))}
          tests={allTests}
        />
      ) : activeTab === "courses" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Subject Sidebar */}
          <div className="space-y-2 lg:col-span-4">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              6 Chuyên mục chính
            </h2>
            {subjects.map((sub) => {
              const count = courses.filter((c) => c.subjectId === sub.id).length;
              const active = sub.id === selectedSubjectId;
              return (
                <button
                  key={sub.id}
                  onClick={() => setSelectedSubjectId(sub.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                    active
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] ring-1 ring-[var(--color-primary)]"
                      : "border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                      <span>{sub.name}</span>
                      {sub.isPublic && (
                        <span className="rounded-full bg-[var(--status-correct-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-correct-text)]">
                          Dùng chung
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                      {sub.description}
                    </p>
                  </div>
                  <span className="ml-2 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]">
                    {count} khóa
                  </span>
                </button>
              );
            })}
          </div>

          {/* Courses inside Selected Subject */}
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Thêm khóa học mới vào{" "}
                <span className="text-[var(--color-primary)]">{activeSubject?.name}</span>
              </h2>
              <form onSubmit={handleCreateCourse} className="mt-4 space-y-3">
                <input
                  type="text"
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="Tên khóa học (VD: IELTS Reading Target 7.0)"
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
                <textarea
                  rows={2}
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  placeholder="Mô tả ngắn về khóa học..."
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
                <button
                  type="submit"
                  disabled={creatingCourse}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {creatingCourse ? "Đang tạo..." : "Tạo khóa học"}
                </button>
              </form>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Danh sách khóa học ({filteredCourses.length})
              </h3>
              {filteredCourses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
                  Chưa có khóa học nào trong chuyên mục này.
                </div>
              ) : (
                filteredCourses.map((course) => (
                  <div
                    key={course.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <h4 className="font-semibold text-[var(--text-primary)]">
                        {course.title}
                      </h4>
                      {course.description && (
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">
                          {course.description}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-1">
                          {course._count.materials} tài liệu
                        </span>
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-1">
                          {course._count.flashcards} flashcard
                        </span>
                        <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-1 font-medium text-[var(--color-primary)]">
                          {course._count.tests} bài kiểm tra
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/teacher/courses/${course.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-hover)]"
                      >
                        <BookOpen className="h-4 w-4" />
                        Quản lý
                      </Link>
                      <button
                        onClick={() => handleDeleteCourse(course.id)}
                        className="rounded-xl border border-[var(--border-default)] p-2 text-[var(--text-secondary)] transition hover:border-[var(--status-wrong-border)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                        title="Xóa khóa học"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Create Student Form */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-xs">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
              <UserPlus className="h-5 w-5 text-[var(--color-primary)]" />
              Cấp tài khoản học sinh mới
            </h2>
            <form onSubmit={handleCreateStudent} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Họ và tên học sinh"
                  className="rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
                <input
                  type="email"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="Email đăng nhập"
                  className="rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
                <input
                  type="text"
                  required
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  placeholder="Mật khẩu ban đầu"
                  className="rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                  Phân công chuyên mục được học & làm bài (Từ vựng chung luôn mở):
                </p>
                <div className="flex flex-wrap gap-2">
                  {coreSubjects.map((sub) => {
                    const checked = studentSubjects.includes(sub.id);
                    return (
                      <button
                        type="button"
                        key={sub.id}
                        onClick={() =>
                          setStudentSubjects((prev) =>
                            checked
                              ? prev.filter((id) => id !== sub.id)
                              : [...prev, sub.id]
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                          checked
                            ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                            : "border-[var(--border-default)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                        {sub.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingStudent}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {creatingStudent ? "Đang tạo..." : "Cấp tài khoản"}
              </button>
            </form>
          </div>

          {/* Students Table */}
          <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-default)] bg-[var(--bg-page)] text-xs font-semibold uppercase text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3.5">Học sinh</th>
                    <th className="px-4 py-3.5">Phân công chuyên mục (Click để bật/tắt)</th>
                    <th className="px-4 py-3.5 text-center">Bài đã làm</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {students.map((st) => {
                    const assignedIds = new Set(
                      st.assignedSubjects.map((a) => a.subjectId)
                    );
                    return (
                      <tr key={st.id} className="hover:bg-[var(--bg-subtle)]">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                            <span>{st.name}</span>
                            {st.isActive === false && (
                              <span className="rounded-full bg-[var(--status-wrong-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-wrong-text)]">
                                Đã khóa
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--text-secondary)]">{st.email}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {coreSubjects.map((sub) => {
                              const active = assignedIds.has(sub.id);
                              return (
                                <button
                                  key={sub.id}
                                  onClick={() => toggleStudentSubject(st, sub.id)}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                                    active
                                      ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                                      : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]"
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                  {sub.name}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center font-medium text-[var(--text-primary)]">
                          {st._count.testAttempts}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={async () => {
                                const nextActive = st.isActive === false;
                                const res = await fetch(
                                  `/api/students/${st.id}/status`,
                                  {
                                    method: "PATCH",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      isActive: nextActive,
                                    }),
                                  }
                                );
                                if (res.ok) {
                                  setStudents((prev) =>
                                    prev.map((item) =>
                                      item.id === st.id
                                        ? { ...item, isActive: nextActive }
                                        : item
                                    )
                                  );
                                }
                              }}
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                st.isActive === false
                                  ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)] hover:bg-[var(--status-correct-bg)]"
                                  : "border-[var(--color-accent)] bg-[var(--status-flagged)] text-[var(--color-accent)] hover:bg-[var(--status-flagged)]"
                              }`}
                            >
                              {st.isActive === false ? "Mở khóa" : "Khóa TK"}
                            </button>
                            <button
                              onClick={() =>
                                setResetTarget({ id: st.id, name: st.name })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              Đổi MK
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-[var(--bg-surface)] p-6 shadow-xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Đặt lại mật khẩu
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Học sinh: <strong>{resetTarget.name}</strong>
            </p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <input
                type="text"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-page)]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                >
                  Lưu mật khẩu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
