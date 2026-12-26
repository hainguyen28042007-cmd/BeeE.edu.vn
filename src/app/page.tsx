import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

const SUBJECT_PREVIEWS = [
  {
    name: "SAT",
    desc: "Reading, Writing & Language chuẩn hóa quốc tế.",
    badge: "Phân công",
  },
  {
    name: "IELTS",
    desc: "Luyện đề Academic Reading, Listening & Vocabulary.",
    badge: "Phân công",
  },
  {
    name: "Tiếng Anh cơ bản",
    desc: "Củng cố ngữ pháp, phát âm và nền tảng cốt lõi.",
    badge: "Phân công",
  },
  {
    name: "Tiếng Anh Cambridge",
    desc: "Lộ trình Starters, Movers, Flyers, KET, PET, FCE.",
    badge: "Phân công",
  },
  {
    name: "Tiếng Anh HSG",
    desc: "Chuyên đề nâng cao bồi dưỡng Học sinh giỏi.",
    badge: "Phân công",
  },
  {
    name: "Từ vựng chung",
    desc: "Flashcard & bài test từ vựng mở cho mọi học sinh.",
    badge: "Mở chung",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "TEACHER" ? "/teacher" : "/student");
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar user={null} />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero Split Section */}
        <section className="grid items-center gap-8 rounded-3xl border border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-sky-100/70 p-7 shadow-sm sm:p-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-sky-700 shadow-2xs">
              <GraduationCap className="h-4 w-4 text-sky-600" />
              Nền tảng học tập & kiểm tra trực tuyến
            </span>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Luyện thi & Giao bài{" "}
              <span className="text-sky-600">Tiếng Anh</span> chuẩn phòng thi
            </h1>
            <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
              Hệ thống quản lý 6 chuyên mục đào tạo, phân quyền học sinh theo lộ trình riêng, phòng thi chia đôi màn hình tính giờ chống chuyển tab và lưu lịch sử xem lại lỗi sai chi tiết.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
              >
                Đăng nhập hệ thống
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#subjects"
                className="rounded-xl border border-sky-200 bg-white px-5 py-3 text-sm font-semibold text-sky-700 transition hover:bg-sky-50"
              >
                Xem 6 chuyên mục
              </a>
            </div>
          </div>

          {/* Interactive-style Preview Mockup */}
          <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-md lg:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-800">
                IELTS Reading • Mini Test 01
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-2.5 py-1 font-mono text-xs font-bold text-sky-700">
                <Clock className="h-3.5 w-3.5" />
                14:45
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[11px]">
              <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3 text-slate-700">
                <p className="font-bold text-sky-800">Passage</p>
                <p className="mt-1 line-clamp-4 leading-relaxed">
                  Urban planners have increasingly recognized the importance of integrating{" "}
                  <mark className="rounded bg-amber-200 px-0.5">green spaces</mark>{" "}
                  into densely populated cities...
                </p>
              </div>
              <div className="space-y-2">
                <div className="rounded-xl border border-slate-200 p-2.5">
                  <p className="font-semibold text-slate-800">Q1. How do parks help?</p>
                  <div className="mt-1.5 space-y-1">
                    <div className="rounded bg-sky-50 px-2 py-1 font-medium text-sky-800 ring-1 ring-sky-500">
                      B. Shading surfaces
                    </div>
                    <div className="rounded bg-slate-50 px-2 py-1 text-slate-500">
                      C. Blocking wind
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="flex gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-600 text-[11px] font-bold text-white">
                  1
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-400 text-[11px] font-bold text-slate-900">
                  2
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-[11px] font-semibold text-slate-500">
                  3
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Tự lưu nháp & Chống chuyển tab
              </span>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="mt-12 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-xs transition hover:border-sky-300">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Clock className="h-6 w-6" />
            </span>
            <h3 className="mt-4 font-bold text-slate-900">
              Lịch mở bài & Tính giờ chuẩn
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Giáo viên phân ngày giờ mở/đóng bài test. Đồng hồ đếm ngược đồng bộ server, hết giờ tự động nộp bài.
            </p>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-xs transition hover:border-sky-300">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <ShieldAlert className="h-6 w-6" />
            </span>
            <h3 className="mt-4 font-bold text-slate-900">
              Chống chuyển tab & Highlight
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Cảnh báo ngay khi rời tab làm bài, ghi nhận số lần vi phạm, hỗ trợ Highlight đoạn văn và Flag câu hỏi.
            </p>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-xs transition hover:border-sky-300">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <BookOpenCheck className="h-6 w-6" />
            </span>
            <h3 className="mt-4 font-bold text-slate-900">
              Lưu kết quả & Xem lỗi sai
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Tự động chấm điểm ngay sau khi nộp, lưu toàn bộ lịch sử kết quả và giải thích chi tiết từng câu sai.
            </p>
          </div>
        </section>

        {/* 6 Subjects */}
        <section id="subjects" className="mt-14">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
                <Layers className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  6 Chuyên mục đào tạo
                </h2>
                <p className="text-xs text-slate-500">
                  Học sinh truy cập các chuyên mục được phân công và kho Từ vựng chung
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECT_PREVIEWS.map((sub) => (
              <div
                key={sub.name}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-sky-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-bold text-slate-900">
                    {sub.badge === "Mở chung" ? (
                      <Sparkles className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Award className="h-4 w-4 text-sky-600" />
                    )}
                    {sub.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      sub.badge === "Mở chung"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-sky-50 text-sky-700"
                    }`}
                  >
                    {sub.badge}
                  </span>
                </div>
                <p className="mt-2.5 text-sm text-slate-600">{sub.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
