"use client";

export interface ReadingQuestionLite {
  id: string;
  type: string;
  skillTag?: string | null;
  options: { value: string; label: string }[] | null;
}

export interface ReadingSectionGroup<T extends ReadingQuestionLite> {
  key: string;
  startNum: number;
  endNum: number;
  title: string;
  instruction: string;
  badge: string;
  optionsBox: {
    title: string;
    reusable: boolean;
    options: { value: string; label: string }[];
  } | null;
  items: { q: T; idx: number }[];
}

function describeSection(q: ReadingQuestionLite): {
  groupKey: string;
  badge: string;
  instruction: string;
} {
  const skill = (q.skillTag ?? "").trim().toLowerCase();

  if (q.type === "TRUE_FALSE_NOT_GIVEN") {
    return {
      groupKey: "TFNG",
      badge: "TRUE / FALSE / NOT GIVEN",
      instruction:
        "Do the following statements agree with the information given in the passage? Choose TRUE, FALSE or NOT GIVEN.",
    };
  }

  if (q.type === "YES_NO_NOT_GIVEN") {
    return {
      groupKey: "YNNG",
      badge: "YES / NO / NOT GIVEN",
      instruction:
        "Do the following statements agree with the views/claims of the writer? Choose YES, NO or NOT GIVEN.",
    };
  }

  if (q.type === "MULTI_SELECT") {
    return {
      groupKey: "MULTI_SELECT",
      badge: "Multiple Choice (Multi)",
      instruction: "Choose all correct letters for each question below.",
    };
  }

  if (q.type === "MULTIPLE_CHOICE") {
    return {
      groupKey: "MULTIPLE_CHOICE",
      badge: "Multiple Choice",
      instruction: "Choose the correct letter, A, B, C or D.",
    };
  }

  if (q.type === "MATCHING") {
    if (skill.includes("heading")) {
      return {
        groupKey: "MATCHING_HEADING",
        badge: "Matching Headings",
        instruction:
          "Choose the correct heading for each paragraph from the list of headings below.",
      };
    }
    if (skill.includes("ending")) {
      return {
        groupKey: "MATCHING_ENDING",
        badge: "Matching Sentence Endings",
        instruction: "Complete each sentence with the correct ending below.",
      };
    }
    if (skill.includes("feature")) {
      return {
        groupKey: "MATCHING_FEATURE",
        badge: "Matching Features",
        instruction:
          "Match each statement with the correct option below. You may use any letter more than once.",
      };
    }
    if (skill.includes("information")) {
      return {
        groupKey: "MATCHING_INFO",
        badge: "Matching Information",
        instruction:
          "Which paragraph/chapter contains the following information? You may use any letter more than once.",
      };
    }
    return {
      groupKey: "MATCHING_OTHER",
      badge: q.skillTag?.trim() || "Matching",
      instruction: "Match each item with the correct option below.",
    };
  }

  if (q.type === "FILL_BLANK") {
    if (skill.includes("summary")) {
      return {
        groupKey: "FILL_SUMMARY",
        badge: "Summary Completion",
        instruction:
          "Complete the summary below using words from the passage.",
      };
    }
    if (skill.includes("flow")) {
      return {
        groupKey: "FILL_FLOW",
        badge: "Flow Chart Completion",
        instruction:
          "Complete the flow chart below using words from the passage.",
      };
    }
    if (skill.includes("table")) {
      return {
        groupKey: "FILL_TABLE",
        badge: "Table Completion",
        instruction: "Complete the table below using words from the passage.",
      };
    }
    if (skill.includes("note")) {
      return {
        groupKey: "FILL_NOTE",
        badge: "Note Completion",
        instruction: "Complete the notes below using words from the passage.",
      };
    }
    if (skill.includes("short")) {
      return {
        groupKey: "FILL_SHORT",
        badge: "Short Answer",
        instruction:
          "Answer the questions below using words from the passage.",
      };
    }
    return {
      groupKey: "FILL_BLANK",
      badge: q.skillTag?.trim() || "Completion",
      instruction: "Write your answer using words from the passage.",
    };
  }

  if (q.type === "WRITING") {
    return {
      groupKey: "WRITING",
      badge: "IELTS Writing",
      instruction: "Write your response clearly in the editor below.",
    };
  }

  if (q.type === "SPEAKING") {
    return {
      groupKey: "SPEAKING",
      badge: "IELTS Speaking",
      instruction: "Prepare your ideas and record your spoken response.",
    };
  }

  return {
    groupKey: q.type,
    badge: q.skillTag?.trim() || q.type,
    instruction: "",
  };
}

