export type Role = "student" | "teacher" | "parent" | "admin";
export type Level = "JHS" | "SHS";

export type ParentInvite = { id: string; name: string; phone: string; role: string; status: string };
export type LinkedTeacher = { id: string; name: string; phone: string; subject: string };

export type Child = {
  id: string;
  name: string | null;
  class: string | null;
  level: string | null;
  school: string | null;
  avatarUrl?: string | null;
  totalTests: number;
  avgScore: number;
};

/** The parts of `GET /auth/me` the web app uses. */
export type User = {
  id: string;
  email: string;
  role: Role;
  createdAt?: string;
  name: string | null;
  phone?: string | null;
  level?: string | null;
  class?: string | null;
  course?: string | null;
  school?: string | null;
  avatarUrl?: string | null;
  schoolId?: string | null;
  referralCode?: string | null;
  referralCount?: number;
  parents?: ParentInvite[];
  teachers?: LinkedTeacher[];
  setupComplete?: boolean;
  totalTests?: number;
  avgScore?: number;
  bestSubject?: string;
  weakestSubject?: string;
  lastScore?: string;
  lastTestTitle?: string | null;
  studentLinks?: { student: Child }[];
};

/** What a parent has chosen to be sent. */
export type NotificationPrefs = { sms: boolean; email: boolean; teacherMessages: boolean; aiReports: boolean };

export type AuthResult = {
  success: true;
  data: { accessToken: string; refreshToken: string; user: User };
};
