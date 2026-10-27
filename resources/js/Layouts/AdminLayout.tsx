import * as React from "react"
import { AuthenticatedLayout, NavItem } from "@/Layouts/AuthenticatedLayout"
import {
  LayoutDashboard,
  RefreshCw,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  ClipboardList,
  Building,
  Settings,
} from "lucide-react"

export interface AdminLayoutProps {
  title?: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
  customNavItems?: NavItem[]
}

export function AdminLayout({
  title = "Panel Administrator",
  subtitle,
  actions,
  children,
  customNavItems,
}: AdminLayoutProps) {
  const defaultNavItems: NavItem[] = [
    {
      title: "Dashboard",
      href: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Manajemen Guru",
      href: "/admin/teachers",
      icon: Users,
    },
    {
      title: "Manajemen Kelas",
      href: "/admin/classes",
      icon: GraduationCap,
    },
    {
      title: "Mata Pelajaran",
      href: "/admin/subjects",
      icon: BookOpen,
    },
    {
      title: "Rekap Presensi",
      href: "/admin/attendance",
      icon: CalendarCheck,
    },
    {
      title: "Sinkronisasi MDM",
      href: "#",
      icon: RefreshCw,
      badge: "Integrasi",
      disabled: true,
    },
    {
      title: "Modul CBT",
      href: "#",
      icon: ClipboardList,
      badge: "Fase TA",
      disabled: true,
    },
    {
      title: "Kalkulasi Nilai",
      href: "#",
      icon: FileSpreadsheet,
      badge: "Segera",
      disabled: true,
    },
  ]

  return (
    <AuthenticatedLayout
      title={title}
      subtitle={subtitle}
      role="yayasan_admin"
      roleBadgeText="Administrator"
      navItems={customNavItems || defaultNavItems}
      actions={actions}
    >
      {children}
    </AuthenticatedLayout>
  )
}

export default AdminLayout
