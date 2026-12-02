import * as React from "react"
import { Link } from "@inertiajs/react"
import { cn } from "cn"

export type StatTone = "blue" | "emerald" | "purple" | "amber" | "rose" | "navy"

export interface StatCardProps {
  label: string
  value: React.ReactNode
  subtext?: React.ReactNode
  icon: React.ReactNode
  tone?: StatTone
  href?: string
  className?: string
}

const toneStyles: Record<StatTone, { box: string; hoverBox: string }> = {
  blue: {
    box: "bg-sky-50 text-[#0095da] dark:bg-sky-950/60 dark:text-sky-400",
    hoverBox: "group-hover:bg-[#0095da] group-hover:text-white",
  },
  emerald: {
    box: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
    hoverBox: "group-hover:bg-emerald-600 group-hover:text-white",
  },
  purple: {
    box: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
    hoverBox: "group-hover:bg-indigo-600 group-hover:text-white",
  },
  amber: {
    box: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
    hoverBox: "group-hover:bg-amber-500 group-hover:text-white",
  },
  rose: {
    box: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
    hoverBox: "group-hover:bg-rose-600 group-hover:text-white",
  },
  navy: {
    box: "bg-slate-100 text-[#0f2d4a] dark:bg-slate-800 dark:text-slate-200",
    hoverBox: "group-hover:bg-[#0f2d4a] group-hover:text-white",
  },
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  tone = "blue",
  href,
  className,
}: StatCardProps) {
  const styles = toneStyles[tone]

  const content = (
    <div
      className={cn(
        "rounded-2xl border border-border/80 bg-card p-5 shadow-xs flex items-center gap-4 transition-all",
        href && "group hover:border-primary/45 hover:shadow-sm cursor-pointer",
        className
      )}
    >
      <div
        className={cn(
          "size-12 rounded-xl flex items-center justify-center shrink-0 transition-colors",
          styles.box,
          href && styles.hoverBox
        )}
      >
        {icon}
      </div>

      <div className="min-w-0 flex-1 space-y-0.5">
        <span className="text-xs font-medium text-muted-foreground block truncate">
          {label}
        </span>
        <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {value}
        </div>
        {subtext && (
          <p className="text-xs text-muted-foreground truncate">
            {subtext}
          </p>
        )}
      </div>
    </div>
  )

  if (href) {
    return (
      <Link href={href} className="block">
        {content}
      </Link>
    )
  }

  return content
}

export default StatCard
