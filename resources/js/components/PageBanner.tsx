import * as React from "react"
import { cn } from "cn"

export interface PageBannerProps {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  rightContent?: React.ReactNode
  className?: string
}

export function PageBanner({
  eyebrow,
  title,
  description,
  rightContent,
  className,
}: PageBannerProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-sky-200/70 bg-gradient-to-r from-[#e6f5fc] via-[#f0f8fe] to-white p-6 shadow-xs dark:border-sky-900/50 dark:from-[#0f2942] dark:via-[#112238] dark:to-card",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-primary/10 blur-2xl dark:bg-primary/15"
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5 max-w-3xl">
          {eyebrow && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
              {eyebrow}
            </div>
          )}
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h2>
          {description && (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {rightContent && (
          <div className="shrink-0">{rightContent}</div>
        )}
      </div>
    </div>
  )
}

export default PageBanner
