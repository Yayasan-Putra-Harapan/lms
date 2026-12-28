import * as React from "react"
import { usePage } from "@inertiajs/react"
import { AuthenticatedLayout, NavItem } from "@/Layouts/AuthenticatedLayout"
import {
  LayoutDashboard,
  RefreshCw,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  Building2,
  Presentation,
} from "lucide-react"
import { PageProps } from "@/types"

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
  const { props } = usePage<PageProps>()
  const user = props.auth?.user
  const isYayasanAdmin = user?.role === "yayasan_admin"

  const yayasanNavItems: NavItem[] = [
    {
      title: "Ringkasan Eksekutif",
      href: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Data Guru Yayasan",
      href: "/admin/teachers",
      icon: Users,
    },
    {
      title: "Rombel & Siswa",
      href: "/admin/classes",
      icon: GraduationCap,
    },
    {
      title: "Mata Pelajaran & Kurikulum",
      href: "/admin/subjects",
      icon: BookOpen,
    },
    {
      title: "Rekap Presensi",
      href: "/admin/attendance",
      icon: CalendarCheck,
    },
    {
      title: "Pelatihan Guru",
      href: "/admin/trainings",
      icon: Presentation,
    },
    {
      title: "Kalkulasi Nilai",
      href: "#",
      icon: FileSpreadsheet,
      badge: "Segera",
      disabled: true,
    },
  ]

  const schoolNavItems: NavItem[] = [
    {
      title: "Dashboard Sekolah",
      href: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Guru & Tenaga Pendidik",
      href: "/admin/teachers",
      icon: Users,
    },
    {
      title: "Rombongan Belajar",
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
      title: "Pelatihan Guru",
      href: "/admin/trainings",
      icon: Presentation,
    },
    {
      title: "Kalkulasi Nilai",
      href: "#",
      icon: FileSpreadsheet,
      badge: "Segera",
      disabled: true,
    },
  ]

  const navItems = customNavItems || (isYayasanAdmin ? yayasanNavItems : schoolNavItems)
  const roleBadgeText = isYayasanAdmin
    ? "Admin Yayasan"
    : user?.school_name
      ? `Admin ${user.school_name}`
      : "Admin Sekolah"

  return (
    <AuthenticatedLayout
      title={title}
      subtitle={subtitle}
      role={user?.role || (isYayasanAdmin ? "yayasan_admin" : "school_admin")}
      roleBadgeText={roleBadgeText}
      navItems={navItems}
      actions={actions}
    >
      {children}
    </AuthenticatedLayout>
  )
}

export default AdminLayout
