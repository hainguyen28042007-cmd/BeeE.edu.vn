"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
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
import TeacherAnalyticsPanel from "@/components/TeacherAnalyticsPanel";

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
  avatarUrl?: string | null;
  isActive?: boolean;
  assignedSubjects: { subjectId: string; subject: { id: string; name: string; slug: string } }[];
  assignedCourses?: { courseId: string; course: { id: string; title: string; subjectId: string } }[];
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
  const [activeTab, setActiveTab] = useState<"courses" | "students" | "classes" | "analytics">("courses");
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

  // Assign courses modal
  const [courseTarget, setCourseTarget] = useState<Student | null>(null);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [savingCourses, setSavingCourses] = useState(false);

  // Delete student modal
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState(false);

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

  function openCourseModal(student: Student) {
    setCourseTarget(student);
    setSelectedCourseIds(
      (student.assignedCourses ?? []).map((ac) => ac.courseId)
    );
  }

  function toggleCourseDraft(courseId: string) {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  }

  async function handleSaveCourses(e: React.FormEvent) {
    e.preventDefault();
    if (!courseTarget) return;
    setSavingCourses(true);
    try {
      const res = await fetch(`/api/students/${courseTarget.id}/courses`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseIds: selectedCourseIds }),
      });
      const data = await res.json();
      if (res.ok) {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === courseTarget.id
              ? { ...s, assignedCourses: data.student.assignedCourses }
              : s
          )
        );
        setCourseTarget(null);
        setFeedbackMsg(
          selectedCourseIds.length > 0
            ? `Đã phân công ${selectedCourseIds.length} khóa học cho ${courseTarget.name}. Các khóa còn lại trong chuyên mục đã được khóa.`
            : `Đã xóa giới hạn khóa học lẻ cho ${courseTarget.name} (áp dụng theo chuyên mục đã phân công).`
        );
      } else {
        alert(data.error || "Không thể lưu phân công khóa học");
      }
    } finally {
      setSavingCourses(false);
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

  async function handleConfirmDeleteStudent() {
    if (!deleteTarget) return;
    setDeletingStudent(true);
    try {
      const res = await fetch(`/api/students/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setStudents((prev) => prev.filter((item) => item.id !== deleteTarget.id));
        setFeedbackMsg(`Đã xóa tài khoản học sinh "${deleteTarget.name}"`);
        setDeleteTarget(null);
      } else {
        alert(data.error || "Không thể xóa tài khoản học sinh");
      }
    } finally {
      setDeletingStudent(false);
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
          <button
            onClick={() => setActiveTab("analytics")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "analytics"
                ? "bg-[var(--color-primary)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Phân tích & Điểm yếu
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

      {activeTab === "analytics" ? (
        <TeacherAnalyticsPanel />
      ) : activeTab === "classes" ? (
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
                          <div className="flex items-center gap-3">
                            {st.avatarUrl ? (
                              <img
                                src={st.avatarUrl}
                                alt={st.name}
                                className="h-8 w-8 shrink-0 rounded-full border border-[#FACC15] object-cover"
                              />
                            ) : (
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#FACC15] bg-[var(--color-primary-soft)] text-xs font-bold text-[var(--text-primary)]">
                                {(st.name || st.email).trim().charAt(0).toUpperCase()}
                              </span>
                            )}
                            <div>
                              <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                                <span>{st.name}</span>
                                {st.isActive === false && (
                                  <span className="rounded-full bg-[var(--status-wrong-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-wrong-text)]">
                                    Đã khóa
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[var(--text-secondary)]">{st.email}</div>
                            </div>
                          </div>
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
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              onClick={() => openCourseModal(st)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                (st.assignedCourses?.length ?? 0) > 0
                                  ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                                  : "border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                              }`}
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              Khóa học
                              {(st.assignedCourses?.length ?? 0) > 0
                                ? ` (${st.assignedCourses?.length})`
                                : ""}
                            </button>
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
                            <button
                              onClick={() => setDeleteTarget(st)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 py-1.5 text-xs font-medium text-[var(--status-wrong-text)] transition hover:border-[var(--status-wrong-border)] hover:bg-[var(--status-wrong-bg)]"
                              title="Xóa tài khoản học sinh"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Xóa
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

      {/* Assign Courses Modal */}
      {courseTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl bg-[var(--bg-surface)] p-6 shadow-xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Phân công khóa học riêng cho học sinh
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Học sinh: <strong>{courseTarget.name}</strong> ({courseTarget.email})
            </p>
            <div className="mt-3 rounded-lg border-l-4 border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-3 text-xs text-[var(--text-secondary)]">
              Chọn khóa học muốn mở cho học sinh. Khi bạn tích ít nhất 1 khóa trong một chuyên mục, <strong>các khóa còn lại của chuyên mục đó sẽ tự động bị khóa</strong>. (Mục <em>Từ vựng chung</em> luôn mở.)
            </div>

            <form onSubmit={handleSaveCourses} className="mt-4 space-y-4">
              {coreSubjects.map((sub) => {
                const subCourses = courses.filter((c) => c.subjectId === sub.id);
                if (subCourses.length === 0) return null;
                return (
                  <div key={sub.id} className="rounded-xl border border-[var(--border-default)] p-3.5">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {sub.name}
                    </p>
                    <div className="space-y-2">
                      {subCourses.map((c) => {
                        const checked = selectedCourseIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCourseDraft(c.id)}
                              className="h-4 w-4 accent-[var(--color-primary)]"
                            />
                            <span className="font-medium">{c.title}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {courses.filter((c) => coreSubjects.some((s) => s.id === c.subjectId)).length === 0 && (
                <p className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-sm text-[var(--text-secondary)]">
                  Chưa có khóa học nào trong 5 chuyên mục chính. Hãy tạo khóa học ở tab <strong>Chuyên mục &amp; Khóa học</strong> trước.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedCourseIds([])}
                  className="text-xs font-medium text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
                >
                  Bỏ chọn tất cả
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCourseTarget(null)}
                    className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-page)]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={savingCourses}
                    className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
                  >
                    {savingCourses ? "Đang lưu..." : "Lưu phân công"}
                  </button>
                </div>
              </div>
            </form>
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

      {/* Delete Student Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-xl">
            <h3 className="text-base font-bold text-[var(--status-wrong-text)]">
              Xác nhận xóa tài khoản học sinh
            </h3>
            <p className="mt-2 text-sm text-[var(--text-primary)]">
              Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản{" "}
              <strong>{deleteTarget.name}</strong> ({deleteTarget.email})?
            </p>
            <div className="mt-3 rounded-lg border border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] p-3 text-xs text-[var(--status-wrong-text)]">
              Hành động này không thể hoàn tác. Toàn bộ lịch sử làm bài (
              <strong>{deleteTarget._count.testAttempts}</strong> bài), sổ từ vựng,
              sổ lỗi sai, tiến độ flashcard và phân công của học sinh sẽ bị xóa sạch.
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deletingStudent}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-page)] disabled:opacity-60"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deletingStudent}
                onClick={handleConfirmDeleteStudent}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                {deletingStudent ? "Đang xóa..." : "Xóa vĩnh viễn"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
