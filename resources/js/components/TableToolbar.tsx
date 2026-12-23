import * as React from "react"
import { Search, X, RotateCcw } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/Select"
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

          {filters.map((filter) => {
            const selectedOption = filter.options.find((o) => o.value === filter.value)
            const displayLabel = selectedOption?.label ?? filter.label
            const isActive =
              filter.value !== (filter.defaultValue ?? "all") && filter.value !== ""

            return (
              <Select
                key={filter.key}
                value={filter.value}
                onValueChange={(value) => {
                  if (value !== null) {
                    filter.onChange(value)
                  }
                }}
              >
                <SelectTrigger
                  id={`filter-${filter.key}`}
                  aria-label={filter.label}
                  className={cn(
                    "h-9 w-auto min-w-[140px] max-w-full gap-2 rounded-lg border-input bg-card px-3 text-xs font-medium text-foreground shadow-2xs hover:bg-muted/50 focus-visible:border-primary focus-visible:ring-primary/20",
                    isActive && "border-primary/40 bg-primary/5 text-foreground"
                  )}
                >
                  <SelectValue className="text-xs whitespace-nowrap">
                    {() => displayLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent
                  align="start"
                  sideOffset={6}
                  alignItemWithTrigger={false}
                  className="w-auto min-w-(--anchor-width) max-w-[min(90vw,380px)] rounded-xl border border-border bg-card p-1.5 shadow-lg ring-0"
                >
                  {filter.options.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="cursor-pointer rounded-lg py-2 pr-8 pl-2.5 text-xs font-medium text-foreground data-[highlighted]:bg-muted data-[highlighted]:text-foreground"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          })}

          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition-colors"
              aria-label="Reset filter"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {rightActions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {rightActions}
          </div>
        )}
      </div>
    </div>
  )
}

export default TableToolbar
