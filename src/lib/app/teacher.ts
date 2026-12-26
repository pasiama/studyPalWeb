/** Shapes and wording shared by the teacher area. */

export type ClassSummary = {
  id: string;
  name: string;
  subject: string;
  topic: string | null;
  level: string;
  academicYear: string | null;
  coverImage: string | null;
  inviteCode: string;
  studentCount: number;
  /** Assigned tests that aren't past their due date. */
  activeTests: number;
};

export type ClassStudent = { studentId: string; student: { id: string; name: string | null; email: string; avatarUrl: string | null } };
export type ClassNote = { id: string; title: string; fileUrl: string | null; content: string | null; createdAt: string };
export type Classroom = {
  id: string;
  name: string;
  subject: string;
  level: string;
  description: string | null;
  inviteCode: string;
  students: ClassStudent[];
  notes: ClassNote[];
  assignedTests: { id: string; dueDate: string | null; test: { id: string; title: string; status: string; teacherId: string | null } }[];
};

export type Quiz = {
  id: string;
  title: string;
  subject: string;
  level: string;
  duration: number;
  status: string;
  category: string;
  questionCount: number;
  submissionCount: number;
  /** Papers with answers still to be marked. */
  pendingCount: number;
  classrooms: { id: string; name: string }[];
  createdAt: string;
};

/** A question as the backend saves it on a quiz. */
export type NewQuestion = {
  type: string;
  prompt: string;
  topic?: string;
  marks: number;
  options?: { letter: string; text: string }[];
  correctAnswer?: string;
  explanation?: string;
};

export const LEVELS = ["JHS", "SHS"] as const;

/** The subjects the quiz writer has topics for, then others taught in JHS and SHS. */
export const SUBJECTS = [
  "Mathematics", "English Language", "Integrated Science", "Social Studies", "RME", "Computing", "Creative Arts", "Career Technology",
  "Pre-Technical Skills", "French", "Asante Twi", "Biology", "Chemistry", "Physics", "Economics", "Elective Biology", "Elective Chemistry",
  "Elective Mathematics", "Elective Physics", "Geography", "Government", "History", "ICT", "Literature in English",
];

export const QUALIFICATIONS = ["Diploma", "Degree", "Masters", "PhD", "Other"];
export const EXPERIENCE = ["1-2 years", "3-5 years", "6-10 years", "10+ years"];

export const DIFFICULTY = [{ value: "EASY", label: "Easy" }, { value: "MEDIUM", label: "Medium" }, { value: "HARD", label: "Hard" }, { value: "EXAM_STANDARD", label: "BECE or WASSCE standard" }];

const STATUS: Record<string, string> = { DRAFT: "Draft", PUBLISHED: "Open", ARCHIVED: "Closed" };
export const quizStatus = (status: string) => STATUS[status] ?? "Open";

export const QUESTION_TYPES: Record<string, string> = {
  MCQ: "Multiple choice",
  TRUE_FALSE: "True or false",
  FILL_GAP: "Fill in the gap",
  SCQ: "Short answer",
  SHORT_ANSWER: "Short answer",
  ESSAY: "Essay",
  THEORY: "Theory",
  MATH: "Worked maths",
  DIAGRAM_DRAW: "Drawing",
  DIAGRAM_LABEL: "Label a diagram",
};

export const fileKind = (url: string) => url.split("?")[0].match(/\.(\w{2,5})$/)?.[1].toUpperCase() ?? "File";

export const form = (fields: Record<string, string | File | File[] | undefined | null>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) value.forEach((f) => data.append(key, f));
    else if (value) data.append(key, value);
  }
  return data;
};

export type Lesson = {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  topic: string;
  level: string;
  createdAt: string;
  attachments: { id: string; type: string; url: string; title: string | null }[];
  classroom: { name: string } | null;
};

export type PastPaper = {
  id: string;
  title: string;
  originalFilename: string;
  subject: string | null;
  level: string | null;
  year: number | null;
  paper: number | null;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  processingError: string | null;
  importedTestId: string | null;
  createdAt: string;
};
export const isReading = (d: Pick<PastPaper, "status">) => d.status === "PENDING" || d.status === "PROCESSING";
export const paperStatus = (d: PastPaper) =>
  isReading(d) ? "Reading the paper" : d.status === "FAILED" ? "Couldn't be read" : d.importedTestId ? "Made into a quiz" : "Ready";
