import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { getSubjectTheme } from "@/lib/subject-theme";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

const SUBJECT_PREVIEWS = [
  {
    slug: "sat",
    name: "SAT",
    desc: "Reading, Writing & Language chuẩn hóa quốc tế.",
    isPublic: false,
  },
  {
    slug: "ielts",
    name: "IELTS",
    desc: "Luyện đề Academic Reading, Listening và từ vựng học thuật.",
    isPublic: false,
  },
  {
    slug: "tieng-anh-co-ban",
    name: "Tiếng Anh cơ bản",
    desc: "Củng cố ngữ pháp, phát âm và nền tảng cốt lõi.",
    isPublic: false,
  },
  {
    slug: "tieng-anh-cambridge",
    name: "Tiếng Anh Cambridge",
    desc: "Lộ trình Starters, Movers, Flyers, KET, PET, FCE.",
    isPublic: false,
  },
  {
    slug: "tieng-anh-hsg",
    name: "Tiếng Anh HSG",
    desc: "Chuyên đề nâng cao bồi dưỡng Học sinh giỏi các cấp.",
    isPublic: false,
  },
  {
    slug: "tu-vung-chung",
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
    <div className="flex min-h-screen flex-col bg-[var(--bg-page)]">
      <Navbar user={null} />

      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Retro Editorial Hero */}
        <section className="animate-fade-up relative overflow-hidden rounded-2xl border-2 border-[var(--border-default)] bg-[#1A1814] px-6 py-14 text-center text-[#FAF3E0] shadow-[6px_6px_0px_#EAB308] sm:px-12 sm:py-16">
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#FACC15] bg-[#29241D] px-4 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FACC15]">
              ★ Chance favors the prepared mind
            </span>
            <h1 className="mx-auto mt-6 max-w-[24ch] text-[34px] font-bold leading-[1.15] tracking-tight text-[#FFFDF7] sm:text-[46px]">
              Học &amp; Luyện Thi{" "}
              <span className="inline-block -rotate-1 rounded-lg border-2 border-[#1A1814] bg-[#FACC15] px-3 py-0.5 text-[#1A1814] shadow-[3px_3px_0px_#C84B31]">
                Tiếng Anh
              </span>{" "}
              Chuẩn Thực Chiến
            </h1>
            <p className="mx-auto mt-5 max-w-[56ch] text-[15px] leading-[1.65] text-[#D4CBB8] sm:text-[16px]">
              Phong cách tập trung, rõ nét như bản in. Chọn chuyên mục trên thanh điều hướng để vào kho 50+ đề IELTS Reading, flashcard từ vựng và phòng thi tính giờ.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/login"
                className="retro-btn inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#FACC15] px-7 text-[15px] font-bold text-[#1A1814] hover:bg-[#FDE047]"
              >
                Đăng nhập vào học
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#subjects"
                className="retro-btn inline-flex h-12 items-center justify-center gap-2 rounded-xl border-[#FAF3E0] bg-[#29241D] px-7 text-[15px] font-bold text-[#FAF3E0] hover:bg-[#3A3329]"
              >
                Khám phá 6 chuyên mục
              </a>
            </div>
          </div>
        </section>

        {/* 6 Subjects Grid */}
        <section id="subjects" className="scroll-mt-32">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2 border-b-2 border-[var(--border-default)] pb-3">
            <h2 className="text-[24px] font-bold leading-[1.2] text-[var(--text-primary)]">
              Sáu chuyên mục học tập
            </h2>
            <span className="font-mono text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              INDEX // 01—06
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECT_PREVIEWS.map((sub) => {
              const theme = getSubjectTheme(sub.slug);
              return (
                <Link
                  key={sub.slug}
                  href={`/subjects/${sub.slug}`}
                  className={`academic-card group relative flex flex-col justify-between overflow-hidden p-6 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg ${theme.hoverBorder} ${theme.glow} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${theme.accentBar}`}
                  />
                  <div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="flex items-center gap-2.5 text-[18px] font-bold leading-[1.4] text-[var(--text-primary)]">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${theme.iconBg} ${theme.iconText}`}
                        >
                          {sub.isPublic ? (
                            <Sparkles className="h-4 w-4" />
                          ) : (
                            <Award className="h-4 w-4" />
                          )}
                        </span>
                        {sub.name}
                      </span>
                      <Badge variant={sub.isPublic ? "success" : "default"}>
                        {sub.isPublic ? "Mở chung" : "Phân công"}
                      </Badge>
                    </div>
                    <p className="mt-3 text-[14.5px] leading-[1.6] text-[var(--text-secondary)]">
                      {sub.desc}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-1 text-[13px] font-semibold text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)]">
                    Khám phá chuyên mục
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Exam Workspace Preview */}
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <h2 className="text-[24px] font-bold leading-[1.3] text-[var(--text-primary)]">
              Trải nghiệm phòng thi tập trung
            </h2>
            <p className="max-w-[54ch] text-[15px] leading-[1.6] text-[var(--text-secondary)]">
              Giao diện chia đôi màn hình (Bài đọc bên trái, Câu hỏi bên phải), đồng hồ đếm ngược chuẩn và lưu nháp tự động giúp học sinh làm bài như phòng thi thật.
            </p>
          </div>

          <div className="academic-card p-6 lg:col-span-7">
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
        <section className="grid gap-6 sm:grid-cols-3">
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
      </main>

      <Footer />
    </div>
  );
}
