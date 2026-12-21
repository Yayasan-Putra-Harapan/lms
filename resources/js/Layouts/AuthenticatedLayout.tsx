import * as React from "react"
import { Link, router, usePage } from "@inertiajs/react"
import {
  Menu,
  X,
  Moon,
  Sun,
  LogOut,
  Building2,
  Bell,
  ChevronRight,
  ChevronDown,
  ArrowLeftRight,
  Check,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { BrandLogo } from "@/components/BrandLogo"
import { ConfirmModal } from "@/components/ConfirmModal"
import { FlashToast } from "@/components/FlashToast"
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
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("sidebarCollapsed") === "true"
    }
    return false
  })
  const [isDarkMode, setIsDarkMode] = React.useState(false)

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      localStorage.setItem("sidebarCollapsed", String(next))
      return next
    })
  }
  const [isLogoutModalOpen, setIsLogoutModalOpen] = React.useState(false)
  const [isLoggingOut, setIsLoggingOut] = React.useState(false)
  const [isRoleMenuOpen, setIsRoleMenuOpen] = React.useState(false)
  const roleMenuRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!isRoleMenuOpen) return
    const handleClickOutside = (event: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(event.target as Node)) {
        setIsRoleMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [isRoleMenuOpen])

  const availableRoles = user.available_roles ?? []
  const currentActiveRole = (user.role ?? role) as UserRole

  const handleSwitchRole = (targetRole: UserRole) => {
    setIsRoleMenuOpen(false)
    if (targetRole === currentActiveRole) return
    router.post("/auth/switch-role", { role: targetRole })
  }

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

  const roleLabels: Record<UserRole, { label: string }> = {
    yayasan_admin: { label: "Admin Yayasan" },
    school_admin: { label: "Admin Sekolah" },
    teacher: { label: "Guru / Pengawas" },
    student: { label: "Siswa" },
  }

  const currentRole = user.role || role
  const roleDisplay = roleBadgeText || roleLabels[currentRole]?.label || "Pengguna"
  const currentPath = typeof window !== "undefined" ? window.location.pathname : ""

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase()
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col antialiased">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar (SRMS-inspired: Brand Blue Header + Overlapping Clean Nav Panel) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-card border-r border-border/80 transform transition-all duration-200 ease-in-out flex flex-col lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${sidebarCollapsed ? "lg:w-20" : "lg:w-72"}`}
      >
        {/* Solid Cerulean Blue Brand Header */}
        <div
          className={`relative bg-gradient-to-br from-[#0095da] via-[#0082c4] to-[#006da6] pt-5 pb-8 text-white shrink-0 transition-all ${
            sidebarCollapsed ? "lg:px-3" : "px-5"
          }`}
        >
          <div
            className={`flex items-start gap-2 ${
              sidebarCollapsed ? "lg:flex-col lg:items-center lg:gap-3" : "justify-between"
            }`}
          >
            <Link href="/" className="flex items-center gap-3 min-w-0">
              <BrandLogo size={sidebarCollapsed ? "sm" : "md"} />
              <div className={`min-w-0 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                <div className="font-bold text-sm leading-tight tracking-tight text-white truncate">
                  LMS Putra Harapan
                </div>
                <div className="text-[11px] leading-tight text-sky-100/85 truncate mt-0.5">
                  {user.school_name || "Yayasan Putra Harapan"}
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-white/80 hover:bg-white/15 hover:text-white lg:hidden cursor-pointer"
              aria-label="Tutup menu"
            >
              <X className="size-5" />
            </button>

            <button
              type="button"
              onClick={toggleDesktopSidebar}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-white/85 hover:bg-white/15 hover:text-white transition-colors cursor-pointer shrink-0"
              title={sidebarCollapsed ? "Perbesar Sidebar" : "Perkecil Sidebar"}
              aria-label={sidebarCollapsed ? "Perbesar Sidebar" : "Perkecil Sidebar"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </button>
          </div>

          <div
            className={`mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-50 ring-1 ring-white/20 ${
              sidebarCollapsed ? "lg:hidden" : ""
            }`}
          >
            <Building2 className="size-3" />
            <span className="truncate max-w-[180px]">{roleDisplay}</span>
          </div>
        </div>

        {/* Overlapping White/Card Navigation Panel */}
        <div className="-mt-3 flex-1 rounded-t-2xl bg-card px-3 pt-7 pb-3 flex flex-col justify-between overflow-y-auto">
          <nav className="space-y-1">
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
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground/50 cursor-not-allowed select-none"
                    title="Modul ini akan tersedia pada tahap pengembangan berikutnya"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="size-4 text-muted-foreground/40 shrink-0" />
                      <span className="truncate text-muted-foreground/60">{item.title}</span>
                    </div>
                    {item.badge !== undefined && (
                      <Badge
                        variant="outline"
                        className="text-[9px] px-1.5 py-0 text-muted-foreground/60 border-border/50 shrink-0"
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
                  prefetch
                  cacheFor="30s"
                  onClick={() => setSidebarOpen(false)}
                  title={sidebarCollapsed ? item.title : undefined}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    sidebarCollapsed ? "lg:justify-center lg:px-2" : ""
                  } ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  }`}
                >
                  <div className={`flex items-center gap-3 min-w-0 ${sidebarCollapsed ? "lg:justify-center" : ""}`}>
                    <Icon
                      className={`size-4 shrink-0 transition-transform group-hover:scale-105 ${
                        isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                      {item.title}
                    </span>
                  </div>
                  {item.badge !== undefined && (
                    <Badge
                      variant={isActive ? "secondary" : "outline"}
                      className={`text-[10px] px-1.5 py-0 shrink-0 ${
                        sidebarCollapsed ? "lg:hidden" : ""
                      }`}
                    >
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Sidebar Footer: Logout Action */}
          <div className="pt-3 mt-4 border-t border-border/80">
            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(true)}
              title={sidebarCollapsed ? "Keluar" : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer ${
                sidebarCollapsed ? "lg:justify-center lg:px-2" : ""
              }`}
            >
              <LogOut className="size-4 shrink-0" />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Layout */}
      <div
        className={`flex flex-col flex-1 min-w-0 transition-[padding] duration-200 ease-in-out ${
          sidebarCollapsed ? "lg:pl-20" : "lg:pl-72"
        }`}
      >
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-16 bg-card/90 backdrop-blur-md border-b border-border/80 flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-muted lg:hidden cursor-pointer shrink-0"
              aria-label="Buka menu"
            >
              <Menu className="size-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span>LMS</span>
                <ChevronRight className="size-3 text-muted-foreground/60 shrink-0" />
                <span className="truncate">{roleDisplay}</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground leading-tight truncate">
                {title || "Dashboard"}
              </h1>
            </div>
          </div>

          {/* Top Actions & User Chip */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {actions && (
              <div className="hidden xl:flex items-center gap-2">
                {actions}
              </div>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="text-muted-foreground hover:text-foreground rounded-xl"
              title="Ganti Tema"
            >
              {isDarkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="relative text-muted-foreground hover:text-foreground rounded-xl"
              title="Notifikasi"
            >
              <Bell className="size-4" />
              <span className="absolute top-2 right-2 size-2 rounded-full bg-primary ring-2 ring-card" />
            </Button>

            {availableRoles.length > 1 && (
              <div className="relative" ref={roleMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsRoleMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-medium text-foreground transition-colors cursor-pointer"
                  title="Ganti Peran Aktif"
                >
                  <ArrowLeftRight className="size-3.5 text-primary shrink-0" />
                  <span className="hidden md:inline max-w-[120px] truncate">
                    {roleLabels[currentActiveRole]?.label || currentActiveRole}
                  </span>
                  <ChevronDown className="size-3.5 text-muted-foreground shrink-0" />
                </button>

                {isRoleMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-border bg-popover p-1.5 shadow-lg z-50">
                    <div className="px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground border-b border-border/60 mb-1">
                      Ganti Peran Aktif
                    </div>
                    {availableRoles.map((r) => {
                      const isCurrent = r === currentActiveRole
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => handleSwitchRole(r)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                            isCurrent
                              ? "bg-primary/10 text-primary font-semibold"
                              : "text-foreground hover:bg-muted"
                          }`}
                        >
                          <span>{roleLabels[r]?.label || r}</span>
                          {isCurrent && <Check className="size-3.5 text-primary" />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="hidden sm:flex items-center gap-2.5 pl-2.5 border-l border-border/80">
              <div className="size-8 rounded-full bg-brand-soft text-brand-deep dark:text-primary font-bold text-xs flex items-center justify-center shrink-0">
                {getInitials(user.name)}
              </div>
              <div className="text-left leading-tight max-w-[140px]">
                <span className="text-xs font-semibold text-foreground block truncate">
                  {user.name}
                </span>
                <span className="text-[11px] text-muted-foreground block truncate">
                  {roleDisplay}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Secondary Actions Bar (when actions exist on screens smaller than xl) */}
        {actions && (
          <div className="xl:hidden border-b border-border/80 bg-card/70 px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-2">
            {actions}
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <FlashToast flash={flash} errors={props.errors} />

          {subtitle && (
            <div className="-mt-2 text-sm text-muted-foreground">
              {subtitle}
            </div>
          )}

          {children}
        </main>

        {/* Formal Footer */}
        <footer className="mt-auto border-t border-border/80 bg-card/60 py-4 px-4 sm:px-6 lg:px-8 text-xs text-muted-foreground">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
            <span>
              &copy; {new Date().getFullYear()} <strong className="text-foreground font-semibold">LMS Yayasan Putra Harapan</strong>. Hak Cipta Dilindungi.
            </span>
            <span className="text-[11px]">Portal Pembelajaran Digital &amp; CBT</span>
          </div>
        </footer>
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
