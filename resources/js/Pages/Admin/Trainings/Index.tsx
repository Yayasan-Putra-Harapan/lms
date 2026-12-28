import * as React from "react"
import { Head, Link, useForm } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
import { EmptyState } from "@/components/EmptyState"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import {
  Plus,
  Presentation,
  Calendar,
  Users,
  Layers,
  Building2,
  ArrowRight,
  CheckCircle2,
  Eye,
} from "lucide-react"

interface UnitOption {
  id: number
  nama_unit: string
  jenjang: string
}

interface TrainingItem {
  id: number
  title: string
  description: string | null
  category: "pelatihan" | "evaluasi" | "seleksi"
  category_label: string
  status: "draft" | "published" | "closed"
  status_label: string
  owner_scope: "yayasan" | "unit"
  owner_school_id: number | null
  owner_label: string
  target_all_units: boolean
  target_unit_ids: number[]
  target_unit_names: string[]
  enrollment_mode: "all_in_target" | "selected_teachers"
  formatted_schedule: string
  modules_count: number
  materials_count: number
  participants_count: number
  completed_count: number
  can_manage: boolean
}

interface Props {
  isYayasanAdmin: boolean
  trainings: TrainingItem[]
  units: UnitOption[]
  summary: {
    total: number
    published: number
    draft: number
    total_participants: number
  }
  activeAcademicYear?: {
    id: number
    nama: string
    semester: string
  } | null
}

const statusClasses: Record<TrainingItem["status"], string> = {
  draft: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  published: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
  closed: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
}

