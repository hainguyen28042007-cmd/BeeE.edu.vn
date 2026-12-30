export interface SubjectTheme {
  accentBar: string;
  iconBg: string;
  iconText: string;
  hoverBorder: string;
  glow: string;
}

const DEFAULT_THEME: SubjectTheme = {
  accentBar: "from-amber-400 to-yellow-500",
  iconBg: "bg-amber-100 dark:bg-amber-950/60",
  iconText: "text-amber-600 dark:text-amber-400",
  hoverBorder: "hover:border-amber-400",
  glow: "hover:shadow-amber-500/10",
};

const SUBJECT_THEMES: Record<string, SubjectTheme> = {
  sat: {
    accentBar: "from-indigo-500 to-blue-600",
    iconBg: "bg-indigo-100/90",
    iconText: "text-indigo-700",
    hoverBorder: "hover:border-indigo-400",
    glow: "hover:shadow-indigo-500/15",
  },
  ielts: {
    accentBar: "from-amber-400 to-orange-500",
    iconBg: "bg-amber-100/90",
    iconText: "text-amber-700",
    hoverBorder: "hover:border-amber-400",
    glow: "hover:shadow-amber-500/20",
  },
  "tieng-anh-co-ban": {
    accentBar: "from-emerald-400 to-teal-500",
    iconBg: "bg-emerald-100/90",
    iconText: "text-emerald-700",
    hoverBorder: "hover:border-emerald-400",
    glow: "hover:shadow-emerald-500/15",
  },
  "tieng-anh-cambridge": {
    accentBar: "from-sky-400 to-cyan-500",
    iconBg: "bg-sky-100/90",
    iconText: "text-sky-700",
    hoverBorder: "hover:border-sky-400",
    glow: "hover:shadow-sky-500/15",
  },
  "tieng-anh-hsg": {
    accentBar: "from-violet-500 to-purple-600",
    iconBg: "bg-violet-100/90",
    iconText: "text-violet-700",
    hoverBorder: "hover:border-violet-400",
    glow: "hover:shadow-violet-500/15",
  },
  "tu-vung-chung": {
    accentBar: "from-rose-400 to-pink-500",
    iconBg: "bg-rose-100/90",
    iconText: "text-rose-700",
    hoverBorder: "hover:border-rose-400",
    glow: "hover:shadow-rose-500/15",
  },
};

export function getSubjectTheme(slug: string): SubjectTheme {
  return SUBJECT_THEMES[slug] ?? DEFAULT_THEME;
}
