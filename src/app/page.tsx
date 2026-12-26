import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import {
  Award,
  BookOpenCheck,
  Clock,
  GraduationCap,
  Layers,
  ShieldAlert,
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
    <div className="min-h-screen bg-slate-50">
      <Navbar user={null} />

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <section className="rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-sky-100 p-8 text-slate-900 shadow-sm sm:p-12">
          <div className="max-w-2xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-sky-700">
              <GraduationCap className="h-4 w-4" />
              Nền tảng học tập & kiểm tra trực tuyến
            </span>
            <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-5xl">
              Giao bài, ôn tập & kiểm tra Tiếng Anh chuẩn mực
            </h1>
            <p className="text-base text-slate-600 sm:text-lg">
              Quản lý khóa học theo 6 chuyên mục chuyên biệt, phân quyền học sinh theo đúng lộ trình, làm bài kiểm tra tính giờ chống chuyển tab và xem lại lỗi sai chi tiết.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/login"
                className="rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
              >
                Đăng nhập hệ thống
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-12 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Clock className="mb-3 h-7 w-7 text-sky-600" />
            <h3 className="font-semibold text-slate-900">
              Tính giờ & Lịch mở bài
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Giáo viên cài đặt ngày giờ mở/đóng bài test và thời lượng làm bài tự động nộp khi hết giờ.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <ShieldAlert className="mb-3 h-7 w-7 text-amber-600" />
            <h3 className="font-semibold text-slate-900">
              Chống chuyển tab & Copy
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Cảnh báo ngay khi học sinh rời tab làm bài, ghi nhận số lần vi phạm và tự nộp nếu vượt ngưỡng.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <BookOpenCheck className="mb-3 h-7 w-7 text-emerald-600" />
            <h3 className="font-semibold text-slate-900">
              Lưu kết quả & Xem lỗi sai
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Tự động chấm điểm ngay sau khi nộp, lưu lịch sử làm bài và giải thích chi tiết từng câu sai.
            </p>
          </div>
        </section>

        <section className="mt-12">
          <div className="mb-6 flex items-center gap-2">
            <Layers className="h-5 w-5 text-sky-600" />
            <h2 className="text-xl font-bold text-slate-900">
              6 Chuyên mục đào tạo
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECT_PREVIEWS.map((sub) => (
              <div
                key={sub.name}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-300"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold text-slate-900">
                    <Award className="h-4 w-4 text-sky-600" />
                    {sub.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      sub.badge === "Mở chung"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {sub.badge}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{sub.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
