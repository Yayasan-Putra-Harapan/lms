import * as React from "react"
import { Head, Link } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { EmptyState } from "@/components/EmptyState"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import {
  Presentation,
  Calendar,
  Layers,
  Building2,
  ArrowRight,
  CheckCircle2,
} from "lucide-react"

interface TeacherTrainingCardItem {
  id: number
  title: string
  description: string | null
  category: "pelatihan" | "evaluasi" | "seleksi"
  category_label: string
  status: "published" | "closed"
  status_label: string
  owner_label: string
  formatted_schedule: string
  modules_count: number
  materials_count: number
  completed_materials_count: number
  progress_percent: number
  progress_status: "not_started" | "in_progress" | "completed"
}

export default function TeacherTrainingsIndex({
  trainings = [],
}: {
  trainings: TeacherTrainingCardItem[]
}) {
  const [search, setSearch] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [progressFilter, setProgressFilter] = React.useState("all")

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return trainings.filter((t) => {
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false
      if (progressFilter !== "all" && t.progress_status !== progressFilter) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.owner_label.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q))
      )
    })
  }, [trainings, search, categoryFilter, progressFilter])

  const pagination = useTablePagination(filtered, 9, [search, categoryFilter, progressFilter])

  return (
    <TeacherLayout
      title="Pelatihan & Evaluasi"
      subtitle="Daftar program pelatihan, pengembangan kompetensi, dan evaluasi yang ditugaskan kepada Anda."
    >
      <Head title="Pelatihan & Evaluasi - Portal Guru" />

      <div className="space-y-5">
        {trainings.length > 0 && (
          <TableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Cari judul pelatihan atau penyelenggara..."
            filters={[
              {
                key: "category",
                label: "Kategori",
                value: categoryFilter,
                onChange: setCategoryFilter,
                options: [
                  { value: "all", label: "Semua Kategori" },
                  { value: "pelatihan", label: "Pelatihan" },
                  { value: "evaluasi", label: "Evaluasi Guru" },
                  { value: "seleksi", label: "Seleksi / Asesmen" },
                ],
              },
              {
                key: "progress",
                label: "Progres",
                value: progressFilter,
                onChange: setProgressFilter,
                options: [
                  { value: "all", label: "Semua Progres" },
                  { value: "not_started", label: "Belum Mulai" },
                  { value: "in_progress", label: "Sedang Berjalan" },
                  { value: "completed", label: "Selesai" },
                ],
              },
            ]}
            onResetFilters={() => {
              setCategoryFilter("all")
              setProgressFilter("all")
            }}
          />
        )}

        {pagination.paginatedItems.length === 0 ? (
          <EmptyState
            icon={<Presentation className="size-6" />}
            title={trainings.length === 0 ? "Belum Ada Pelatihan" : "Pelatihan Tidak Ditemukan"}
            description={
              trainings.length === 0
                ? "Saat ini belum ada program pelatihan atau evaluasi yang ditugaskan kepada Anda."
                : "Tidak ada pelatihan yang cocok dengan filter atau pencarian Anda."
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pagination.paginatedItems.map((training) => (
                <div
                  key={training.id}
                  className="rounded-xl border border-border bg-card p-4 shadow-2xs flex flex-col justify-between gap-4 hover:border-primary/40 transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">
                        {training.category_label}
                      </Badge>
                      {training.progress_status === "completed" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60">
                          <CheckCircle2 className="size-3" />
                          Selesai
                        </span>
                      ) : training.status === "closed" ? (
                        <Badge variant="secondary" className="text-[10px]">
                          Ditutup
                        </Badge>
                      ) : training.progress_status === "in_progress" ? (
                        <Badge variant="default" className="text-[10px]">
                          Berjalan
                        </Badge>
                      ) : null}
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-foreground line-clamp-2">
                        {training.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Building2 className="size-3 shrink-0" />
                        <span className="truncate">{training.owner_label}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3" />
                        {training.formatted_schedule}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="size-3" />
                        {training.modules_count} Modul • {training.materials_count} Materi
                      </span>
                    </div>

                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">
                          {training.completed_materials_count}/{training.materials_count} Materi Selesai
                        </span>
                        <span className="font-semibold text-foreground">
                          {training.progress_percent}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${training.progress_percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex justify-end">
                    <Link href={`/teacher/trainings/${training.id}`}>
                      <Button size="xs" variant="outline" className="text-xs gap-1">
                        <span>
                          {training.progress_status === "completed" ? "Lihat Kembali" : "Buka Pelatihan"}
                        </span>
                        <ArrowRight className="size-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <TablePagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  totalItems={pagination.totalItems}
                  perPage={pagination.perPage}
                  startItem={pagination.startItem}
                  endItem={pagination.endItem}
                  onPageChange={pagination.setPage}
                  onPerPageChange={pagination.setPerPage}
                  perPageOptions={[9, 18, 36]}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </TeacherLayout>
  )
}
