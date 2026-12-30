import { API_URL } from "./config";
import type { Area } from "./routes";
import { CLASSES } from "./syllabus";

/** StudyPal's own lessons, as `/notes` returns them. Only teachers get `status` and `teacher`. */
/** One of the Ghanaian languages. Each student studies one. */
export type Language = { slug: string; name: string };
/** Only the Ghanaian Language subject has `language`: the chosen one, or null until there is one. */
export type NotesSubject = { slug: string; name: string; language?: Language | null; classes: { number: number; name: string; lessons: number }[] };
export type LessonStatus = "review" | "published";
export type LessonSummary = { id: string; title: string; intro: string; minutes: number; status?: LessonStatus };
export type Course = {
  slug: string;
  name: string;
  classNumber: number;
  className: string;
  /** Only for the Ghanaian languages. */
  language?: Language | null;
  languages?: Language[];
  strands: { number: number; title: string; topics: { number: number; title: string; lessons: LessonSummary[] }[] }[];
};

export type Figure = { type: "figure"; src: string; alt: string; caption: string; credit?: string; creditUrl?: string; width: number; height: number; photo?: boolean };
/** How a question is solved. In a step, each line after the first is a line of working, such as "12 ÷ 4 = 3". */
export type Working = { figure?: Figure; steps?: string[]; solutionFigure?: Figure };
export type Block =
  | { type: "text" | "heading"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "table"; caption?: string; head: string[]; rows: string[][] }
  | Figure
  | { type: "callout"; kind: "think" | "careful" | "life" | "remember"; title: string; text: string }
  | { type: "activity"; title: string; need: string[]; steps: string[]; see: string; why: string; safety?: string }
  | ({ type: "example"; title: string; question: string; steps: string[]; answer: string } & Working);

export type LessonQuestion = ({ q: string; options: string[]; answer: number; why: string } | { q: string; options?: undefined; answer: string }) & Working;
export type TeacherGuide = {
  code: string;
  indicator: string;
  at: string;
  start: string;
  plan: [string, string][];
  watch: string[];
  support: string;
  stretch: string;
  noKit?: string;
};
/** Something to know by heart. */
export type Formula = { name: string; formula: string; note?: string };
export type NotesLesson = {
  id: string;
  title: string;
  intro: string;
  minutes: number;
  subject: string;
  class: number;
  subjectName: string;
  className: string;
  strandTitle: string;
  topicTitle: string;
  blocks: Block[];
  words: { term: string; meaning: string }[];
  questions: LessonQuestion[];
  formulas: Formula[];
  /** From the other lessons of the same topic. */
  topicFormulas: { id: string; title: string; formulas: Formula[] }[];
  previous: { id: string; title: string } | null;
  next: { id: string; title: string } | null;
  status?: LessonStatus;
  teacher?: TeacherGuide;
};
export type Review = { id: string; verdict: "GOOD" | "CHANGE"; comment: string; updatedAt: string; by: string; school: string | null; mine: boolean };

export const GHANAIAN = "ghanaian-language";
const LANGUAGES = ["asante-twi", "akuapem-twi", "fante", "ga", "ewe"];
/** Devices have no voice for the Ghanaian languages, and an English voice says the words wrongly. */
export const hasVoice = (subject: string | undefined) => !LANGUAGES.includes(subject ?? "");

export const noteFigureUrl = (src: string) => `${API_URL}/notes/figures/${src}`;
export const courseHref = (area: Area, subject: string, cls: number) => `/${area}/library/course/${subject}/${cls}`;

/** Basic 7, 8 or 9 from a profile's class, such as "JHS1", "JHS 2" or "Basic 9". */
export function classOf(value: string | null | undefined): number | null {
  const n = Number(value?.match(/\d+/)?.[0]);
  return CLASSES.includes(n) ? n : n >= 1 && n <= 3 && !/SHS/i.test(value ?? "") ? n + 6 : null;
}
