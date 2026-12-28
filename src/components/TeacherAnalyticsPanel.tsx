"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BarChart3, ExternalLink, TrendingUp } from "lucide-react";

interface SkillStat {
  skillTag: string;
  total: number;
  correct: number;
  wrong: number;
  accuracyPct: number;
}

interface StudentSummary {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  attemptsCount: number;
  avgPct: number | null;
  avgBand: number | null;
  latestAt: string | null;
  weakestSkill: { skillTag: string; accuracyPct: number } | null;
}

interface RecentAttempt {
  id: string;
  testTitle: string;
  subjectName: string;
  studentName: string;
  score: number;
  maxScore: number;
  pct: number;
  band: number | null;
  submittedAt: string | null;
}

interface AnalyticsData {
  students: { id: string; name: string; email: string }[];
  overall: {
    attemptsCount: number;
    avgPct: number | null;
    avgBand: number | null;
    weakestSkill: SkillStat | null;
  };
  skillBreakdown: SkillStat[];
  studentSummaries: StudentSummary[];
  recentAttempts: RecentAttempt[];
}

export default function TeacherAnalyticsPanel() {
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const query = selectedStudentId
      ? `?studentId=${encodeURIComponent(selectedStudentId)}`
      : "";
    fetch(`/api/teacher/analytics${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Không thể tải dữ liệu phân tích");
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedStudentId]);

  function barColor(pct: number) {
    if (pct >= 75) return "bg-emerald-500";
    if (pct >= 50) return "bg-amber-500";
    return "bg-red-500";
  }

  function badgeColor(pct: number) {
    if (pct >= 75) {
      return "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]";
    }
    if (pct >= 50) {
      return "border-[var(--color-accent)] bg-[var(--status-flagged)] text-[var(--color-accent)]";
    }
    return "border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]";
  }

  return (
    <div className="space-y-6">
      {/* Filter Header */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <BarChart3 className="h-5 w-5 text-[var(--color-primary)]" />
            Phân tích kết quả & điểm yếu theo dạng bài
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Tự động xếp dạng bài từ yếu nhất lên đầu để giáo viên dễ giao bài bù lỗ hổng.
          </p>
        </div>

        <select
          value={selectedStudentId}
          onChange={(e) => setSelectedStudentId(e.target.value)}
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
        >
          <option value="">Tất cả học sinh</option>
          {(data?.students ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.email})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] px-4 py-3 text-sm text-[var(--status-wrong-text)]">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
          Đang tổng hợp dữ liệu...
        </div>
      ) : data ? (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="academic-card p-4">
              <p className="text-[12px] text-[var(--text-secondary)]">Lượt bài đã nộp</p>
              <p className="mt-0.5 font-mono text-[22px] font-bold text-[var(--text-primary)] tabular-nums">
                {data.overall.attemptsCount}
              </p>
            </div>
            <div className="academic-card p-4">
              <p className="text-[12px] text-[var(--text-secondary)]">Độ chính xác TB</p>
              <p className="mt-0.5 font-mono text-[22px] font-bold text-[var(--color-primary)] tabular-nums">
                {data.overall.avgPct !== null ? `${data.overall.avgPct}%` : "—"}
              </p>
            </div>
            <div className="academic-card p-4">
              <p className="text-[12px] text-[var(--text-secondary)]">Band ước tính TB</p>
              <p className="mt-0.5 font-mono text-[22px] font-bold text-[var(--status-correct-text)] tabular-nums">
                {data.overall.avgBand !== null ? data.overall.avgBand.toFixed(1) : "—"}
              </p>
            </div>
            <div className="academic-card p-4">
              <p className="flex items-center gap-1 text-[12px] text-[var(--text-secondary)]">
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--status-wrong-text)]" />
                Dạng yếu nhất
              </p>
              <p className="mt-1 truncate text-sm font-bold text-[var(--status-wrong-text)]">
                {data.overall.weakestSkill
                  ? `${data.overall.weakestSkill.skillTag} (${data.overall.weakestSkill.accuracyPct}%)`
                  : "Chưa có dữ liệu"}
              </p>
            </div>
          </div>

          {/* Weakness Breakdown by Skill Tag */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              <TrendingUp className="h-4 w-4 text-[var(--color-primary)]" />
              Tỷ lệ đúng theo dạng bài ({data.skillBreakdown.length})
            </h3>
            {data.skillBreakdown.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
                Chưa có bài nộp nào để phân tích điểm yếu.
              </p>
            ) : (
              <div className="space-y-3.5">
                {data.skillBreakdown.map((sk) => (
                  <div key={sk.skillTag} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {sk.skillTag}
                      </span>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[var(--text-secondary)] tabular-nums">
                          Đúng {sk.correct}/{sk.total} câu (sai {sk.wrong})
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono font-bold tabular-nums ${badgeColor(
                            sk.accuracyPct
                          )}`}
                        >
                          {sk.accuracyPct}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className={`h-full rounded-full transition-all ${barColor(
                          sk.accuracyPct
                        )}`}
                        style={{ width: `${Math.max(4, sk.accuracyPct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Student Summary Table */}
          <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <div className="border-b border-[var(--border-default)] px-5 py-3.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Tổng hợp theo học sinh
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-default)] bg-[var(--bg-page)] text-xs font-semibold uppercase text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Học sinh</th>
                    <th className="px-4 py-3 text-center">Số bài nộp</th>
                    <th className="px-4 py-3 text-center">Đúng TB</th>
                    <th className="px-4 py-3 text-center">Band TB</th>
                    <th className="px-4 py-3">Dạng yếu nhất</th>
                    <th className="px-4 py-3 text-right">Lọc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {data.studentSummaries.map((st) => (
                    <tr key={st.id} className="hover:bg-[var(--bg-subtle)]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {st.name}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {st.email}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-mono tabular-nums text-[var(--text-primary)]">
                        {st.attemptsCount}
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-semibold tabular-nums text-[var(--color-primary)]">
                        {st.avgPct !== null ? `${st.avgPct}%` : "—"}
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-semibold tabular-nums text-[var(--status-correct-text)]">
                        {st.avgBand !== null ? st.avgBand.toFixed(1) : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {st.weakestSkill ? (
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 font-semibold ${badgeColor(
                              st.weakestSkill.accuracyPct
                            )}`}
                          >
                            {st.weakestSkill.skillTag}: {st.weakestSkill.accuracyPct}%
                          </span>
                        ) : (
                          <span className="text-[var(--text-muted)]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedStudentId(
                              selectedStudentId === st.id ? "" : st.id
                            )
                          }
                          className="rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                        >
                          {selectedStudentId === st.id ? "Hiện tất cả" : "Xem riêng"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Attempts */}
          {data.recentAttempts.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
              <div className="border-b border-[var(--border-default)] px-5 py-3.5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Bài nộp gần đây
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--border-default)] bg-[var(--bg-page)] text-xs font-semibold uppercase text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-3">Đề thi</th>
                      <th className="px-4 py-3">Học sinh</th>
                      <th className="px-4 py-3 text-center">Điểm</th>
                      <th className="px-4 py-3 text-center">Band</th>
                      <th className="px-4 py-3">Thời gian nộp</th>
                      <th className="px-4 py-3 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {data.recentAttempts.map((a) => (
                      <tr key={a.id} className="hover:bg-[var(--bg-subtle)]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[var(--text-primary)]">
                            {a.testTitle}
                          </div>
                          <div className="text-xs text-[var(--text-secondary)]">
                            {a.subjectName}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[var(--text-primary)]">
                          {a.studentName}
                        </td>
                        <td className="px-4 py-3 text-center font-mono font-semibold tabular-nums text-[var(--color-primary)]">
                          {a.score}/{a.maxScore} ({a.pct}%)
                        </td>
                        <td className="px-4 py-3 text-center font-mono tabular-nums text-[var(--status-correct-text)]">
                          {a.band !== null ? a.band.toFixed(1) : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--text-secondary)] tabular-nums">
                          {a.submittedAt
                            ? new Date(a.submittedAt).toLocaleString("vi-VN")
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/teacher/attempts/${a.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-xs font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Xem bài
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