/**
 * Groups consecutive questions inside a Passage/Part into authentic IELTS task sections,
 * placing any separate options box (List of Headings / Sentence Endings / Categories)
 * directly above the exact questions it belongs to.
 */
export function groupReadingQuestions<T extends ReadingQuestionLite>(
  items: { q: T; idx: number }[]
): ReadingSectionGroup<T>[] {
  const sections: ReadingSectionGroup<T>[] = [];

  for (const item of items) {
    const desc = describeSection(item.q);
    const last = sections[sections.length - 1];

    if (last && last.key === desc.groupKey) {
      last.items.push(item);
      last.endNum = item.idx + 1;
      last.title =
        last.startNum === last.endNum
          ? `Question ${last.startNum}`
          : `Questions ${last.startNum}–${last.endNum}`;
      continue;
    }

    let optionsBox: ReadingSectionGroup<T>["optionsBox"] = null;
    if (
      item.q.type === "MATCHING" &&
      item.q.options &&
      item.q.options.length > 0
    ) {
      const isTrivial = item.q.options.every((o) =>
        /^[A-Z]\.\s*(Paragraph\s+[A-Z]|Chapter\s+\d+|Section\s+[A-Z])$/i.test(
          o.label.trim()
        )
      );
      if (!isTrivial) {
        const skill = (item.q.skillTag ?? "").toLowerCase();
        const isHeading = skill.includes("heading");
        const isEnding = skill.includes("ending");
        optionsBox = {
          title: isHeading
            ? "List of Headings"
            : isEnding
              ? "List of Sentence Endings"
              : skill.includes("feature")
                ? "List of Categories"
                : "List of Options",
          reusable: !isHeading && !isEnding,
          options: item.q.options,
        };
      }
    }

    const num = item.idx + 1;
    sections.push({
      key: desc.groupKey,
      startNum: num,
      endNum: num,
      title: `Question ${num}`,
      badge: desc.badge,
      instruction: desc.instruction,
      optionsBox,
      items: [item],
    });
  }

  return sections;
}

export function IeltsSectionHeader<T extends ReadingQuestionLite>({
  section,
  answers,
}: {
  section: ReadingSectionGroup<T>;
  answers: Record<string, string>;
}) {
  const usedKeys = section.optionsBox
    ? new Set(
        section.items
          .map(({ q }) => (answers[q.id] ?? "").trim().toLowerCase())
          .filter(Boolean)
      )
    : new Set<string>();

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[var(--text-primary)]">
          {section.title}
        </h3>
        <span className="rounded-md border border-[var(--color-accent)] bg-[var(--color-primary-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
          {section.badge}
        </span>
      </div>

      {section.instruction && (
        <p className="text-xs italic leading-relaxed text-[var(--text-secondary)]">
          {section.instruction}
        </p>
      )}

      {section.optionsBox && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-accent)]">
              {section.optionsBox.title}
            </span>
            {section.optionsBox.reusable ? (
              <span className="text-[11px] text-[var(--text-muted)]">
                Có thể dùng lại đáp án
              </span>
            ) : (
              <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                Đã dùng: {usedKeys.size}/{section.optionsBox.options.length}
              </span>
            )}
          </div>
          <ul className="space-y-1.5">
            {section.optionsBox.options.map((opt) => {
              const isUsed =
                !section.optionsBox!.reusable &&
                usedKeys.has(opt.value.toLowerCase());
              return (
                <li
                  key={opt.value}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                    isUsed
                      ? "border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-muted)] line-through"
                      : "border-[var(--border-default)] bg-[var(--bg-page)] font-medium text-[var(--text-primary)]"
                  }`}
                >
                  <span>{opt.label}</span>
                  {isUsed && (
                    <span className="shrink-0 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold no-underline text-[var(--status-correct-text)]">
                      Đã chọn
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
