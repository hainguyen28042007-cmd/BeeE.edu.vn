"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, Mic, RotateCcw, Square, Upload, Volume2 } from "lucide-react";

interface Props {
  attemptId: string;
  currentAudioUrl: string;
  onUploaded: (url: string) => void;
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function SpeakingRecorder({
  attemptId,
  currentAudioUrl,
  onUploaded,
}: Props) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [prepLeft, setPrepLeft] = useState<number | null>(null);
  const [speakLeft, setSpeakLeft] = useState<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setElapsed((prev) => prev + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  useEffect(() => {
    if (prepLeft === null || prepLeft <= 0) return;
    const t = setInterval(() => setPrepLeft((p) => (p && p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [prepLeft]);

  useEffect(() => {
    if (speakLeft === null || speakLeft <= 0) return;
    const t = setInterval(
      () => setSpeakLeft((p) => (p && p > 0 ? p - 1 : 0)),
      1000
    );
    return () => clearInterval(t);
  }, [speakLeft]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  async function uploadBlob(blob: Blob, filename: string) {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", new File([blob], filename, { type: blob.type || "audio/webm" }));
      const res = await fetch(`/api/attempts/${attemptId}/upload-audio`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.fileUrl) {
        onUploaded(data.fileUrl);
      } else {
        setError(data.error || "Không thể tải bản ghi âm lên");
      }
    } finally {
      setUploading(false);
    }
  }

  async function startRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach((tr) => tr.stop());
        if (blob.size > 0) {
          await uploadBlob(blob, `speaking-${Date.now()}.webm`);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setElapsed(0);
      setRecording(true);
      if (speakLeft === null) setSpeakLeft(120);
    } catch {
      setError("Không truy cập được micro. Hãy cấp quyền micro trên trình duyệt.");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadBlob(file, file.name);
  }

  return (
    <div className="mt-4 space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setPrepLeft(60)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--color-primary-soft)] tabular-nums"
        >
          <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
          {prepLeft !== null ? `Chuẩn bị: ${fmt(prepLeft)}` : "Đếm giờ chuẩn bị (1:00)"}
        </button>
        <button
          type="button"
          onClick={() => setSpeakLeft(120)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--color-primary-soft)] tabular-nums"
        >
          <Clock className="h-3.5 w-3.5 text-[var(--color-accent)]" />
          {speakLeft !== null ? `Nói: ${fmt(speakLeft)}` : "Đếm giờ nói (2:00)"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!recording ? (
          <button
            type="button"
            disabled={uploading}
            onClick={startRecording}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
          >
            {currentAudioUrl ? (
              <>
                <RotateCcw className="h-4 w-4" /> Ghi âm lại
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" /> Bắt đầu ghi âm
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--status-wrong-text)] px-4 py-2 text-xs font-semibold text-white tabular-nums"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Dừng ghi ({fmt(elapsed)})
          </button>
        )}

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-page)]">
          <Upload className="h-3.5 w-3.5" />
          {uploading ? "Đang tải lên..." : "Hoặc tải file ghi âm"}
          <input
            type="file"
            accept="audio/*"
            onChange={handleFileSelect}
            disabled={uploading || recording}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <p className="text-xs font-medium text-[var(--status-wrong-text)]">{error}</p>
      )}

      {currentAudioUrl && (
        <div className="rounded-lg border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] p-3">
          <p className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--status-correct-text)]">
            <Volume2 className="h-4 w-4" /> Bản ghi âm đã lưu
          </p>
          <audio controls className="w-full" src={currentAudioUrl} />
        </div>
      )}
    </div>
  );
}
