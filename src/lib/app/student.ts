/** Shapes returned by the endpoints the student area reads. */

export type Submission = {
  id: string;
  score: number | null;
  maxScore: number | null;
  grade: string | null;
  createdAt: string;
  testId: string;
  isClassTest: boolean;
  test: { title: string; subject: string; totalMarks: number | null };
};

export type TopicStat = { subject: string; topicName: string; level: string; correctCount: number; wrongCount: number };

export type Analytics = {
  subjects: {
    subject: string;
    avgScore: number;
    testsTaken: number;
    topics: TopicStat[];
    weakestTopics: TopicStat[];
    strongestTopics: TopicStat[];
  }[];
};

export type ClassroomSummary = {
  id: string;
  name: string;
  subject: string;
  level: string;
  description: string | null;
  coverImage: string | null;
  teacher: { name: string | null };
  _count: { students: number };
};

export type Question = {
  id: string;
  type: string;
  prompt: string;
  instruction: string | null;
  section: string | null;
  context: string | null;
  passage: { title: string; content: string; imageUrl: string | null } | null;
  imageUrl: string | null;
  marks: number;
  topic: string | null;
  labelMarkers: string | null;
  options: { letter: string; text: string }[];
  order: number;
};

export type SchoolRow = {
  id: string;
  name: string;
  level: string | null;
  location: string;
  studentCount: number;
  teacherCount: number;
  avgScore: number;
  stronghold: string | null;
  rank: number;
};

/** Drawn answers: worked maths and diagrams. */
export const isDrawn = (type: string) => type === "MATH" || type === "DIAGRAM_DRAW";

export const isOptional = (q: Pick<Question, "instruction" | "section">) =>
  /answer one|choose only one/i.test(q.instruction ?? "") || /choose one/i.test(q.section ?? "");

/** Topics answered wrongly at least as often as rightly, weakest first. */
export const focusTopics = (a: Analytics) =>
  a.subjects
    .flatMap((s) => s.topics)
    .filter((t) => t.wrongCount > 0 && t.wrongCount >= t.correctCount)
    .sort((x, y) => y.wrongCount - y.correctCount - (x.wrongCount - x.correctCount));
