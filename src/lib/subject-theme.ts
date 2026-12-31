export interface SubjectTheme {
  accentBar: string;
  iconBg: string;
  iconText: string;
  hoverBorder: string;
  glow: string;
}

const DEFAULT_THEME: SubjectTheme = {
  accentBar: "from-[#F0B429] to-[#D97706]",
  iconBg: "bg-[#FDE68A] border-2 border-[#1A1814]",
  iconText: "text-[#1A1814]",
  hoverBorder: "hover:border-[#1A1814]",
  glow: "",
};

const SUBJECT_THEMES: Record<string, SubjectTheme> = {
  sat: {
    accentBar: "from-[#3B5998] to-[#2B4375]",
    iconBg: "bg-[#D5E1F5] border-2 border-[#1A1814]",
    iconText: "text-[#1E335C]",
    hoverBorder: "hover:border-[#1A1814]",
    glow: "",
  },
  ielts: {
    accentBar: "from-[#F0B429] to-[#D97706]",
    iconBg: "bg-[#FCE588] border-2 border-[#1A1814]",
    iconText: "text-[#1A1814]",
    hoverBorder: "hover:border-[#1A1814]",
    glow: "",
  },
  "tieng-anh-co-ban": {
    accentBar: "from-[#3E7D5E] to-[#2D5F46]",
    iconBg: "bg-[#CFE6D9] border-2 border-[#1A1814]",
    iconText: "text-[#1B4A33]",
    hoverBorder: "hover:border-[#1A1814]",
    glow: "",
  },
  "tieng-anh-cambridge": {
    accentBar: "from-[#2D7D8C] to-[#1F5E6B]",
    iconBg: "bg-[#CCE7EC] border-2 border-[#1A1814]",
    iconText: "text-[#14434C]",
    hoverBorder: "hover:border-[#1A1814]",
    glow: "",
  },
  "tieng-anh-hsg": {
    accentBar: "from-[#7B4B94] to-[#5C3570]",
    iconBg: "bg-[#E6D6F0] border-2 border-[#1A1814]",
    iconText: "text-[#401F52]",
    hoverBorder: "hover:border-[#1A1814]",
    glow: "",
  },
  "tu-vung-chung": {
    accentBar: "from-[#C84B31] to-[#A63A23]",
    iconBg: "bg-[#FADBD4] border-2 border-[#1A1814]",
    iconText: "text-[#7A2312]",
    hoverBorder: "hover:border-[#1A1814]",
    glow: "",
  },
};

export function getSubjectTheme(slug: string): SubjectTheme {
  return SUBJECT_THEMES[slug] ?? DEFAULT_THEME;
}
