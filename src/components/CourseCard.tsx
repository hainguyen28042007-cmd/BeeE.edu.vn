import Link from "next/link";
import { ArrowRight, BookOpen, FileText, Layers, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CourseCardProps {
  id: string;
  href?: string;
  skillLabel: string;
  title: string;
  materialsCount: number;
  flashcardsCount: number;
  testsCount: number;
  hasAccess: boolean;
  progressPercent?: number;
}

/**
 * CourseCard — Strictly follows STYLE.md:
 * 1. Skill Tag (11px uppercase tracking-wider)
 * 2. Title (18px / 600 / 1.4, max 2 lines)
 * 3. Metadata (max 3 secondary items, tabular-nums)
 * 4. Progress bar or Start CTA (height 40px, rounded-lg, focus-visible:ring-2)
 */
export default function CourseCard({
  id,
  href,
  skillLabel,
  title,
  materialsCount,
  flashcardsCount,
  testsCount,
  hasAccess,
  progressPercent,
}: CourseCardProps) {
  const showProgress =
    hasAccess && typeof progressPercent === "number" && progressPercent >= 0;

  if (!hasAccess) {
    return (
      <article className="flex flex-col justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-6">
        <div className="space-y-3">
          {/* 1. Skill Tag */}
          <div className="flex items-center justify-between gap-2">
            <Badge variant="neutral">{skillLabel}</Badge>
            <Lock
              className="h-4 w-4 text-[var(--text-muted)]"
              aria-label="Đã khóa"
            />
          </div>

          {/* 2. Title (max 2 lines) */}
          <h3 className="line-clamp-2 text-[18px] font-semibold leading-[1.4] text-[var(--text-secondary)]">
            {title}
          </h3>
        </div>

        {/* 4. Locked notice */}
        <div className="mt-6 border-t border-[var(--border-default)] pt-4">
          <p className="text-[14px] text-[var(--text-secondary)]">
            Liên hệ giáo viên để mở khóa tài liệu và bài kiểm tra.
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="academic-card flex flex-col justify-between p-6">
      <div className="space-y-3">
        {/* 1. Skill Tag */}
        <div>
          <Badge variant="default">{skillLabel}</Badge>
        </div>

        {/* 2. Title (max 2 lines) */}
        <h3 className="line-clamp-2 text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
          {title}
        </h3>

        {/* 3. Metadata (strictly max 3 items) */}
        <div className="flex flex-wrap items-center gap-4 pt-1 text-[14px] text-[var(--text-secondary)] tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-[var(--text-muted)]" />
            {materialsCount} tài liệu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-[var(--text-muted)]" />
            {flashcardsCount} flashcard
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-primary)]">
            <BookOpen className="h-4 w-4" />
            {testsCount} bài test
          </span>
        </div>
      </div>

      {/* 4. Progress bar & Start CTA */}
      <div className="mt-6 space-y-3 border-t border-[var(--border-default)] pt-4">
        {showProgress && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
              <span>Tiến độ hoàn thành</span>
              <span>{Math.min(100, Math.max(0, Math.round(progressPercent)))}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--color-primary)] transition-[width]"
                style={{
                  width: `${Math.min(100, Math.max(0, progressPercent))}%`,
                }}
              />
            </div>
          </div>
        )}

        <Link
          href={href ?? `/student/courses/${id}`}
          className={cn(
            buttonVariants({ variant: "default", size: "default" }),
            "w-full justify-between"
          )}
        >
          <span>Vào khóa học</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
