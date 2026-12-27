import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

const SUBJECT_PREVIEWS = [
  {
    name: "SAT",
    desc: "Reading, Writing & Language chuẩn hóa quốc tế.",
    isPublic: false,
  },
  {
    name: "IELTS",
    desc: "Luyện đề Academic Reading, Listening và từ vựng học thuật.",
    isPublic: false,
  },
  {
    name: "Tiếng Anh cơ bản",
    desc: "Củng cố ngữ pháp, phát âm và nền tảng cốt lõi.",
    isPublic: false,
  },
  {
    name: "Tiếng Anh Cambridge",
    desc: "Lộ trình Starters, Movers, Flyers, KET, PET, FCE.",
    isPublic: false,
  },
  {
    name: "Tiếng Anh HSG",
    desc: "Chuyên đề nâng cao bồi dưỡng Học sinh giỏi các cấp.",
    isPublic: false,
  },
  {
    name: "Từ vựng chung",
    desc: "Flashcard và bài kiểm tra từ vựng mở cho mọi học sinh.",
    isPublic: true,
  },
];

const CAPABILITIES = [
  {
    icon: Clock,
    iconWrap: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
    title: "Lịch mở bài và tính giờ chuẩn",
    desc: "Giáo viên đặt ngày giờ mở và đóng đề. Đồng hồ đếm ngược đồng bộ server, hết giờ tự động chốt bài.",
  },
  {
    icon: ShieldAlert,
    iconWrap: "bg-[var(--status-flagged)] text-[var(--color-accent)]",
    title: "Chống chuyển tab và Highlight",
    desc: "Cảnh báo khi rời cửa sổ làm bài, giới hạn số lần nghe audio, hỗ trợ highlight đoạn văn và đánh dấu câu hỏi.",
  },
  {
    icon: BookOpenCheck,
    iconWrap: "bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]",
    title: "Học sâu từ lỗi sai",
    desc: "Định vị bằng chứng trong bài đọc, lưu từ mới trực tiếp từ kết quả, ghi chú sổ lỗi sai và làm lại câu chưa đúng.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "TEACHER" ? "/teacher" : "/student");
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar user={null} />

      <main className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {/* Hero: Reading-First Academic Split */}
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="max-w-[18ch] text-[34px] font-bold leading-[1.25] tracking-tight text-[var(--text-primary)] sm:text-[36px]">
              Nền tảng giao bài và luyện thi Tiếng Anh trực tuyến
            </h1>
            <p className="max-w-[60ch] text-[16px] leading-[1.6] text-[var(--text-secondary)]">
              BeeE tổ chức khóa học theo 6 chuyên mục riêng biệt. Giáo viên cấp tài khoản, phân quyền từng môn và theo dõi tiến độ; học sinh luyện đề chia đôi màn hình, định vị bằng chứng và ôn lại lỗi sai có hệ thống.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                Đăng nhập
              </Link>
              <a
                href="#subjects"
                className={buttonVariants({ variant: "secondary", size: "lg" })}
              >
                Xem 6 chuyên mục
              </a>
            </div>
          </div>

          {/* Academic Exam Workspace Preview */}
          <div className="academic-card p-6 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
              <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                IELTS Reading Practice 01
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--color-primary-soft)] px-2.5 py-1 font-mono text-[13px] font-semibold text-[var(--color-primary)] tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                14:45
              </span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4 text-[14px] leading-[1.7] text-[var(--text-primary)]">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Reading Passage 1
                </p>
                <p>
                  Urban planners have recognized the value of integrating{" "}
                  <mark className="rounded bg-[var(--status-flagged)] px-1 text-[var(--text-primary)]">
                    green spaces
                  </mark>{" "}
                  into densely populated cities to lower heat and reduce stress.
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-[13px]">
                <p className="font-semibold text-[var(--text-primary)]">
                  How do parks help lower city temperatures?
                </p>
                <div className="mt-3 space-y-2">
                  <div className="rounded-lg border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-2 font-medium text-[var(--color-primary)]">
                    B. By shading surfaces
                  </div>
                  <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] px-3 py-2 text-[var(--text-secondary)]">
                    C. By blocking wind currents
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3">
              <div className="flex items-center gap-1.5 tabular-nums">
                <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[var(--color-primary)] text-[12px] font-semibold text-white">
                  1
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[var(--status-flagged)] text-[12px] font-semibold text-[var(--color-accent)]">
                  2
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[12px] font-medium text-[var(--text-secondary)]">
                  3
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--status-correct-text)]">
                <CheckCircle2 className="h-4 w-4" />
                Tự lưu nháp và định vị bằng chứng
              </span>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="mt-16 grid gap-6 sm:grid-cols-3">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="academic-card p-6">
                <span
                  className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg ${item.iconWrap}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-[var(--text-secondary)]">
                  {item.desc}
                </p>
              </article>
            );
          })}
        </section>

        {/* 6 Subjects */}
        <section id="subjects" className="mt-16 scroll-mt-24">
          <div className="mb-6">
            <h2 className="text-[24px] font-bold leading-[1.3] text-[var(--text-primary)]">
              Sáu chuyên mục học tập
            </h2>
            <p className="mt-1 max-w-[68ch] text-[15px] text-[var(--text-secondary)]">
              Mỗi học sinh truy cập đầy đủ tài liệu và bài kiểm tra của chuyên mục được phân công, cùng kho Từ vựng chung.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECT_PREVIEWS.map((sub) => (
              <article key={sub.name} className="academic-card p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
                    {sub.isPublic ? (
                      <Sparkles className="h-4 w-4 text-[var(--status-correct-text)]" />
                    ) : (
                      <Award className="h-4 w-4 text-[var(--color-primary)]" />
                    )}
                    {sub.name}
                  </span>
                  <Badge variant={sub.isPublic ? "success" : "default"}>
                    {sub.isPublic ? "Mở chung" : "Phân công"}
                  </Badge>
                </div>
                <p className="mt-2 text-[15px] leading-[1.6] text-[var(--text-secondary)]">
                  {sub.desc}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
