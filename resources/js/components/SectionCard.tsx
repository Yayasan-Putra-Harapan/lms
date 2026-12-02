import * as React from "react"
import { cn } from "cn"

export interface SectionCardProps {
  title?: React.ReactNode
  subtitle?: React.ReactNode
  icon?: React.ReactNode
  badge?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
  noPadding?: boolean
}

export function SectionCard({
  title,
  subtitle,
  icon,
  badge,
  actions,
  children,
  className,
  contentClassName,
  noPadding = false,
}: SectionCardProps) {
  const hasHeader = title || subtitle || actions || badge

  return (
    <section
      className={cn(
        "rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden",
        className
      )}
    >
      {hasHeader && (
        <div className="px-5 py-4 border-b border-border/80 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {icon && <span className="text-primary shrink-0">{icon}</span>}
              {title && (
                <h3 className="text-base font-bold tracking-tight text-foreground">
                  {title}
                </h3>
              )}
              {badge}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}

      <div className={cn(!noPadding && "p-5", contentClassName)}>
        {children}
      </div>
    </section>
  )
}

export default SectionCard
