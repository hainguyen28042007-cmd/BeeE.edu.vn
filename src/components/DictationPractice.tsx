"use client";

import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface DictationItemClient {
  id: string;
  audioUrl: string | null;
  sentence: string;
  bestAccuracy?: number;
}

interface DiffToken {
  word: string;
  actualWord?: string;
  status: "correct" | "wrong" | "missing";
}

export default function DictationPractice({
  items,
}: {
  items: DictationItemClient[];
}) {
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{
    tokens: DiffToken[];
    accuracy: number;
    expectedSentence: string;
  } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const current = items[index];

  function playSentence() {
    if (!current) return;
    if (current.audioUrl && audioRef.current) {
      audioRef.current.playbackRate = speed;
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(current.sentence);
      utter.lang = "en-US";
      utter.rate = speed;
      window.speechSynthesis.speak(utter);
    }
  }

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!current) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/dictation/${current.id}/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
      }
    } finally {
      setChecking(false);
    }
  }

  function goTo(nextIdx: number) {
    setIndex(nextIdx);
    setInput("");
    setResult(null);
  }

  if (!current) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center text-[15px] text-[var(--text-secondary)]">
        Chưa có câu chép chính tả nào trong khóa học này.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="academic-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="default">
              Câu {index + 1} / {items.length}
            </Badge>
            {typeof current.bestAccuracy === "number" && (
              <Badge variant="neutral">Lần trước: {current.bestAccuracy}%</Badge>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[12px]">
            <span className="text-[var(--text-secondary)]">Tốc độ:</span>
            {[0.75, 1, 1.25].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setSpeed(r);
                  if (audioRef.current) audioRef.current.playbackRate = r;
                }}
                className={`rounded-[6px] px-2 py-1 font-mono font-semibold tabular-nums ${
                  speed === r
                    ? "bg-[var(--color-primary)] text-white"
                    : "border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {r}x
              </button>
            ))}
          </div>
        </div>

        {/* Audio / TTS Controls */}
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
          <Button type="button" onClick={playSentence}>
            <Volume2 className="h-4 w-4" />
            Nghe câu
          </Button>
          {current.audioUrl ? (
            <audio
              ref={audioRef}
              controls
              className="h-10 flex-1"
              src={current.audioUrl}
            />
          ) : (
            <span className="text-[13px] text-[var(--text-secondary)]">
              Phát bằng giọng đọc trình duyệt (Web Speech API)
            </span>
          )}
        </div>

        {/* Typing Input */}
        <form onSubmit={handleCheck} className="space-y-3">
          <textarea
            rows={3}
            required
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nghe và gõ lại chính xác câu tiếng Anh..."
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 text-[15px] leading-[1.6] text-[var(--text-primary)] outline-none focus-visible:border-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          />
          <Button type="submit" disabled={checking}>
            {checking ? "Đang kiểm tra..." : "Kiểm tra chính tả"}
          </Button>
        </form>

        {/* Color-coded Word Diff */}
        {result && (
          <div className="space-y-3 rounded-r-lg border-l-4 border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                Kết quả so sánh từng từ
              </span>
              <Badge variant={result.accuracy >= 80 ? "success" : "warning"}>
                Độ chính xác: {result.accuracy}%
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[15px] leading-[1.6]">
              {result.tokens.map((t, i) => (
                <span
                  key={i}
                  title={
                    t.status === "wrong" && t.actualWord
                      ? `Bạn gõ: ${t.actualWord}`
                      : t.status === "missing"
                        ? "Thiếu từ"
                        : undefined
                  }
                  className={
                    t.status === "correct"
                      ? "rounded-[6px] bg-[var(--status-correct-bg)] px-2 py-0.5 font-medium text-[var(--status-correct-text)]"
                      : t.status === "wrong"
                        ? "rounded-[6px] bg-[var(--status-wrong-bg)] px-2 py-0.5 font-medium text-[var(--status-wrong-text)] underline decoration-wavy"
                        : "rounded-[6px] bg-[var(--status-flagged)] px-2 py-0.5 font-medium text-[var(--color-accent)]"
                  }
                >
                  {t.word}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => goTo(index === 0 ? items.length - 1 : index - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Câu trước
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => goTo((index + 1) % items.length)}
        >
          Câu tiếp
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
