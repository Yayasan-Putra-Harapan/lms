import * as React from "react"
import { Link, router, usePage } from "@inertiajs/react"
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  MonitorPlay,
  CalendarCheck,
  Sun,
  Moon,
  Bell,
  LogOut,
  Menu,
  X,
  User,
  ExternalLink,
  ChevronDown,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { BrandLogo } from "@/components/BrandLogo"
import { ConfirmModal } from "@/components/ConfirmModal"
import { FlashToast } from "@/components/FlashToast"
import { PageProps } from "@/types"

export interface StudentLayoutProps {
  title?: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
}

export function StudentLayout({
  title = "Portal Siswa",
  subtitle,
  actions,
  children,
}: StudentLayoutProps) {
  const { props } = usePage<PageProps>()
  const user = props.auth?.user || {
    id: 1,
    name: "Siswa Putra Harapan",
    email: "siswa@putraharapan.sch.id",
    identifier: "0071234501",
    school_name: "SMP Putra Harapan",
    foto_url: null,
  }

  const flash = props.flash
  const ssoUrl = props.sso_url || "https://sso.putraharapan.my.id"
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [userMenuOpen, setUserMenuOpen] = React.useState(false)
  const [isDarkMode, setIsDarkMode] = React.useState(false)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = React.useState(false)
  const [isLoggingOut, setIsLoggingOut] = React.useState(false)
  const userMenuRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setUserMenuOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEscape)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [])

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

  const currentPath = typeof window !== "undefined" ? window.location.pathname : ""

  const navItems: { title: string; href: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
    {
      title: "Beranda",
      href: "/student/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Mata Pelajaran",
      href: "/student/courses",
      icon: BookOpen,
    },
    {
      title: "Jadwal Pelajaran",
      href: "/student/schedule",
      icon: CalendarDays,
    },
    {
      title: "Ujian dan Latihan",
      href: "/student/cbt",
      icon: MonitorPlay,
    },
    {
      title: "Kehadiran Saya",
      href: "/student/attendance",
      icon: CalendarCheck,
    },
  ]

  // Get user initials for avatar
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
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-border/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo & Title */}
            <div className="flex items-center gap-5 min-w-0">
              <Link href="/student/dashboard" className="flex items-center gap-2.5 shrink-0 group">
                <BrandLogo size="sm" />
                <span className="font-bold text-sm sm:text-base tracking-tight text-foreground whitespace-nowrap">
                  LMS Putra Harapan
                </span>
              </Link>

              {/* Desktop Horizontal Navigation */}
              <nav className="hidden lg:flex items-center gap-1.5">
                {navItems.map((item) => {
                  const isActive = currentPath === item.href || (item.href !== "/student/dashboard" && currentPath.startsWith(item.href))
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch
                      cacheFor="30s"
                      className={`inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0 transition-all ${
                        isActive
                          ? "px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold shadow-sm"
                          : "px-3 py-1.5 rounded-lg font-medium text-muted-foreground hover:text-foreground hover:bg-muted/70"
                      }`}
                    >
                      <Icon className="size-3.5 shrink-0" />
                      <span>{item.title}</span>
                      {item.badge && (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                            isActive
                              ? "bg-primary-foreground/20 text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </nav>
            </div>

            {/* Right Controls: Theme, Notification & User Profile */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Theme Toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="text-muted-foreground hover:text-foreground size-8 sm:size-9"
                title="Ganti Tema"
              >
                {isDarkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>

              {/* Notification Bell */}
              <Button
                variant="ghost"
                size="icon"
                className="relative text-muted-foreground hover:text-foreground size-8 sm:size-9"
                title="Notifikasi"
              >
                <Bell className="size-4" />
                <span className="absolute top-2 right-2 size-2 rounded-full bg-primary" />
              </Button>

              {/* User Profile Dropdown */}
              <div ref={userMenuRef} className="relative hidden sm:block pl-2.5 border-l border-border">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  className={`flex items-center gap-2 rounded-xl px-2 py-1.5 transition-colors cursor-pointer ${
                    userMenuOpen || currentPath.startsWith("/student/profile")
                      ? "bg-muted text-foreground"
                      : "hover:bg-muted/70 text-foreground"
                  }`}
                >
                  {user.foto_url ? (
                    <img
                      src={user.foto_url}
                      alt={user.name}
                      className="size-8 rounded-full object-cover border border-border shrink-0"
                    />
                  ) : (
                    <div className="size-8 rounded-full bg-brand-soft text-brand-deep dark:text-primary font-semibold text-xs flex items-center justify-center shrink-0">
                      {getInitials(user.name)}
                    </div>
                  )}
                  <span className="text-xs font-semibold text-foreground whitespace-nowrap max-w-[140px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown
                    className={`size-3.5 text-muted-foreground transition-transform ${
                      userMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-card shadow-lg py-1.5 z-50"
                  >
                    <div className="px-3.5 py-2.5 border-b border-border/80">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        NISN: {user.identifier || "-"}
                      </p>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/student/profile"
                        prefetch
                        cacheFor="30s"
                        onClick={() => setUserMenuOpen(false)}
                        role="menuitem"
                        className={`flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium transition-colors ${
                          currentPath.startsWith("/student/profile")
                            ? "bg-muted text-foreground font-semibold"
                            : "text-foreground hover:bg-muted/70"
                        }`}
                      >
                        <User className="size-4 text-muted-foreground" />
                        <span>Profil Saya</span>
                      </Link>

                      <a
                        href={ssoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setUserMenuOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted/70 transition-colors"
                      >
                        <ExternalLink className="size-4 text-muted-foreground" />
                        <span>Portal SSO</span>
                      </a>
                    </div>

                    <div className="border-t border-border/80 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setUserMenuOpen(false)
                          setIsLogoutModalOpen(true)
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                      >
                        <LogOut className="size-4" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile Menu Hamburger */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 -mr-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted md:hidden"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card px-4 pt-3 pb-4 space-y-2">
            <div className="p-3 mb-2 rounded-lg bg-muted/40 space-y-2.5">
              <div className="flex items-center gap-2.5">
                {user.foto_url ? (
                  <img
                    src={user.foto_url}
                    alt={user.name}
                    className="size-8 rounded-full object-cover border border-border shrink-0"
                  />
                ) : (
                  <div className="size-8 rounded-full bg-muted border border-border text-foreground font-semibold text-xs flex items-center justify-center shrink-0">
                    {getInitials(user.name)}
                  </div>
                )}
                <div className="min-w-0">
                  <span className="font-semibold text-xs text-foreground block truncate">
                    {user.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    NISN: {user.identifier || "-"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-border/70">
                <Link
                  href="/student/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium bg-card border border-border/80 text-foreground hover:bg-muted transition-colors"
                >
                  <User className="size-3.5 text-muted-foreground" />
                  <span>Profil</span>
                </Link>
                <a
                  href={ssoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium bg-card border border-border/80 text-foreground hover:bg-muted transition-colors"
                >
                  <ExternalLink className="size-3.5 text-muted-foreground" />
                  <span>SSO</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setIsLogoutModalOpen(true)
                  }}
                  className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium bg-card border border-border/80 text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                >
                  <LogOut className="size-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>

            <div className="space-y-1">
              {navItems.map((item) => {
                const isActive = currentPath === item.href
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="size-4" />
                      <span>{item.title}</span>
                    </div>
                    {item.badge && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground font-semibold">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Student Page Content (Spacious, No Sidebar, No Breadcrumb Sub-header) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <FlashToast flash={flash} />

        {(title || subtitle || actions) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              {title && (
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {subtitle}
                </p>
              )}
            </div>

            {actions && (
              <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                {actions}
              </div>
            )}
          </div>
        )}

        {children}
      </main>

      {/* Moodle-style Formal Student Footer */}
      <footer className="mt-auto border-t border-border bg-card py-6 text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="space-y-0.5">
            <span className="font-semibold text-foreground">
              LMS Yayasan Putra Harapan
            </span>
            <p className="text-[11px] text-muted-foreground">
              Portal Pembelajaran Digital & Computer-Based Test (CBT) Siswa
            </p>
          </div>
          <div className="text-[11px] text-muted-foreground">
            &copy; {new Date().getFullYear()} Yayasan Putra Harapan. Hak Cipta Dilindungi.
          </div>
        </div>
      </footer>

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

export default StudentLayout
