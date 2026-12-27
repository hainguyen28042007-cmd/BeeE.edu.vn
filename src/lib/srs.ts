export const LEITNER_INTERVAL_DAYS: Record<number, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 7,
  5: 14,
};

export function computeNextLeitnerState(
  currentBox: number,
  isCorrect: boolean,
  now: Date = new Date()
): { box: number; nextReviewAt: Date } {
  const safeBox = Math.min(5, Math.max(1, Math.floor(currentBox || 1)));
  const nextBox = isCorrect ? Math.min(5, safeBox + 1) : 1;
  const days = LEITNER_INTERVAL_DAYS[nextBox] ?? 1;
  const nextReviewAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return { box: nextBox, nextReviewAt };
}

export interface DictationToken {
  word: string;
  actualWord?: string;
  status: "correct" | "wrong" | "missing";
}

function normalizeWord(w: string): string {
  return w
    .toLowerCase()
    .replace(/[^a-z0-9'-]/g, "")
    .trim();
}

export function diffDictationWords(
  expected: string,
  actual: string
): { tokens: DictationToken[]; accuracy: number } {
  const expWords = expected.trim().split(/\s+/).filter(Boolean);
  const actWords = actual.trim().split(/\s+/).filter(Boolean);

  if (expWords.length === 0) {
    return { tokens: [], accuracy: 0 };
  }

  let correctCount = 0;
  const tokens: DictationToken[] = expWords.map((word, i) => {
    const actualWord = actWords[i];
    if (!actualWord) {
      return { word, status: "missing" };
    }
    if (normalizeWord(word) === normalizeWord(actualWord)) {
      correctCount += 1;
      return { word, actualWord, status: "correct" };
    }
    return { word, actualWord, status: "wrong" };
  });

  const accuracy = Math.round((correctCount / expWords.length) * 100);
  return { tokens, accuracy };
}

/**
 * Simple CSV parser supporting double-quoted fields.
 */
export function parseCsvLines(text: string): string[][] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line) => {
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}
