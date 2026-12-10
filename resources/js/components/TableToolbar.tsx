import * as React from "react"
import { Search, SlidersHorizontal, X, RotateCcw } from "lucide-react"
import { Button } from "@/components/Button"
import { cn } from "cn"

export interface FilterOption {
  value: string
  label: string
}

export interface FilterConfig {
  key: string
  label: string
  value: string
  onChange: (value: string) => void
  options: FilterOption[]
  defaultValue?: string
}

export interface TableToolbarProps {
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  filters?: FilterConfig[]
  onResetFilters?: () => void
  rightActions?: React.ReactNode
  align?: "left" | "right"
  className?: string
}

export function TableToolbar({
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Cari data...",
  filters = [],
  onResetFilters,
  rightActions,
  align = "left",
  className,
}: TableToolbarProps) {
  const [open, setOpen] = React.useState(false)
  const popoverRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return

    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  const activeFilters = filters.filter((f) => {
    const def = f.defaultValue ?? "all"
    return f.value !== def && f.value !== ""
  })

  const handleResetAll = () => {
    if (onResetFilters) {
      onResetFilters()
    } else {
      filters.forEach((f) => f.onChange(f.defaultValue ?? "all"))
    }
    setOpen(false)
  }

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 flex-1",
            align === "right" && "sm:justify-end"
          )}
        >
          {onSearchChange && (
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                className="h-9 w-full pl-8.5 pr-8 text-xs rounded-lg border border-input bg-card text-foreground placeholder:text-muted-foreground shadow-2xs focus:outline-hidden focus:ring-2 focus:ring-ring/25 focus:border-ring"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}

          {filters.length > 0 && (
            <div className="relative" ref={popoverRef}>
              <Button
                type="button"
                variant={activeFilters.length > 0 ? "soft" : "outline"}
                size="sm"
                onClick={() => setOpen((prev) => !prev)}
                className="h-9 gap-1.5 text-xs font-medium"
              >
                <SlidersHorizontal className="size-3.5" />
                <span>Filter</span>
                {activeFilters.length > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                    {activeFilters.length}
                  </span>
                )}
              </Button>

              {open && (
                <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 rounded-xl border border-border bg-popover p-4 shadow-lg z-40 space-y-3.5 animate-in fade-in zoom-in-95 duration-100">
                  <div className="flex items-center justify-between border-b border-border/70 pb-2">
                    <span className="text-xs font-bold text-foreground">
                      Filter Data
                    </span>
                    {activeFilters.length > 0 && (
                      <button
                        type="button"
                        onClick={handleResetAll}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                      >
                        <RotateCcw className="size-3" />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {filters.map((filter) => (
                      <div key={filter.key} className="space-y-1">
                        <label
                          htmlFor={`filter-${filter.key}`}
                          className="text-[11px] font-semibold text-muted-foreground block"
                        >
                          {filter.label}
                        </label>
                        <select
                          id={`filter-${filter.key}`}
                          value={filter.value}
                          onChange={(e) => filter.onChange(e.target.value)}
                          className="h-8.5 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-ring/25 focus:border-ring cursor-pointer"
                        >
                          {filter.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-border/70 flex justify-end">
                    <Button
                      type="button"
                      size="xs"
                      onClick={() => setOpen(false)}
                      className="text-xs"
                    >
                      Terapkan
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {rightActions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {rightActions}
          </div>
        )}
      </div>

      {/* Active Filter Chips */}
      {activeFilters.length > 0 && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-1.5",
            align === "right" && "sm:justify-end"
          )}
        >
          <span className="text-[11px] text-muted-foreground mr-0.5">Filter aktif:</span>
          {activeFilters.map((f) => {
            const selectedOption = f.options.find((o) => o.value === f.value)
            return (
              <span
                key={f.key}
                className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-brand-soft px-2.5 py-0.5 text-[11px] font-medium text-brand-deep dark:border-sky-800/60 dark:text-sky-200"
              >
                <span>
                  {f.label}: <strong>{selectedOption?.label ?? f.value}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => f.onChange(f.defaultValue ?? "all")}
                  className="hover:text-foreground cursor-pointer ml-0.5"
                  aria-label={`Hapus filter ${f.label}`}
                >
                  <X className="size-3" />
                </button>
              </span>
            )
          })}
          {activeFilters.length > 1 && (
            <button
              type="button"
              onClick={handleResetAll}
              className="text-[11px] text-muted-foreground hover:text-foreground underline ml-1 cursor-pointer"
            >
              Reset semua
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default TableToolbar
