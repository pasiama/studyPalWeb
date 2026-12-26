/** Shapes returned by the endpoints the parent area reads. */

export type DashboardChild = {
  id: string;
  name: string | null;
  school: string | null;
  level: string | null;
  class: string | null;
  avatarUrl: string | null;
  /** Average of every marked test. */
  avgScore: number;
  totalTests: number;
  status: "improving" | "attention" | "stable";
};

export type Dashboard = {
  children: DashboardChild[];
  overview: { avgScore: number; totalTests: number; strongSubjects: string[]; weakSubjects: string[] };
  recentActivity: { submissionId: string; status: string; childId: string; childName: string | null; testTitle: string; subject: string; percentage: number; createdAt: string }[];
};

export type TopicRate = { topic: string; subject: string; answers: number; rate: number };
export type ChildAnalytics = {
  summary: { grade: string; avgScore: number; totalTests: number; bestSubject: string; weakestSubject: string };
  /** Points gained or lost against the period before. 0 also means there was nothing to compare with. */
  trend: number;
  recommendations: string[];
  /** Best first. */
  subjects: { name: string; avg: number; testCount: number }[];
  /** Every test in the chosen period, newest first. */
  tests: { id: string; title: string; subject: string; percentage: number; createdAt: string; status: string }[];
  /** How many days back these numbers go, or null for a year or all time. */
  days: number | null;
  /** Years with tests in them, newest first. */
  years: number[];
  learningHabits: { practiceDays: number; testsTaken: number };
  /** Counted over every answer the child has given, whatever the period. */
  topics: { weak: TopicRate[]; strong: TopicRate[] };
  riskAlerts: { subject: string; message: string }[];
};

export type ParentMessage = {
  id: string;
  messageType: string;
  subject: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
  teacher: { name: string | null; avatarUrl: string | null };
  student: { name: string | null };
};
export type Inbox = { data: ParentMessage[]; unreadCount: number };

export type Report = {
  id: string;
  createdAt: string;
  content: string;
  student: { id: string; name: string | null; avatarUrl: string | null };
  metrics: {
    avgScore: number;
    totalTests: number;
    /** Papers not marked yet. Missing on older reports. */
    waiting?: number;
    strongSubject: string | null;
    weakSubject: string | null;
    weekStart: string;
    weekEnd: string;
    trend: string;
  } | null;
};

export const childHref = (id: string) => `/parent/insights?child=${encodeURIComponent(id)}`;

export const classAndSchool = (c: { class?: string | null; level?: string | null; school?: string | null }) =>
  [c.class ?? c.level, c.school].filter(Boolean).join(", ") || "Class not set";