export default function AdminTrainingsIndex({
  isYayasanAdmin,
  trainings = [],
  units = [],
  summary,
  activeAcademicYear,
}: Props) {
  const [modalOpen, setModalOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")

  const form = useForm({
    title: "",
    description: "",
    category: "pelatihan" as TrainingItem["category"],
    target_all_units: isYayasanAdmin,
    unit_ids: isYayasanAdmin ? ([] as number[]) : units.slice(0, 1).map((u) => u.id),
    enrollment_mode: "all_in_target" as TrainingItem["enrollment_mode"],
    start_at: "",
    end_at: "",
  })

  const filteredTrainings = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return trainings.filter((t) => {
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false
      if (statusFilter !== "all" && t.status !== statusFilter) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        t.owner_label.toLowerCase().includes(q) ||
        t.target_unit_names.some((name) => name.toLowerCase().includes(q))
      )
    })
  }, [trainings, search, categoryFilter, statusFilter])

  const pagination = useTablePagination(filteredTrainings, 9, [
    search,
    categoryFilter,
    statusFilter,
  ])

  const toggleUnit = (unitId: number) => {
    const exists = form.data.unit_ids.includes(unitId)
    form.setData(
      "unit_ids",
      exists
        ? form.data.unit_ids.filter((id) => id !== unitId)
        : [...form.data.unit_ids, unitId]
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    form.post("/admin/trainings", {
      onSuccess: () => {
        setModalOpen(false)
        form.reset()
      },
    })
  }

  return (
    <AdminLayout
      title="Pelatihan Guru"
      subtitle={
        isYayasanAdmin
          ? "Kelola pelatihan, evaluasi, dan materi pengembangan guru lintas unit atau per sekolah."
          : "Kelola pelatihan internal guru di unit Anda serta pantau progres guru pada pelatihan yayasan."
      }
      actions={
        <div className="flex items-center gap-2">
          {activeAcademicYear && (
            <Badge variant="outline" className="hidden sm:inline-flex gap-1.5 py-1 px-2.5">
              <Calendar className="size-3.5 text-primary" />
              <span>
                {activeAcademicYear.nama.toLowerCase().includes("semester")
                  ? activeAcademicYear.nama
                  : `${activeAcademicYear.nama} (${activeAcademicYear.semester})`}
              </span>
            </Badge>
          )}
          <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5 text-xs font-semibold">
            <Plus className="size-3.5" />
            <span>Buat Pelatihan</span>
          </Button>
        </div>
      }
    >
      <Head title="Pelatihan Guru - Panel Admin" />

      <div className="space-y-5">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">Total Pelatihan</span>
            <span className="text-2xl font-bold text-foreground">{summary.total}</span>
            <span className="text-[11px] text-muted-foreground block">Program terdaftar</span>
          </div>
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">Dipublikasikan</span>
            <span className="text-2xl font-bold text-primary">{summary.published}</span>
            <span className="text-[11px] text-muted-foreground block">Aktif untuk guru</span>
          </div>
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">Draf</span>
            <span className="text-2xl font-bold text-foreground">{summary.draft}</span>
            <span className="text-[11px] text-muted-foreground block">Belum dipublikasikan</span>
          </div>
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">Cakupan Peserta</span>
            <span className="text-2xl font-bold text-foreground">{summary.total_participants}</span>
            <span className="text-[11px] text-muted-foreground block">Total slot guru</span>
          </div>
        </div>

        {/* Toolbar */}
        {trainings.length > 0 && (
          <TableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Cari judul pelatihan, unit, atau penyelenggara..."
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
                key: "status",
                label: "Status",
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { value: "all", label: "Semua Status" },
                  { value: "draft", label: "Draf" },
                  { value: "published", label: "Dipublikasikan" },
                  { value: "closed", label: "Ditutup" },
                ],
              },
            ]}
            onResetFilters={() => {
              setCategoryFilter("all")
              setStatusFilter("all")
            }}
          />
        )}

        {/* List */}
        {pagination.paginatedItems.length === 0 ? (
          <EmptyState
            icon={<Presentation className="size-6" />}
            title={trainings.length === 0 ? "Belum Ada Pelatihan Guru" : "Pelatihan Tidak Ditemukan"}
            description={
              trainings.length === 0
                ? "Buat program pelatihan atau evaluasi pertama untuk mendistribusikan materi kepada guru."
                : "Tidak ada pelatihan yang cocok dengan filter atau pencarian Anda."
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pagination.paginatedItems.map((training) => {
                const completionRate =
                  training.participants_count > 0
                    ? Math.round((training.completed_count / training.participants_count) * 100)
                    : 0

                return (
                  <div
                    key={training.id}
                    className="rounded-xl border border-border bg-card p-4 shadow-2xs flex flex-col justify-between gap-4 hover:border-primary/40 transition-all"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant="outline" className="text-[10px]">
                            {training.category_label}
                          </Badge>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusClasses[training.status]}`}
                          >
                            {training.status_label}
                          </span>
                        </div>
                        {!training.can_manage && (
                          <Badge variant="secondary" className="text-[10px] gap-1">
                            <Eye className="size-2.5" />
                            <span>Pantau</span>
                          </Badge>
                        )}
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-foreground line-clamp-2">
                          {training.title}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <Building2 className="size-3 shrink-0" />
                          <span className="truncate">
                            {training.owner_label} •{" "}
                            {training.target_all_units
                              ? "Semua Unit"
                              : training.target_unit_names.join(", ")}
                          </span>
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
                          <span className="text-muted-foreground inline-flex items-center gap-1">
                            <Users className="size-3" />
                            {training.completed_count}/{training.participants_count} Guru Selesai
                          </span>
                          <span className="font-semibold text-foreground">{completionRate}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${completionRate}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border/60 flex justify-end">
                      <Link href={`/admin/trainings/${training.id}`}>
                        <Button size="xs" variant="outline" className="text-xs gap-1">
                          <span>{training.can_manage ? "Kelola Pelatihan" : "Lihat Progres"}</span>
                          <ArrowRight className="size-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                )
              })}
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

      {/* Modal Buat Pelatihan */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="2xl"
        title="Buat Pelatihan Guru Baru"
        description="Setelah dibuat, Anda dapat menambahkan modul, materi, serta mengatur peserta pelatihan."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-foreground">Judul Pelatihan *</label>
              <input
                type="text"
                required
                placeholder="Contoh: Workshop Kurikulum Merdeka 2026"
                value={form.data.title}
                onChange={(e) => form.setData("title", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
              {form.errors.title && (
                <p className="text-[11px] text-destructive">{form.errors.title}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Kategori *</label>
              <select
                value={form.data.category}
                onChange={(e) =>
                  form.setData("category", e.target.value as TrainingItem["category"])
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              >
                <option value="pelatihan">Pelatihan</option>
                <option value="evaluasi">Evaluasi Guru</option>
                <option value="seleksi">Seleksi / Asesmen</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Deskripsi (Opsional)</label>
            <textarea
              rows={3}
              placeholder="Jelaskan tujuan dan ringkasan materi pelatihan..."
              value={form.data.description}
              onChange={(e) => form.setData("description", e.target.value)}
              className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Waktu Mulai (Opsional)</label>
              <input
                type="datetime-local"
                value={form.data.start_at}
                onChange={(e) => form.setData("start_at", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Waktu Selesai (Opsional)</label>
              <input
                type="datetime-local"
                value={form.data.end_at}
                onChange={(e) => form.setData("end_at", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
              {form.errors.end_at && (
                <p className="text-[11px] text-destructive">{form.errors.end_at}</p>
              )}
            </div>
          </div>

          {/* Target Unit */}
          <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3.5">
            <label className="text-xs font-semibold text-foreground block">Target Unit Sekolah</label>
            {isYayasanAdmin ? (
              <div className="space-y-2.5">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.data.target_all_units}
                    onChange={(e) => form.setData("target_all_units", e.target.checked)}
                  />
                  <span className="font-medium text-foreground">Semua Unit Yayasan</span>
                </label>

                {!form.data.target_all_units && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {units.map((unit) => {
                      const checked = form.data.unit_ids.includes(unit.id)
                      return (
                        <label
                          key={unit.id}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                            checked
                              ? "border-primary bg-primary/5 text-foreground font-medium"
                              : "border-border bg-card text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleUnit(unit.id)}
                          />
                          <span className="truncate">
                            {unit.nama_unit} ({unit.jenjang})
                          </span>
                        </label>
                      )
                    })}
                  </div>
                )}
                {form.errors.unit_ids && (
                  <p className="text-[11px] text-destructive">{form.errors.unit_ids}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-primary" />
                <span>
                  Terkunci untuk unit Anda:{" "}
                  <strong className="text-foreground">
                    {units[0]?.nama_unit || "Unit Sekolah"}
                  </strong>
                </span>
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Mode Peserta *</label>
            <select
              value={form.data.enrollment_mode}
              onChange={(e) =>
                form.setData(
                  "enrollment_mode",
                  e.target.value as TrainingItem["enrollment_mode"]
                )
              }
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            >
              <option value="all_in_target">Otomatis semua guru aktif di unit target</option>
              <option value="selected_teachers">Pilih guru peserta secara manual</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={form.processing} className="font-semibold">
              Simpan & Kelola Modul
            </Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  )
}
