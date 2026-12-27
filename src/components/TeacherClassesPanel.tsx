"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, UserMinus, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface StudentOption {
  id: string;
  name: string;
  email: string;
}

interface TestOption {
  id: string;
  title: string;
  subjectName: string;
}

interface ClassItem {
  id: string;
  name: string;
  description: string;
  members: { student: StudentOption }[];
  _count: { assignments: number };
}

interface AssignmentItem {
  id: string;
  dueAt: string;
  note: string;
  test: {
    id: string;
    title: string;
    course: { subject: { name: string } };
    attempts: { studentId: string; submittedAt: string | null }[];
  };
  class: {
    id: string;
    name: string;
    members: { student: StudentOption }[];
  } | null;
  student: StudentOption | null;
}

export default function TeacherClassesPanel({
  students,
  tests,
}: {
  students: StudentOption[];
  tests: TestOption[];
}) {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [className, setClassName] = useState("");
  const [classDesc, setClassDesc] = useState("");
  const [selectedStudentToAdd, setSelectedStudentToAdd] = useState<
    Record<string, string>
  >({});

  // Assign form
  const [testId, setTestId] = useState(tests[0]?.id ?? "");
  const [targetType, setTargetType] = useState<"class" | "student">("class");
  const [targetId, setTargetId] = useState("");
  const [dueAt, setDueAt] = useState(() => {
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate()
    )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    const [cRes, aRes] = await Promise.all([
      fetch("/api/classes"),
      fetch("/api/assignments"),
    ]);
    if (cRes.ok) {
      const cd = await cRes.json();
      setClasses(cd.classes);
    }
    if (aRes.ok) {
      const ad = await aRes.json();
      setAssignments(ad.assignments);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: className, description: classDesc }),
    });
    if (res.ok) {
      setClassName("");
      setClassDesc("");
      loadAll();
    }
  }

  async function handleDeleteClass(id: string) {
    if (!confirm("Xóa lớp học này?")) return;
    const res = await fetch(`/api/classes/${id}`, { method: "DELETE" });
    if (res.ok) loadAll();
  }

  async function handleAddMember(classId: string) {
    const studentId = selectedStudentToAdd[classId];
    if (!studentId) return;
    const res = await fetch(`/api/classes/${classId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId }),
    });
    if (res.ok) {
      setSelectedStudentToAdd((p) => ({ ...p, [classId]: "" }));
      loadAll();
    }
  }

  async function handleRemoveMember(classId: string, studentId: string) {
    const res = await fetch(
      `/api/classes/${classId}/members?studentId=${studentId}`,
      { method: "DELETE" }
    );
    if (res.ok) loadAll();
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        testId,
        classId: targetType === "class" ? targetId : null,
        studentId: targetType === "student" ? targetId : null,
        dueAt: new Date(dueAt).toISOString(),
        note,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Không thể giao bài");
      return;
    }
    setNote("");
    loadAll();
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create Class */}
        <div className="academic-card p-6 lg:col-span-5">
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
            Tạo lớp học mới
          </h2>
          <form onSubmit={handleCreateClass} className="mt-4 space-y-3 text-sm">
            <input
              type="text"
              required
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Tên lớp (VD: IELTS Foundation K12)"
              className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={classDesc}
              onChange={(e) => setClassDesc(e.target.value)}
              placeholder="Mô tả ngắn..."
              className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[var(--text-primary)]"
            />
            <Button type="submit" className="w-full">
              <Plus className="h-4 w-4" />
              Tạo lớp học
            </Button>
          </form>
        </div>

        {/* Assign Test */}
        <div className="academic-card p-6 lg:col-span-7">
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
            Giao bài kiểm tra (không vượt quyền chuyên mục)
          </h2>
          {error && (
            <div className="mt-3 rounded-lg border border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] p-3 text-[13px] text-[var(--status-wrong-text)]">
              {error}
            </div>
          )}
          <form onSubmit={handleAssign} className="mt-4 space-y-3 text-sm">
            <select
              required
              value={testId}
              onChange={(e) => setTestId(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[var(--text-primary)]"
            >
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.subjectName}] {t.title}
                </option>
              ))}
            </select>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={targetType}
                onChange={(e) => {
                  setTargetType(e.target.value as "class" | "student");
                  setTargetId("");
                }}
                className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[var(--text-primary)]"
              >
                <option value="class">Giao cho cả lớp</option>
                <option value="student">Giao cho cá nhân</option>
              </select>

              <select
                required
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[var(--text-primary)]"
              >
                <option value="">
                  {targetType === "class" ? "-- Chọn lớp --" : "-- Chọn học sinh --"}
                </option>
                {targetType === "class"
                  ? classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.members.length} HS)
                      </option>
                    ))
                  : students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.email})
                      </option>
                    ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="datetime-local"
                required
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú hạn nộp..."
                className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[var(--text-primary)]"
              />
            </div>

            <Button type="submit">Giao bài ngay</Button>
          </form>
        </div>
      </div>

      {/* Classes List */}
      <div className="space-y-4">
        <h3 className="text-[18px] font-semibold text-[var(--text-primary)]">
          Danh sách lớp học ({classes.length})
        </h3>
        {classes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            Chưa có lớp học nào.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {classes.map((cls) => (
              <div key={cls.id} className="academic-card space-y-4 p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-[var(--text-primary)]">
                      {cls.name}
                    </h4>
                    {cls.description && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        {cls.description}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteClass(cls.id)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {cls.members.map((m) => (
                    <div
                      key={m.student.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--bg-subtle)] px-3 py-1.5 text-xs"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        {m.student.name}
                      </span>
                      <button
                        onClick={() => handleRemoveMember(cls.id, m.student.id)}
                        className="text-[var(--text-muted)] hover:text-[var(--status-wrong-text)]"
                        title="Xóa khỏi lớp"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <select
                    value={selectedStudentToAdd[cls.id] ?? ""}
                    onChange={(e) =>
                      setSelectedStudentToAdd((p) => ({
                        ...p,
                        [cls.id]: e.target.value,
                      }))
                    }
                    className="h-9 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs"
                  >
                    <option value="">-- Thêm học sinh --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleAddMember(cls.id)}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Thêm
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assignments Status Table */}
      <div className="academic-card overflow-hidden">
        <div className="border-b border-[var(--border-default)] p-5">
          <h3 className="text-[18px] font-semibold text-[var(--text-primary)]">
            Bài đã giao ({assignments.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Đề thi</th>
                <th className="px-4 py-3">Đối tượng</th>
                <th className="px-4 py-3">Hạn nộp</th>
                <th className="px-4 py-3 text-center">Đã nộp</th>
                <th className="px-4 py-3 text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-default)]">
              {assignments.map((a) => {
                const targetStudents = a.class
                  ? a.class.members.map((m) => m.student.id)
                  : a.student
                    ? [a.student.id]
                    : [];
                const submittedSet = new Set(
                  a.test.attempts.map((at) => at.studentId)
                );
                const doneCount = targetStudents.filter((id) =>
                  submittedSet.has(id)
                ).length;

                return (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <Badge variant="default" className="mr-2">
                        {a.test.course.subject.name}
                      </Badge>
                      <span className="font-medium text-[var(--text-primary)]">
                        {a.test.title}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {a.class ? `Lớp: ${a.class.name}` : a.student?.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)] tabular-nums">
                      {new Date(a.dueAt).toLocaleString("vi-VN")}
                    </td>
                    <td className="px-4 py-3 text-center font-mono font-semibold tabular-nums text-[var(--color-primary)]">
                      {doneCount} / {targetStudents.length}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={async () => {
                          const res = await fetch(`/api/assignments/${a.id}`, {
                            method: "DELETE",
                          });
                          if (res.ok) loadAll();
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--status-wrong-text)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
