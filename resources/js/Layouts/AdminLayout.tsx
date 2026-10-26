import * as React from "react"
import { AuthenticatedLayout, NavItem } from "@/Layouts/AuthenticatedLayout"
import {
  LayoutDashboard,
  RefreshCw,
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
      title: "Sinkronisasi MDM",
      href: "/admin/mdm-sync",
      icon: RefreshCw,
      badge: "Sync",
    },
    {
      title: "Rekap Presensi",
      href: "/admin/attendance",
      icon: CalendarCheck,
    },
    {
      title: "Rekap Nilai & Rapor",
      href: "/admin/grades",
      icon: FileSpreadsheet,
    },
    {
      title: "Manajemen CBT",
      href: "/admin/cbt",
      icon: ClipboardList,
    },
    {
      title: "Data Sekolah",
      href: "/admin/schools",
      icon: Building,
    },
    {
      title: "Pengaturan",
      href: "/admin/settings",
      icon: Settings,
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
