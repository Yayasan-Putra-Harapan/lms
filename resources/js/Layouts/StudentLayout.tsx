import * as React from "react"
import { AuthenticatedLayout, NavItem } from "@/Layouts/AuthenticatedLayout"
import {
  LayoutDashboard,
  MonitorPlay,
  Calendar,
  FileText,
} from "lucide-react"

export interface StudentLayoutProps {
  title?: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
  customNavItems?: NavItem[]
}

export function StudentLayout({
  title = "Portal Siswa",
  subtitle,
  actions,
  children,
  customNavItems,
}: StudentLayoutProps) {
  const defaultNavItems: NavItem[] = [
    {
      title: "Beranda",
      href: "/student/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Ujian CBT",
      href: "/student/cbt",
      icon: MonitorPlay,
      badge: "CBT",
    },
    {
      title: "Kehadiran Saya",
      href: "/student/attendance",
      icon: Calendar,
    },
    {
      title: "Nilai & Rapor",
      href: "/student/grades",
      icon: FileText,
    },
  ]

  return (
    <AuthenticatedLayout
      title={title}
      subtitle={subtitle}
      role="student"
      roleBadgeText="Siswa"
      navItems={customNavItems || defaultNavItems}
      actions={actions}
    >
      {children}
    </AuthenticatedLayout>
  )
}

export default StudentLayout
