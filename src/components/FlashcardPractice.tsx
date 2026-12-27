"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Volume2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FlashcardWithProgress {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  box: number;
  nextReviewAt: string | null;
}

function speakWord(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-US";
  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
}

export default function FlashcardPractice({
  cards: initialCards,
}: {
  cards: FlashcardWithProgress[];
}) {
  const [cards, setCards] = useState(initialCards);
  const [mode, setMode] = useState<"flip" | "quiz" | "type">("flip");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [feedback, setFeedback] = useState<null | { ok: boolean; msg: string }>(
    null
  );
  const [saving, setSaving] = useState(false);

  const current = cards[index];

  const dueCount = useMemo(() => {
    const now = Date.now();
    return cards.filter(
      (c) => !c.nextReviewAt || new Date(c.nextReviewAt).getTime() <= now
    ).length;
  }, [cards]);

  const quizOptions = useMemo(() => {
    if (!current || cards.length < 2) return [];
    const distractors = cards
      .filter((c) => c.id !== current.id)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3)
      .map((c) => c.meaning);
    return [current.meaning, ...distractors].sort(() => 0.5 - Math.random());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, cards.length]);

  async function recordReview(isCorrect: boolean) {
    if (!current) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/flashcards/${current.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCorrect }),
      });
      if (res.ok) {
        const data = await res.json();
        setCards((prev) =>
          prev.map((c) =>
            c.id === current.id
              ? {
                  ...c,
                  box: data.progress.box,
                  nextReviewAt: data.progress.nextReviewAt,
                }
              : c
          )
        );
      }
    } finally {
      setSaving(false);
    }
  }

  function goTo(nextIdx: number) {
    setIndex(nextIdx);
    setFlipped(false);
    setTypedInput("");
    setFeedback(null);
  }

  if (!current) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center text-[15px] text-[var(--text-secondary)]">
        Chưa có flashcard nào trong khóa học này.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Mode Switcher + Leitner Due Counter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "flip", label: "Lật thẻ" },
              { id: "quiz", label: "Trắc nghiệm" },
              { id: "type", label: "Gõ lại từ" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setFeedback(null);
                setFlipped(false);
              }}
              className={cn(
                "h-9 rounded-lg px-3.5 text-[13px] font-semibold transition-colors",
                mode === m.id
                  ? "bg-[var(--color-primary)] text-white"
                  : "border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[13px] tabular-nums">
          <Badge variant="warning">Cần ôn hôm nay: {dueCount}</Badge>
          <Badge variant="default">Hộp Leitner {current.box}/5</Badge>
        </div>
      </div>

      {/* Mode 1: Flip Card */}
      {mode === "flip" && (
        <div className="space-y-4">
          <div className="academic-card flex min-h-[260px] flex-col items-center justify-center p-8 text-center">
            {!flipped ? (
              <>
                <Badge variant="default" className="mb-3">
                  Mặt trước
                </Badge>
                <h3 className="text-[32px] font-bold leading-[1.25] text-[var(--text-primary)]">
                  {current.word}
                </h3>
                {current.phonetic && (
                  <p className="mt-2 font-mono text-[14px] text-[var(--text-secondary)]">
                    {current.phonetic}
                  </p>
                )}
                <Button
                  type="button"
                  variant="soft"
                  size="sm"
                  className="mt-4"
                  onClick={() => speakWord(current.word)}
                >
                  <Volume2 className="h-4 w-4" />
                  Phát âm
                </Button>
              </>
            ) : (
              <>
                <Badge variant="success" className="mb-3">
                  Nghĩa & Ví dụ
                </Badge>
                <h3 className="text-[24px] font-bold leading-[1.3] text-[var(--status-correct-text)]">
                  {current.meaning}
                </h3>
                {current.example && (
                  <p className="mt-3 max-w-[48ch] text-[15px] italic text-[var(--text-secondary)]">
                    &ldquo;{current.example}&rdquo;
                  </p>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-primary)] hover:underline"
            >
              <RotateCw className="h-3.5 w-3.5" />
              {flipped ? "Xem mặt trước" : "Lật xem nghĩa"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="outline"
              disabled={saving}
              onClick={async () => {
                await recordReview(false);
                goTo((index + 1) % cards.length);
              }}
            >
              <XCircle className="h-4 w-4 text-[var(--status-wrong-text)]" />
              Chưa nhớ (về Hộp 1)
            </Button>
            <Button
              variant="success"
              disabled={saving}
              onClick={async () => {
                await recordReview(true);
                goTo((index + 1) % cards.length);
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              Đã nhớ (lên Hộp {Math.min(5, current.box + 1)})
            </Button>
          </div>
        </div>
      )}

      {/* Mode 2: Quick Quiz */}
      {mode === "quiz" && (
        <div className="academic-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[24px] font-bold text-[var(--text-primary)]">
              {current.word}
            </h3>
            <Button
              variant="soft"
              size="sm"
              onClick={() => speakWord(current.word)}
            >
              <Volume2 className="h-4 w-4" />
              Nghe
            </Button>
          </div>

          <div className="space-y-2.5">
            {quizOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={saving}
                onClick={async () => {
                  const ok = opt === current.meaning;
                  setFeedback({
                    ok,
                    msg: ok
                      ? "Chính xác! Đã chuyển lên hộp ôn tiếp theo."
                      : `Chưa đúng. Nghĩa đúng là: ${current.meaning}`,
                  });
                  await recordReview(ok);
                }}
                className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 text-left text-[15px] text-[var(--text-primary)] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
              >
                {opt}
              </button>
            ))}
          </div>

          {feedback && (
            <div
              className={cn(
                "rounded-lg border p-3.5 text-[14px] font-medium",
                feedback.ok
                  ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                  : "border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
              )}
            >
              {feedback.msg}
            </div>
          )}
        </div>
      )}

      {/* Mode 3: Type the Word */}
      {mode === "type" && (
        <div className="academic-card space-y-4 p-6">
          <div className="space-y-1">
            <Badge variant="default">Gõ lại từ tiếng Anh</Badge>
            <h3 className="pt-1 text-[20px] font-bold text-[var(--text-primary)]">
              {current.meaning}
            </h3>
            {current.phonetic && (
              <p className="font-mono text-[13px] text-[var(--text-secondary)]">
                Gợi ý phiên âm: {current.phonetic}
              </p>
            )}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok =
                typedInput.trim().toLowerCase() === current.word.toLowerCase();
              setFeedback({
                ok,
                msg: ok
                  ? "Chính xác!"
                  : `Chưa đúng. Từ đúng là: ${current.word}`,
              });
              await recordReview(ok);
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              required
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder="Nhập từ tiếng Anh..."
              className="h-10 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[15px] text-[var(--text-primary)] outline-none focus-visible:border-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            />
            <Button type="submit" disabled={saving}>
              Kiểm tra
            </Button>
          </form>

          {feedback && (
            <div
              className={cn(
                "rounded-lg border p-3.5 text-[14px] font-medium",
                feedback.ok
                  ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                  : "border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
              )}
            >
              {feedback.msg}
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => goTo(index === 0 ? cards.length - 1 : index - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Thẻ trước
        </Button>

        <span className="font-mono text-[13px] font-semibold text-[var(--text-secondary)] tabular-nums">
          {index + 1} / {cards.length}
        </span>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => goTo((index + 1) % cards.length)}
        >
          Thẻ tiếp
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
