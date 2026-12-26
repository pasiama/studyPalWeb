/** Shapes returned by the endpoints the parent area reads. */

export type DashboardChild = {
  id: string;
  name: string | null;
  school: string | null;
  level: string | null;
  class: string | null;
  avatarUrl: string | null;
  /** Average of the latest 20 tests. */
  avgScore: number;
  totalTests: number;
  status: "improving" | "attention" | "stable";
};

export type Dashboard = {
  children: DashboardChild[];
  recentActivity: { childId: string; childName: string | null; testTitle: string; subject: string; percentage: number; createdAt: string }[];
};

export type ChildAnalytics = {
  summary: { avgScore: number; totalTests: number; bestSubject: string; weakestSubject: string };
  /** Points gained or lost against the period before. 0 also means there was nothing to compare with. */
  trend: number;
  recommendations: string[];
  /** Best first. */
  subjects: { name: string; avg: number; testCount: number }[];
  progressData: { date: string; score: number }[];
  recentTests: { id: string; title: string; subject: string; percentage: number; createdAt: string }[];
  learningHabits: { practiceDays: number; testsTaken: number };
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
