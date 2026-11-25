import * as React from "react"
import { Link, router, usePage } from "@inertiajs/react"
import {
  Menu,
  X,
  Moon,
  Sun,
  LogOut,
  GraduationCap,
  Building2,
  Bell,
  ChevronRight,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Alert } from "@/components/Alert"
import { ConfirmModal } from "@/components/ConfirmModal"
import { PageProps, UserRole } from "@/types"

export interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string | number
  active?: boolean
  disabled?: boolean
}

export interface AuthenticatedLayoutProps {
  title?: string
  subtitle?: string
  role?: UserRole
  roleBadgeText?: string
  navItems?: NavItem[]
  actions?: React.ReactNode
  children: React.ReactNode
}

export function AuthenticatedLayout({
  title,
  subtitle,
  role = "teacher",
  roleBadgeText,
  navItems = [],
  actions,
  children,
}: AuthenticatedLayoutProps) {
  const { props } = usePage<PageProps>()
  const user = props.auth?.user || {
    id: 1,
    name: "Pengguna LMS",
    email: "user@yayasan.sch.id",
    role: role,
    school_name: "SMP Putra Harapan",
  }

  const flash = props.flash

  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  const [isDarkMode, setIsDarkMode] = React.useState(false)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = React.useState(false)
  const [isLoggingOut, setIsLoggingOut] = React.useState(false)

  const handleLogout = () => {
    setIsLoggingOut(true)
    router.post("/logout", {}, {
      onFinish: () => {
        setIsLoggingOut(false)
        setIsLogoutModalOpen(false)
      },
    })
  }

  // Initialize theme from document or localStorage
  React.useEffect(() => {
    const isDark =
      localStorage.theme === "dark" ||
      (!("theme" in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
    setIsDarkMode(isDark)
    if (isDark) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [])

  const toggleTheme = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove("dark")
      localStorage.theme = "light"
      setIsDarkMode(false)
    } else {
      document.documentElement.classList.add("dark")
      localStorage.theme = "dark"
      setIsDarkMode(true)
    }
  }

  const roleLabels: Record<UserRole, { label: string; variant: "default" | "secondary" | "outline" }> = {
    yayasan_admin: { label: "Admin Yayasan", variant: "default" },
    school_admin: { label: "Admin Sekolah", variant: "secondary" },
    teacher: { label: "Guru / Pengawas", variant: "outline" },
    student: { label: "Siswa", variant: "secondary" },
  }

  const currentRole = user.role || role
  const roleDisplay = roleBadgeText || roleLabels[currentRole]?.label || "Pengguna"
  const currentPath = typeof window !== "undefined" ? window.location.pathname : ""

  return (
    <div className="min-h-screen bg-muted/20 text-foreground flex flex-col antialiased">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-card border-r border-border transform transition-transform duration-200 ease-in-out flex flex-col lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand & School Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-border">
          <Link href="/" className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
              <GraduationCap className="size-5" />
            </div>
            <div>
              <div className="font-semibold text-sm leading-tight tracking-tight">
                LMS Putra Harapan
              </div>
              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Building2 className="size-3" />
                <span className="truncate max-w-[140px]">
                  {user.school_name || "Yayasan Putra Harapan"}
                </span>
              </div>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1 rounded-md text-muted-foreground hover:bg-muted lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Menu Navigasi
          </div>
          {navItems.map((item, index) => {
            const isActive =
              item.active !== undefined
                ? item.active
                : currentPath.startsWith(item.href) && item.href !== "#"

            const Icon = item.icon

            if (item.disabled) {
              return (
                <div
                  key={index}
                  className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground/50 cursor-not-allowed select-none"
                  title="Modul ini akan tersedia pada tahap pengembangan berikutnya"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="size-4 text-muted-foreground/40" />
                    <span className="text-muted-foreground/60">{item.title}</span>
                  </div>
                  {item.badge !== undefined && (
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1.5 py-0 text-muted-foreground/60 border-border/50"
                    >
                      {item.badge}
                    </Badge>
                  )}
                </div>
              )
            }

            return (
              <Link
                key={index}
                href={item.href}
                className={`group flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`size-4 transition-transform group-hover:scale-105 ${
                      isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                    }`}
                  />
                  <span>{item.title}</span>
                </div>
                {item.badge !== undefined && (
                  <Badge
                    variant={isActive ? "secondary" : "outline"}
                    className="text-[10px] px-1.5 py-0"
                  >
                    {item.badge}
                  </Badge>
                )}
              </Link>
            )
          })}
        </div>

        {/* Sidebar Footer: User Card */}
        <div className="p-3 border-t border-border bg-muted/30">
          <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border">
            <div className="min-w-0 pr-2">
              <div className="text-xs font-semibold truncate">{user.name}</div>
              <div className="text-[10px] text-muted-foreground truncate">{user.email}</div>
              <div className="mt-1">
                <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-normal">
                  {roleDisplay}
                </Badge>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(true)}
              className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              title="Keluar"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Layout */}
      <div className="lg:pl-72 flex flex-col flex-1">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-16 bg-card/80 backdrop-blur-md border-b border-border flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>LMS</span>
                <ChevronRight className="size-3 text-muted-foreground/60" />
                <span className="capitalize">{roleDisplay}</span>
              </div>
              <h1 className="text-base font-semibold tracking-tight text-foreground leading-tight">
                {title || "Dashboard"}
              </h1>
            </div>
          </div>

          {/* Top Actions */}
          <div className="flex items-center gap-2">
            {actions}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="text-muted-foreground hover:text-foreground"
              title="Ganti Tema"
            >
              {isDarkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="relative text-muted-foreground hover:text-foreground"
              title="Notifikasi"
            >
              <Bell className="size-4" />
              <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Flash Messages */}
          {flash?.success && (
            <Alert type="success" title="Berhasil" description={flash.success} />
          )}
          {flash?.error && (
            <Alert type="destructive" title="Terjadi Kesalahan" description={flash.error} />
          )}
          {flash?.warning && (
            <Alert type="warning" title="Perhatian" description={flash.warning} />
          )}
          {flash?.info && (
            <Alert type="info" title="Informasi" description={flash.info} />
          )}

          {/* Subtitle / Header details */}
          {subtitle && (
            <div className="-mt-2 mb-2 text-sm text-muted-foreground">
              {subtitle}
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        open={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogout}
        title="Konfirmasi Keluar"
        message="Apakah Anda yakin ingin keluar dari akun ini? Sesi Anda saat ini akan diakhiri."
        confirmText="Ya, Keluar"
        cancelText="Batal"
        variant="danger"
        icon={<LogOut className="size-5" />}
        loading={isLoggingOut}
      />
    </div>
  )
}

export default AuthenticatedLayout
