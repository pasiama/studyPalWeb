import {
  BarChart3, BookOpen, ClipboardList, Coins, FileText, Gift, Home, Library, MessageSquare,
  NotebookPen, PencilLine, School, Sparkles, Store, Trophy, User, Users, type LucideIcon,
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
        { label: "Practice", href: "/student/practice", icon: PencilLine, ready: true, tab: true },
        { label: "Library", href: "/student/library", icon: Library, ready: true },
        { label: "Classrooms", href: "/student/classrooms", icon: Users, ready: true },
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
        { label: "Classrooms", href: "/teacher/classrooms", icon: Users, tab: true },
        { label: "Quizzes", href: "/teacher/quizzes", icon: ClipboardList, tab: true },
        { label: "Lessons", href: "/teacher/lessons", icon: NotebookPen },
        { label: "Messages", href: "/teacher/messages", icon: MessageSquare },
      ],
    },
    {
      title: "Content",
      items: [
        { label: "Question bank", href: "/teacher/question-bank", icon: BookOpen },
        { label: "Past papers", href: "/teacher/past-papers", icon: FileText },
        { label: "AI assistant", href: "/teacher/assistant", icon: Sparkles },
        { label: "Marketplace", href: "/teacher/marketplace", icon: Store },
      ],
    },
    {
      title: "Results",
      items: [
        { label: "Analytics", href: "/teacher/analytics", icon: BarChart3 },
        { label: "Rankings", href: "/teacher/rankings", icon: Trophy },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Refer and earn", href: "/teacher/referrals", icon: Gift },
        { label: "Profile", href: "/teacher/profile", icon: User, tab: true },
      ],
    },
  ],
  parent: [
    {
      items: [
        { label: "Home", href: "/parent", icon: Home, ready: true, tab: true },
        { label: "Insights", href: "/parent/insights", icon: BarChart3, tab: true },
        { label: "Messages", href: "/parent/messages", icon: MessageSquare, tab: true },
        { label: "Reports", href: "/parent/reports", icon: FileText },
        { label: "Profile", href: "/parent/profile", icon: User, tab: true },
      ],
    },
  ],
};

export const navItems = (area: Area) => NAV[area].flatMap((g) => g.items);

export const isActive = (item: NavItem, area: Area, pathname: string) =>
  item.href === `/${area}` ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
