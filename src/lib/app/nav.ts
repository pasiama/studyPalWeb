import {
  BadgeCheck, BarChart3, BookOpen, BookOpenCheck, ClipboardList, Coins, FileText, Gift, Home, Library, MessageSquare,
  NotebookPen, PencilLine, School, Sparkles, StickyNote, Store, Trophy, User, Users, Video, type LucideIcon,
} from "lucide-react";
import type { Area } from "./routes";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Flip to true when the page ships; until then it shows a "not ready yet" page. */
  ready?: boolean;
  /** Shown in the bottom bar on phones, matching the mobile app's tabs. */
  tab?: boolean;
};

export const NAV: Record<Area, { title?: string; items: NavItem[] }[]> = {
  student: [
    { items: [{ label: "Home", href: "/student", icon: Home, ready: true, tab: true }] },
    {
      title: "Learn",
      items: [
        { label: "Past questions", href: "/student/past-questions", icon: FileText, ready: true, tab: true },
        { label: "Practice", href: "/student/practice", icon: PencilLine, ready: true, tab: true },
        { label: "Library", href: "/student/library", icon: Library, ready: true },
        { label: "My notes", href: "/student/notes", icon: StickyNote, ready: true },
        { label: "Classrooms", href: "/student/classrooms", icon: Users, ready: true },
        { label: "Messages", href: "/student/messages", icon: MessageSquare, ready: true },
      ],
    },
    {
      title: "Results",
      items: [
        { label: "Progress", href: "/student/progress", icon: BarChart3, ready: true, tab: true },
        { label: "Schools", href: "/student/schools", icon: School, ready: true },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "AI credits", href: "/student/credits", icon: Coins, ready: true },
        { label: "Refer and earn", href: "/student/referrals", icon: Gift, ready: true },
        { label: "Profile", href: "/student/profile", icon: User, ready: true, tab: true },
      ],
    },
  ],
  teacher: [
    { items: [{ label: "Home", href: "/teacher", icon: Home, ready: true, tab: true }] },
    {
      title: "Teach",
      items: [
        { label: "Classrooms", href: "/teacher/classrooms", icon: Users, ready: true, tab: true },
        { label: "Quizzes", href: "/teacher/quizzes", icon: ClipboardList, ready: true, tab: true },
        { label: "Lessons", href: "/teacher/lessons", icon: NotebookPen, ready: true },
        { label: "Messages", href: "/teacher/messages", icon: MessageSquare, ready: true },
        { label: "Live classes", href: "/teacher/live", icon: Video, ready: true },
      ],
    },
    {
      title: "Content",
      items: [
        { label: "Syllabus", href: "/teacher/syllabus", icon: BookOpenCheck, ready: true },
        { label: "Lesson notes", href: "/teacher/library", icon: Library, ready: true },
        { label: "Question bank", href: "/teacher/question-bank", icon: BookOpen, ready: true },
        { label: "Past papers", href: "/teacher/past-papers", icon: FileText, ready: true },
        { label: "AI assistant", href: "/teacher/assistant", icon: Sparkles, ready: true },
        { label: "Marketplace", href: "/teacher/marketplace", icon: Store, ready: true },
      ],
    },
    {
      title: "Results",
      items: [
        { label: "Analytics", href: "/teacher/analytics", icon: BarChart3, ready: true },
        { label: "Rankings", href: "/teacher/rankings", icon: Trophy, ready: true },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "AI credits", href: "/teacher/credits", icon: Coins, ready: true },
        { label: "Plans", href: "/teacher/plans", icon: BadgeCheck, ready: true },
        { label: "Refer and earn", href: "/teacher/referrals", icon: Gift, ready: true },
        { label: "Profile", href: "/teacher/profile", icon: User, ready: true, tab: true },
      ],
    },
  ],
  parent: [
    {
      items: [
        { label: "Home", href: "/parent", icon: Home, ready: true, tab: true },
        { label: "Insights", href: "/parent/insights", icon: BarChart3, ready: true, tab: true },
        { label: "Messages", href: "/parent/messages", icon: MessageSquare, ready: true, tab: true },
        { label: "Reports", href: "/parent/reports", icon: FileText, ready: true },
        { label: "Profile", href: "/parent/profile", icon: User, ready: true, tab: true },
      ],
    },
  ],
};

export const navItems = (area: Area) => NAV[area].flatMap((g) => g.items);

export const isActive = (item: NavItem, area: Area, pathname: string) =>
  item.href === `/${area}` ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
