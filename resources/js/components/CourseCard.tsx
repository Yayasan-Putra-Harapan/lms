import * as React from "react"
import { Link } from "@inertiajs/react"
import { ArrowRight, UserCheck } from "lucide-react"
import { cn } from "cn"

export type CourseCardTheme = "sky" | "mint" | "lavender" | "coral" | "amber" | "sage"

const themes: Record<
  CourseCardTheme,
  {
    bg: string
    badge: string
    accentBar: string
    shape: string
  }
> = {
  sky: {
    bg: "bg-gradient-to-br from-[#dff2fe] via-[#eef8ff] to-[#cde9fe] dark:from-sky-950/70 dark:via-sky-900/40 dark:to-card border-sky-200/80 dark:border-sky-800/60",
    badge: "bg-white/85 text-[#0077b6] dark:bg-sky-900/70 dark:text-sky-200",
    accentBar: "bg-[#0095da]",
    shape: "text-sky-400/30 dark:text-sky-400/15",
  },
  mint: {
    bg: "bg-gradient-to-br from-[#d7f7ee] via-[#ecfdf8] to-[#bdf0e2] dark:from-emerald-950/70 dark:via-emerald-900/40 dark:to-card border-emerald-200/80 dark:border-emerald-800/60",
    badge: "bg-white/85 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-200",
    accentBar: "bg-emerald-500",
    shape: "text-emerald-400/30 dark:text-emerald-400/15",
  },
  lavender: {
    bg: "bg-gradient-to-br from-[#e3e4ff] via-[#f0f1ff] to-[#d0d2ff] dark:from-indigo-950/70 dark:via-indigo-900/40 dark:to-card border-indigo-200/80 dark:border-indigo-800/60",
    badge: "bg-white/85 text-indigo-700 dark:bg-indigo-900/70 dark:text-indigo-200",
    accentBar: "bg-indigo-500",
    shape: "text-indigo-400/30 dark:text-indigo-400/15",
  },
  coral: {
    bg: "bg-gradient-to-br from-[#ffe0e6] via-[#fff0f3] to-[#ffc9d4] dark:from-rose-950/70 dark:via-rose-900/40 dark:to-card border-rose-200/80 dark:border-rose-800/60",
    badge: "bg-white/85 text-rose-700 dark:bg-rose-900/70 dark:text-rose-200",
    accentBar: "bg-rose-500",
    shape: "text-rose-400/30 dark:text-rose-400/15",
  },
  amber: {
    bg: "bg-gradient-to-br from-[#fef0c7] via-[#fff9e6] to-[#fde49b] dark:from-amber-950/70 dark:via-amber-900/40 dark:to-card border-amber-200/80 dark:border-amber-800/60",
    badge: "bg-white/85 text-amber-800 dark:bg-amber-900/70 dark:text-amber-200",
    accentBar: "bg-amber-500",
    shape: "text-amber-400/35 dark:text-amber-400/15",
  },
  sage: {
    bg: "bg-gradient-to-br from-[#e4f7cf] via-[#f2fce6] to-[#cef0a8] dark:from-lime-950/70 dark:via-lime-900/40 dark:to-card border-lime-200/80 dark:border-lime-800/60",
    badge: "bg-white/85 text-lime-800 dark:bg-lime-900/70 dark:text-lime-200",
    accentBar: "bg-lime-600",
    shape: "text-lime-500/25 dark:text-lime-400/15",
  },
}

const themeOrder: CourseCardTheme[] = ["sky", "mint", "lavender", "coral", "amber", "sage"]

export function getCourseTheme(index: number): CourseCardTheme {
  return themeOrder[index % themeOrder.length]
}

export interface CourseCardProps {
  href: string
  code: string
  title: string
  teacherName: string
  meta?: React.ReactNode
  colorIndex?: number
  theme?: CourseCardTheme
  className?: string
}

export function CourseCard({
  href,
  code,
  title,
  teacherName,
  meta,
  colorIndex = 0,
  theme,
  className,
}: CourseCardProps) {
  const activeTheme = themes[theme ?? getCourseTheme(colorIndex)]

  return (
    <Link
      href={href}
      className={cn(
        "group relative overflow-hidden rounded-2xl border p-5 shadow-2xs transition-all hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between min-h-[176px]",
        activeTheme.bg,
        className
      )}
    >
      {/* Decorative Geometric Shapes (LearnSphere-inspired) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className={cn("pointer-events-none absolute -right-4 -top-4 size-28", activeTheme.shape)}
        fill="currentColor"
      >
        <circle cx="82" cy="36" r="28" />
        <rect x="44" y="54" width="38" height="38" rx="12" opacity="0.65" />
      </svg>

      <div className="relative z-10 space-y-3">
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold font-mono shadow-2xs",
            activeTheme.badge
          )}
        >
          {code}
        </span>

        <div>
          <h3 className="text-base font-bold tracking-tight text-foreground line-clamp-2 leading-snug">
            {title}
          </h3>
          <p className="mt-1.5 text-xs text-foreground/75 flex items-center gap-1.5 truncate">
            <UserCheck className="size-3.5 shrink-0" />
            <span className="truncate">{teacherName}</span>
          </p>
        </div>
      </div>

      <div className="relative z-10 pt-4 mt-2 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          {meta && (
            <div className="text-[11px] font-medium text-foreground/80 truncate">
              {meta}
            </div>
          )}
          <div className="h-1.5 w-full rounded-full bg-white/60 dark:bg-white/10 overflow-hidden">
            <div className={cn("h-full w-2/3 rounded-full", activeTheme.accentBar)} />
          </div>
        </div>

        <span className="size-8 rounded-lg bg-white/95 dark:bg-card text-foreground shadow-xs flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5">
          <ArrowRight className="size-4" />
        </span>
      </div>
    </Link>
  )
}

export default CourseCard
