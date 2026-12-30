"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Sparkles, Trash2 } from "lucide-react";

interface SavedWordItem {
  id: string;
  word: string;
  meaning: string;
  createdAt: string;
  sourceQuestion: {
    test: { title: string; course: { subject: { name: string } } };
  } | null;
}

export default function SavedVocabularyPage() {
  const [words, setWords] = useState<SavedWordItem[]>([]);
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadWords() {
    setLoading(true);
    const res = await fetch("/api/vocabulary");
    if (res.ok) {
      const data = await res.json();
      setWords(data.words);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadWords();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/vocabulary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word: newWord, meaning: newMeaning }),
    });
    if (res.ok) {
      setNewWord("");
      setNewMeaning("");
      loadWords();
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/vocabulary/${id}`, { method: "DELETE" });
    if (res.ok) setWords((prev) => prev.filter((w) => w.id !== id));
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] py-8">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
        <div>
          <Link
            href="/student"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại Dashboard
          </Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-[var(--text-primary)]">
            <Sparkles className="h-6 w-6 text-[var(--color-primary)]" />
            Sổ từ vựng đã lưu ({words.length})
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Các từ mới bạn lưu từ trang kết quả bài làm hoặc tự thêm vào để ôn tập.
          </p>
        </div>

        <form
          onSubmit={handleAdd}
          className="flex flex-col gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs sm:flex-row"
        >
          <input
            type="text"
            required
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            placeholder="Từ vựng mới..."
            className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
          />
          <input
            type="text"
            required
            value={newMeaning}
            onChange={(e) => setNewMeaning(e.target.value)}
            placeholder="Nghĩa tiếng Việt..."
            className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            Thêm từ
          </button>
        </form>

        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--text-secondary)]">Đang tải...</p>
        ) : words.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
            Bạn chưa lưu từ vựng nào.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {words.map((w) => (
              <div
                key={w.id}
                className="flex items-start justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs"
              >
                <div>
                  <p className="font-bold text-[var(--text-primary)]">{w.word}</p>
                  <p className="mt-1 text-sm font-medium text-[var(--color-primary)]">
                    {w.meaning}
                  </p>
                  {w.sourceQuestion && (
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      Nguồn: {w.sourceQuestion.test.course.subject.name} •{" "}
                      {w.sourceQuestion.test.title}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(w.id)}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
