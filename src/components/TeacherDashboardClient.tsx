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
}

export default function TeacherDashboardClient({
  initialSubjects,
  initialStudents,
  initialCourses,
}: Props) {
  const [activeTab, setActiveTab] = useState<"courses" | "students">("courses");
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
          <h1 className="text-2xl font-bold text-slate-900">
            Bảng điều khiển Giáo viên
          </h1>
          <p className="text-sm text-slate-500">
            Quản lý 6 chuyên mục, khóa học, bài kiểm tra và phân quyền học sinh.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setActiveTab("courses")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "courses"
                ? "bg-sky-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Layers className="h-4 w-4" />
            Chuyên mục & Khóa học
          </button>
          <button
            onClick={() => setActiveTab("students")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "students"
                ? "bg-sky-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Users className="h-4 w-4" />
            Học sinh & Phân công ({students.length})
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{feedbackMsg}</span>
          <button
            onClick={() => setFeedbackMsg("")}
            className="text-xs font-semibold underline"
          >
            Đóng
          </button>
        </div>
      )}

      {activeTab === "courses" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Subject Sidebar */}
          <div className="space-y-2 lg:col-span-4">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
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
                      ? "border-sky-600 bg-sky-50/70 ring-1 ring-sky-600"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-slate-900">
                      <span>{sub.name}</span>
                      {sub.isPublic && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          Dùng chung
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                      {sub.description}
                    </p>
                  </div>
                  <span className="ml-2 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {count} khóa
                  </span>
                </button>
              );
            })}
          </div>

          {/* Courses inside Selected Subject */}
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Thêm khóa học mới vào{" "}
                <span className="text-sky-600">{activeSubject?.name}</span>
              </h2>
              <form onSubmit={handleCreateCourse} className="mt-4 space-y-3">
                <input
                  type="text"
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="Tên khóa học (VD: IELTS Reading Target 7.0)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-sky-500"
                />
                <textarea
                  rows={2}
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  placeholder="Mô tả ngắn về khóa học..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  disabled={creatingCourse}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {creatingCourse ? "Đang tạo..." : "Tạo khóa học"}
                </button>
              </form>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-700">
                Danh sách khóa học ({filteredCourses.length})
              </h3>
              {filteredCourses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  Chưa có khóa học nào trong chuyên mục này.
                </div>
              ) : (
                filteredCourses.map((course) => (
                  <div
                    key={course.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                  >
                    <div>
                      <h4 className="font-semibold text-slate-900">
                        {course.title}
                      </h4>
                      {course.description && (
                        <p className="mt-1 text-sm text-slate-500">
                          {course.description}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-600">
                        <span className="rounded-md bg-slate-100 px-2 py-1">
                          {course._count.materials} tài liệu
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-1">
                          {course._count.flashcards} flashcard
                        </span>
                        <span className="rounded-md bg-sky-50 px-2 py-1 font-medium text-sky-700">
                          {course._count.tests} bài kiểm tra
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/teacher/courses/${course.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
                      >
                        <BookOpen className="h-4 w-4" />
                        Quản lý
                      </Link>
                      <button
                        onClick={() => handleDeleteCourse(course.id)}
                        className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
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
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <UserPlus className="h-5 w-5 text-sky-600" />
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
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-sky-500"
                />
                <input
                  type="email"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="Email đăng nhập"
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-sky-500"
                />
                <input
                  type="text"
                  required
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  placeholder="Mật khẩu ban đầu"
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">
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
                            ? "border-sky-600 bg-sky-50 text-sky-700"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {creatingStudent ? "Đang tạo..." : "Cấp tài khoản"}
              </button>
            </form>
          </div>

          {/* Students Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Học sinh</th>
                    <th className="px-4 py-3.5">Phân công chuyên mục (Click để bật/tắt)</th>
                    <th className="px-4 py-3.5 text-center">Bài đã làm</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {students.map((st) => {
                    const assignedIds = new Set(
                      st.assignedSubjects.map((a) => a.subjectId)
                    );
                    return (
                      <tr key={st.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2 font-semibold text-slate-900">
                            <span>{st.name}</span>
                            {st.isActive === false && (
                              <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                                Đã khóa
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">{st.email}</div>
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
                                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                                      : "border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-600"
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                  {sub.name}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center font-medium text-slate-700">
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
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                              }`}
                            >
                              {st.isActive === false ? "Mở khóa" : "Khóa TK"}
                            </button>
                            <button
                              onClick={() =>
                                setResetTarget({ id: st.id, name: st.name })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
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
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Đặt lại mật khẩu
            </h3>
            <p className="mt-1 text-sm text-slate-500">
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
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-sky-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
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
