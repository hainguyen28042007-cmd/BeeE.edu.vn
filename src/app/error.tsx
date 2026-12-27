"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4">
      <div className="academic-card max-w-md p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-[var(--color-accent)]" />
        <h1 className="mt-4 text-[20px] font-bold text-[var(--text-primary)]">
          Đã xảy ra lỗi khi tải trang
        </h1>
        <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
          Không thể hoàn tất yêu cầu. Hãy thử tải lại trang hoặc quay về trang chủ.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={reset}>Thử lại</Button>
          <Link href="/" className={buttonVariants({ variant: "secondary" })}>
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
