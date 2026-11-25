import * as React from "react"
import { AuthenticatedLayout, NavItem } from "@/Layouts/AuthenticatedLayout"
import {
  LayoutDashboard,
  UserCheck,
  Library,
  BookOpen,
  Activity,
  CheckSquare,
  Award,
} from "lucide-react"

export interface TeacherLayoutProps {
  title?: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
  customNavItems?: NavItem[]
}

export function TeacherLayout({
  title = "Portal Guru",
  subtitle,
  actions,
  children,
  customNavItems,
}: TeacherLayoutProps) {
  const defaultNavItems: NavItem[] = [
    {
      title: "Dashboard",
      href: "/teacher/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Presensi Harian",
      href: "/teacher/attendance",
      icon: UserCheck,
    },
    {
      title: "Manajemen Pembelajaran",
      href: "/teacher/learning",
      icon: BookOpen,
    },
    {
      title: "Bank Soal Induk",
      href: "/teacher/question-bank",
      icon: Library,
    },
    {
      title: "Jadwal & Sesi Ujian",
      href: "/teacher/exams",
      icon: BookOpen,
    },
    {
      title: "Monitoring CBT",
      href: "/teacher/cbt-monitoring",
      icon: Activity,
      badge: "Live",
    },
    {
      title: "Koreksi Esai",
      href: "/teacher/essay-grading",
      icon: CheckSquare,
    },
    {
      title: "Kalkulasi Nilai",
      href: "/teacher/grades",
      icon: Award,
    },
  ]

  return (
    <AuthenticatedLayout
      title={title}
      subtitle={subtitle}
      role="teacher"
      roleBadgeText="Guru / Pengawas"
      navItems={customNavItems || defaultNavItems}
      actions={actions}
    >
      {children}
    </AuthenticatedLayout>
  )
}

export default TeacherLayout
