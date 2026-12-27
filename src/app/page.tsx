import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    iconWrap: "bg-sky-50 text-sky-600",
    title: "Lịch mở bài và tính giờ chuẩn",
    desc: "Giáo viên đặt ngày giờ mở và đóng đề. Đồng hồ đếm ngược đồng bộ server, hết giờ tự động chốt bài.",
  },
  {
    icon: ShieldAlert,
    iconWrap: "bg-amber-50 text-amber-700",
    title: "Chống chuyển tab và Highlight",
    desc: "Cảnh báo ngay khi rời cửa sổ làm bài, giới hạn số lần nghe audio, hỗ trợ highlight đoạn văn và đánh dấu câu hỏi.",
  },
  {
    icon: BookOpenCheck,
    iconWrap: "bg-emerald-50 text-emerald-700",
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
    <div className="min-h-screen bg-[#f8fbff]">
      <Navbar user={null} />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        {/* Hero: Focused split layout with live-style Reading preview */}
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="max-w-[18ch] text-4xl font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-5xl">
              Nền tảng giao bài và luyện thi Tiếng Anh trực tuyến
            </h1>
            <p className="max-w-[52ch] text-base leading-relaxed text-slate-600">
              BeeE tổ chức khóa học theo 6 chuyên mục riêng biệt. Giáo viên cấp tài khoản, phân quyền từng môn và theo dõi sát quá trình làm bài; học sinh luyện đề chia đôi màn hình, định vị bằng chứng và ôn lại lỗi sai có hệ thống.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                Đăng nhập
              </Link>
              <a
                href="#subjects"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Xem 6 chuyên mục
              </a>
            </div>
          </div>

          {/* Split-screen Exam Preview Card */}
          <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm lg:col-span-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-sm font-semibold text-slate-900">
                IELTS Reading Practice 01
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 font-mono text-xs font-semibold text-sky-800">
                <Clock className="h-3.5 w-3.5" />
                14:45
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5 text-xs leading-relaxed text-slate-700">
                <p className="mb-1.5 font-semibold text-slate-900">
                  Passage 1
                </p>
                <p>
                  Urban planners have increasingly recognized the value of integrating{" "}
                  <mark className="rounded bg-amber-200 px-1 text-slate-900">
                    green spaces
                  </mark>{" "}
                  into densely populated cities to lower heat and reduce stress.
                </p>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="font-semibold text-slate-900">
                    How do parks help lower city temperatures?
                  </p>
                  <div className="mt-2 space-y-1.5">
                    <div className="rounded-lg bg-sky-50 px-2.5 py-1.5 font-medium text-sky-900 ring-1 ring-sky-500">
                      B. By shading surfaces
                    </div>
                    <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-500">
                      C. By blocking wind currents
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-600 text-[11px] font-semibold text-white">
                  1
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-300 text-[11px] font-semibold text-slate-900">
                  2
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-[11px] font-medium text-slate-500">
                  3
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Tự lưu nháp và định vị bằng chứng
              </span>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="mt-16 grid gap-5 sm:grid-cols-3">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="border-slate-200">
                <CardHeader>
                  <span
                    className={`mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl ${item.iconWrap}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription className="pt-1 leading-relaxed">
                    {item.desc}
                  </CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </section>

        {/* 6 Subjects */}
        <section id="subjects" className="mt-16 scroll-mt-24">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Sáu chuyên mục học tập
            </h2>
            <p className="mt-1 max-w-[60ch] text-sm text-slate-600">
              Mỗi học sinh truy cập đầy đủ tài liệu và bài kiểm tra của chuyên mục được phân công, cùng kho Từ vựng chung.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECT_PREVIEWS.map((sub) => (
              <Card
                key={sub.name}
                className="transition-colors hover:border-sky-300"
              >
                <CardHeader className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold text-slate-900">
                      {sub.isPublic ? (
                        <Sparkles className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Award className="h-4 w-4 text-sky-600" />
                      )}
                      {sub.name}
                    </span>
                    <Badge variant={sub.isPublic ? "success" : "default"}>
                      {sub.isPublic ? "Mở chung" : "Phân công"}
                    </Badge>
                  </div>
                  <CardDescription className="pt-1.5 leading-relaxed">
                    {sub.desc}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
