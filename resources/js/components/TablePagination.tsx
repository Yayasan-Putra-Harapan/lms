import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "cn"

export function useTablePagination<T>(
  items: T[],
  defaultPerPage = 10,
  resetDeps: unknown[] = []
) {
  const [page, setPage] = React.useState(1)
  const [perPage, setPerPage] = React.useState(defaultPerPage)

  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage))

  React.useEffect(() => {
    setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perPage, ...resetDeps])

  React.useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages)
    }
  }, [page, totalPages])

  const safePage = Math.min(page, totalPages)
  const startIndex = (safePage - 1) * perPage
  const paginatedItems = React.useMemo(
    () => items.slice(startIndex, startIndex + perPage),
    [items, startIndex, perPage]
  )

  return {
    page: safePage,
    setPage,
    perPage,
    setPerPage,
    totalItems,
    totalPages,
    paginatedItems,
    startItem: totalItems === 0 ? 0 : startIndex + 1,
    endItem: Math.min(startIndex + perPage, totalItems),
  }
}

export interface TablePaginationProps {
  page: number
  totalPages: number
  totalItems: number
  perPage: number
  startItem: number
  endItem: number
  onPageChange: (page: number) => void
  onPerPageChange?: (perPage: number) => void
  perPageOptions?: number[]
  className?: string
}

export function TablePagination({
  page,
  totalPages,
  totalItems,
  perPage,
  startItem,
  endItem,
  onPageChange,
  onPerPageChange,
  perPageOptions = [10, 25, 50],
  className,
}: TablePaginationProps) {
  if (totalItems <= 10 && totalPages <= 1) {
    return null
  }

  const getPageNumbers = (): Array<number | "..."> => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    const pages: Array<number | "..."> = [1]
    if (page > 3) pages.push("...")

    const start = Math.max(2, page - 1)
    const end = Math.min(totalPages - 1, page + 1)
    for (let i = start; i <= end; i++) {
      pages.push(i)
    }

    if (page < totalPages - 2) pages.push("...")
    pages.push(totalPages)
    return pages
  }

  return (
    <div
      className={cn(
        "px-4 py-3 border-t border-border/80 bg-card flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span>
          Menampilkan <strong className="text-foreground font-semibold">{startItem}</strong>&ndash;
          <strong className="text-foreground font-semibold">{endItem}</strong> dari{" "}
          <strong className="text-foreground font-semibold">{totalItems}</strong> data
        </span>

        {onPerPageChange && (
          <div className="inline-flex items-center gap-1.5">
            <span>Baris:</span>
            <select
              aria-label="Jumlah baris per halaman"
              value={perPage}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
              className="h-7 rounded-md border border-input bg-card px-1.5 text-xs text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary cursor-pointer"
            >
              {perPageOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="h-7 px-2 rounded-md border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <ChevronLeft className="size-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {getPageNumbers().map((num, idx) =>
            num === "..." ? (
              <span key={`ellipsis-${idx}`} className="px-1.5 text-muted-foreground">
                &hellip;
              </span>
            ) : (
              <button
                key={num}
                type="button"
                onClick={() => onPageChange(num)}
                className={cn(
                  "h-7 min-w-7 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer",
                  num === page
                    ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                    : "border border-border bg-card text-foreground hover:bg-muted"
                )}
              >
                {num}
              </button>
            )
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="h-7 px-2 rounded-md border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}

export default TablePagination
