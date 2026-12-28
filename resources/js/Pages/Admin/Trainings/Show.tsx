import * as React from "react"
import { Head, Link, router, useForm } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
import { ConfirmModal } from "@/components/ConfirmModal"
import { EmptyState } from "@/components/EmptyState"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  FileText,
  Link2,
  Download,
  ExternalLink,
  CheckCircle2,
  Users,
  Layers,
  MonitorPlay,
  BookOpen,
} from "lucide-react"

interface UnitOption {
  id: number
  nama_unit: string
  jenjang: string
}

interface MaterialItem {
  id: number
  title: string
  type: "file" | "link" | "text"
  file_name: string | null
  file_size: number | null
  file_url: string | null
  link_url: string | null
  content: string | null
  order: number
}

interface ModuleItem {
  id: number
  title: string
  description: string | null
  order: number
  is_published: boolean
  materials: MaterialItem[]
}

interface ParticipantItem {
  teacher_id: number
  name: string
  identifier: string
  school_id: number | null
  school_name: string
  status: "not_started" | "in_progress" | "completed"
  progress_percent: number
  started_at: string | null
  completed_at: string | null
}

interface CandidateTeacher {
  id: number
  name: string
  identifier: string
  school_id: number | null
  school_name: string
}

interface Props {
  isYayasanAdmin: boolean
  canManage: boolean
  training: {
    id: number
    title: string
    description: string | null
    category: "pelatihan" | "evaluasi" | "seleksi"
    category_label: string
    status: "draft" | "published" | "closed"
    status_label: string
    owner_scope: "yayasan" | "unit"
    owner_label: string
    target_all_units: boolean
    target_unit_ids: number[]
    target_unit_names: string[]
    enrollment_mode: "all_in_target" | "selected_teachers"
    start_at: string
    end_at: string
    formatted_schedule: string
    total_published_materials: number
  }
  modules: ModuleItem[]
  participants: ParticipantItem[]
  candidateTeachers: CandidateTeacher[]
  selectedTeacherIds: number[]
  units: UnitOption[]
}

function formatFileSize(bytes: number | null) {
  if (!bytes) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const participantStatusBadge: Record<
  ParticipantItem["status"],
  { label: string; className: string }
> = {
  completed: {
    label: "Selesai",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
  },
  in_progress: {
    label: "Berjalan",
    className: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
  },
  not_started: {
    label: "Belum Mulai",
    className: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  },
}

export default function AdminTrainingShow({
  isYayasanAdmin,
  canManage,
  training,
  modules = [],
  participants = [],
  candidateTeachers = [],
  selectedTeacherIds = [],
  units = [],
}: Props) {
  const [activeTab, setActiveTab] = React.useState<"modules" | "participants" | "cbt" | "settings">("modules")

  // Module modal state
  const [moduleModalOpen, setModuleModalOpen] = React.useState(false)
  const [editingModule, setEditingModule] = React.useState<ModuleItem | null>(null)
  const moduleForm = useForm({
    title: "",
    description: "",
    order: modules.length + 1,
    is_published: true,
  })

  // Material modal state
  const [materialModalOpen, setMaterialModalOpen] = React.useState(false)
  const [materialTargetModule, setMaterialTargetModule] = React.useState<ModuleItem | null>(null)
  const [editingMaterial, setEditingMaterial] = React.useState<MaterialItem | null>(null)
  const materialForm = useForm<{
    title: string
    type: "file" | "link" | "text"
    file: File | null
    link_url: string
    content: string
  }>({
    title: "",
    type: "file",
    file: null,
    link_url: "",
    content: "",
  })

  // Delete confirmations
  const [confirmDeleteTraining, setConfirmDeleteTraining] = React.useState(false)
  const [deletingModule, setDeletingModule] = React.useState<ModuleItem | null>(null)
  const [deletingMaterial, setDeletingMaterial] = React.useState<MaterialItem | null>(null)

  // Participant filters & manual picker
  const [participantSearch, setParticipantSearch] = React.useState("")
  const [participantStatusFilter, setParticipantStatusFilter] = React.useState("all")
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [pickedTeacherIds, setPickedTeacherIds] = React.useState<number[]>(selectedTeacherIds)
  const [pickerSearch, setPickerSearch] = React.useState("")
  const [savingParticipants, setSavingParticipants] = React.useState(false)

  React.useEffect(() => {
    setPickedTeacherIds(selectedTeacherIds)
  }, [selectedTeacherIds])

  const filteredParticipants = React.useMemo(() => {
    const q = participantSearch.trim().toLowerCase()
    return participants.filter((p) => {
      if (participantStatusFilter !== "all" && p.status !== participantStatusFilter) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.identifier.toLowerCase().includes(q) ||
        p.school_name.toLowerCase().includes(q)
      )
    })
  }, [participants, participantSearch, participantStatusFilter])

  const participantPagination = useTablePagination(filteredParticipants, 10, [
    participantSearch,
    participantStatusFilter,
  ])

  const filteredCandidates = React.useMemo(() => {
    const q = pickerSearch.trim().toLowerCase()
    if (!q) return candidateTeachers
    return candidateTeachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.identifier.toLowerCase().includes(q) ||
        t.school_name.toLowerCase().includes(q)
    )
  }, [candidateTeachers, pickerSearch])

  // Settings form
  const settingsForm = useForm({
    title: training.title,
    description: training.description || "",
    category: training.category,
    target_all_units: training.target_all_units,
    unit_ids: training.target_unit_ids,
    enrollment_mode: training.enrollment_mode,
    start_at: training.start_at,
    end_at: training.end_at,
    status: training.status,
  })

  const openCreateModule = () => {
    setEditingModule(null)
    moduleForm.setData({
      title: "",
      description: "",
      order: modules.length + 1,
      is_published: true,
    })
    setModuleModalOpen(true)
  }

  const openEditModule = (mod: ModuleItem) => {
    setEditingModule(mod)
    moduleForm.setData({
      title: mod.title,
      description: mod.description || "",
      order: mod.order,
      is_published: mod.is_published,
    })
    setModuleModalOpen(true)
  }

  const handleSaveModule = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingModule) {
      moduleForm.put(`/admin/trainings/modules/${editingModule.id}`, {
        preserveScroll: true,
        onSuccess: () => setModuleModalOpen(false),
      })
    } else {
      moduleForm.post(`/admin/trainings/${training.id}/modules`, {
        preserveScroll: true,
        onSuccess: () => setModuleModalOpen(false),
      })
    }
  }

  const openCreateMaterial = (mod: ModuleItem) => {
    setEditingMaterial(null)
    setMaterialTargetModule(mod)
    materialForm.setData({
      title: "",
      type: "file",
      file: null,
      link_url: "",
      content: "",
    })
    setMaterialModalOpen(true)
  }

  const openEditMaterial = (mod: ModuleItem, mat: MaterialItem) => {
    setEditingMaterial(mat)
    setMaterialTargetModule(mod)
    materialForm.setData({
      title: mat.title,
      type: mat.type,
      file: null,
      link_url: mat.link_url || "",
      content: mat.content || "",
    })
    setMaterialModalOpen(true)
  }

  const handleSaveMaterial = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingMaterial) {
      router.post(
        `/admin/trainings/materials/${editingMaterial.id}`,
        {
          _method: "PUT",
          title: materialForm.data.title,
          type: materialForm.data.type,
          file: materialForm.data.file,
          link_url: materialForm.data.link_url,
          content: materialForm.data.content,
        },
        {
          preserveScroll: true,
          forceFormData: true,
          onSuccess: () => setMaterialModalOpen(false),
        }
      )
    } else if (materialTargetModule) {
      materialForm.post(`/admin/trainings/modules/${materialTargetModule.id}/materials`, {
        preserveScroll: true,
        forceFormData: true,
        onSuccess: () => setMaterialModalOpen(false),
      })
    }
  }

  const handleTogglePublish = () => {
    router.put(
      `/admin/trainings/${training.id}`,
      {
        ...settingsForm.data,
        status: training.status === "published" ? "closed" : "published",
      },
      { preserveScroll: true }
    )
  }

  const handleSaveParticipants = (e: React.FormEvent) => {
    e.preventDefault()
    setSavingParticipants(true)
    router.post(
      `/admin/trainings/${training.id}/participants`,
      { teacher_ids: pickedTeacherIds },
      {
        preserveScroll: true,
        onFinish: () => setSavingParticipants(false),
        onSuccess: () => setPickerOpen(false),
      }
    )
  }

  const toggleSettingUnit = (unitId: number) => {
    const exists = settingsForm.data.unit_ids.includes(unitId)
    settingsForm.setData(
      "unit_ids",
      exists
        ? settingsForm.data.unit_ids.filter((id) => id !== unitId)
        : [...settingsForm.data.unit_ids, unitId]
    )
  }

  const completedCount = participants.filter((p) => p.status === "completed").length

  return (
    <AdminLayout
      title={training.title}
      subtitle={`${training.owner_label} • ${
        training.target_all_units ? "Semua Unit Yayasan" : training.target_unit_names.join(", ")
      } • ${training.formatted_schedule}`}
    >
      <Head title={`${training.title} - Pelatihan Guru`} />

      <div className="space-y-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/admin/trainings">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Semua Pelatihan</span>
            </Button>
          </Link>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">
              {training.category_label}
            </Badge>
            <Badge
              variant={
                training.status === "published"
                  ? "default"
                  : training.status === "closed"
                    ? "destructive"
                    : "secondary"
              }
              className="text-xs"
            >
              {training.status_label}
            </Badge>
            {canManage && (
              <Button
                size="sm"
                variant={training.status === "published" ? "outline" : "default"}
                onClick={handleTogglePublish}
                className="gap-1.5 text-xs font-semibold"
              >
                <CheckCircle2 className="size-3.5" />
                <span>
                  {training.status === "published" ? "Tutup Pelatihan" : "Publikasikan"}
                </span>
              </Button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-6 border-b border-border overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("modules")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px whitespace-nowrap ${
              activeTab === "modules"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Modul & Materi ({modules.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("participants")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px whitespace-nowrap ${
              activeTab === "participants"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Peserta & Progres ({completedCount}/{participants.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("cbt")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px whitespace-nowrap ${
              activeTab === "cbt"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Ujian & Evaluasi (CBT)
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px whitespace-nowrap ${
                activeTab === "settings"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Pengaturan
            </button>
          )}
        </div>

        {/* Tab 1: Modules & Materials */}
        {activeTab === "modules" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {training.description || "Susun modul dan unggah materi (file maks. 20 MB, tautan, atau teks) untuk guru peserta."}
              </p>
              {canManage && (
                <Button size="sm" onClick={openCreateModule} className="gap-1.5 text-xs font-semibold">
                  <Plus className="size-3.5" />
                  <span>Tambah Modul</span>
                </Button>
              )}
            </div>

            {modules.length === 0 ? (
              <EmptyState
                icon={<Layers className="size-6" />}
                title="Belum Ada Modul Pelatihan"
                description="Tambahkan modul pertama untuk mulai menyusun materi pelatihan guru."
              />
            ) : (
              <div className="space-y-4">
                {modules.map((mod) => (
                  <div
                    key={mod.id}
                    className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs"
                  >
                    <div className="px-5 py-3.5 border-b border-border/80 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-foreground">{mod.title}</h3>
                          {!mod.is_published && (
                            <Badge variant="secondary" className="text-[10px]">
                              Tersembunyi
                            </Badge>
                          )}
                        </div>
                        {mod.description && (
                          <p className="text-xs text-muted-foreground">{mod.description}</p>
                        )}
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => openCreateMaterial(mod)}
                            className="gap-1 text-xs bg-card"
                          >
                            <Plus className="size-3" />
                            <span>Tambah Materi</span>
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => openEditModule(mod)}
                            className="size-7 p-0"
                            title="Edit Modul"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => setDeletingModule(mod)}
                            className="size-7 p-0 text-muted-foreground hover:text-destructive"
                            title="Hapus Modul"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="divide-y divide-border/60">
                      {mod.materials.length === 0 ? (
                        <p className="px-5 py-4 text-xs text-muted-foreground italic">
                          Belum ada materi di modul ini.
                        </p>
                      ) : (
                        mod.materials.map((mat) => (
                          <div
                            key={mat.id}
                            className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                                {mat.type === "file" ? (
                                  <FileText className="size-4" />
                                ) : mat.type === "link" ? (
                                  <Link2 className="size-4" />
                                ) : (
                                  <BookOpen className="size-4" />
                                )}
                              </div>
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-xs font-semibold text-foreground">{mat.title}</p>
                                {mat.type === "file" && mat.file_name && (
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {mat.file_name}
                                    {mat.file_size ? ` • ${formatFileSize(mat.file_size)}` : ""}
                                  </p>
                                )}
                                {mat.type === "link" && mat.link_url && (
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {mat.link_url}
                                  </p>
                                )}
                                {mat.content && (
                                  <p className="text-[11px] text-muted-foreground line-clamp-2 whitespace-pre-line">
                                    {mat.content}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {mat.type === "file" && mat.file_url && (
                                <a href={mat.file_url}>
                                  <Button size="xs" variant="outline" className="gap-1 text-xs">
                                    <Download className="size-3" />
                                    <span>Unduh</span>
                                  </Button>
                                </a>
                              )}
                              {mat.type === "link" && mat.link_url && (
                                <a href={mat.link_url} target="_blank" rel="noopener noreferrer">
                                  <Button size="xs" variant="outline" className="gap-1 text-xs">
                                    <ExternalLink className="size-3" />
                                    <span>Buka</span>
                                  </Button>
                                </a>
                              )}
                              {canManage && (
                                <>
                                  <Button
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => openEditMaterial(mod, mat)}
                                    className="size-7 p-0"
                                    title="Edit Materi"
                                  >
                                    <Pencil className="size-3.5" />
                                  </Button>
                                  <Button
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => setDeletingMaterial(mat)}
                                    className="size-7 p-0 text-muted-foreground hover:text-destructive"
                                    title="Hapus Materi"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Participants & Progress */}
        {activeTab === "participants" && (
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-muted/10">
              <TableToolbar
                searchValue={participantSearch}
                onSearchChange={setParticipantSearch}
                searchPlaceholder="Cari nama, NIP/NUPTK, atau unit guru..."
                filters={[
                  {
                    key: "status",
                    label: "Status Progres",
                    value: participantStatusFilter,
                    onChange: setParticipantStatusFilter,
                    options: [
                      { value: "all", label: "Semua Status" },
                      { value: "completed", label: "Selesai" },
                      { value: "in_progress", label: "Sedang Berjalan" },
                      { value: "not_started", label: "Belum Mulai" },
                    ],
                  },
                ]}
                onResetFilters={() => setParticipantStatusFilter("all")}
                rightActions={
                  canManage && training.enrollment_mode === "selected_teachers" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPickerOpen(true)}
                      className="h-9 gap-1.5 text-xs font-medium"
                    >
                      <Users className="size-3.5" />
                      <span>Atur Peserta ({selectedTeacherIds.length})</span>
                    </Button>
                  ) : undefined
                }
              />
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">No</TableHead>
                    <TableHead>Nama Guru</TableHead>
                    <TableHead>Unit Sekolah</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progres Materi</TableHead>
                    <TableHead>Terakhir / Selesai</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {participantPagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                        {training.enrollment_mode === "selected_teachers" && participants.length === 0
                          ? "Belum ada peserta dipilih. Klik \"Atur Peserta\" untuk menambahkan guru."
                          : "Tidak ada guru yang cocok dengan pencarian atau filter."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    participantPagination.paginatedItems.map((p, idx) => (
                      <TableRow key={p.teacher_id}>
                        <TableCell className="text-center font-mono text-xs text-muted-foreground">
                          {participantPagination.startItem + idx}
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-semibold text-foreground">{p.name}</div>
                          <div className="text-[11px] text-muted-foreground">{p.identifier}</div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{p.school_name}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${participantStatusBadge[p.status].className}`}
                          >
                            {participantStatusBadge[p.status].label}
                          </span>
                        </TableCell>
                        <TableCell className="min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{ width: `${p.progress_percent}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-foreground w-9 text-right">
                              {p.progress_percent}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.completed_at ? `Selesai ${p.completed_at}` : p.started_at ? `Mulai ${p.started_at}` : "-"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <TablePagination
              page={participantPagination.page}
              totalPages={participantPagination.totalPages}
              totalItems={participantPagination.totalItems}
              perPage={participantPagination.perPage}
              startItem={participantPagination.startItem}
              endItem={participantPagination.endItem}
              onPageChange={participantPagination.setPage}
              onPerPageChange={participantPagination.setPerPage}
            />
          </div>
        )}

        {/* Tab 3: CBT Integration Placeholder */}
        {activeTab === "cbt" && (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center space-y-2">
            <MonitorPlay className="size-10 mx-auto text-primary/60" />
            <h3 className="text-sm font-semibold text-foreground">
              Ujian & Evaluasi CBT Guru (Tahap Berikutnya)
            </h3>
            <p className="text-xs text-muted-foreground max-w-lg mx-auto leading-relaxed">
              Struktur pelatihan ini sudah disiapkan untuk langsung terhubung ke mesin <strong>CBT tunggal</strong>{" "}
              (state recovery, single-device lock, anti-cheat, dan monitoring real-time) sehingga kuis, post-test,
              atau evaluasi guru dapat dijalankan tanpa merombak modul pelatihan.
            </p>
          </div>
        )}

        {/* Tab 4: Settings */}
        {activeTab === "settings" && canManage && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              settingsForm.put(`/admin/trainings/${training.id}`, { preserveScroll: true })
            }}
            className="rounded-xl border border-border bg-card p-5 space-y-4 max-w-3xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-medium text-foreground">Judul Pelatihan *</label>
                <input
                  type="text"
                  required
                  value={settingsForm.data.title}
                  onChange={(e) => settingsForm.setData("title", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Kategori *</label>
                <select
                  value={settingsForm.data.category}
                  onChange={(e) =>
                    settingsForm.setData(
                      "category",
                      e.target.value as Props["training"]["category"]
                    )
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
              <label className="text-xs font-medium text-foreground">Deskripsi</label>
              <textarea
                rows={3}
                value={settingsForm.data.description}
                onChange={(e) => settingsForm.setData("description", e.target.value)}
                className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Waktu Mulai</label>
                <input
                  type="datetime-local"
                  value={settingsForm.data.start_at}
                  onChange={(e) => settingsForm.setData("start_at", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Waktu Selesai</label>
                <input
                  type="datetime-local"
                  value={settingsForm.data.end_at}
                  onChange={(e) => settingsForm.setData("end_at", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Status Publikasi</label>
                <select
                  value={settingsForm.data.status}
                  onChange={(e) =>
                    settingsForm.setData(
                      "status",
                      e.target.value as Props["training"]["status"]
                    )
                  }
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                >
                  <option value="draft">Draf</option>
                  <option value="published">Dipublikasikan</option>
                  <option value="closed">Ditutup</option>
                </select>
              </div>
            </div>

            {isYayasanAdmin && (
              <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3.5">
                <label className="text-xs font-semibold text-foreground block">Target Unit Sekolah</label>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsForm.data.target_all_units}
                    onChange={(e) => settingsForm.setData("target_all_units", e.target.checked)}
                  />
                  <span className="font-medium text-foreground">Semua Unit Yayasan</span>
                </label>

                {!settingsForm.data.target_all_units && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {units.map((unit) => {
                      const checked = settingsForm.data.unit_ids.includes(unit.id)
                      return (
                        <label
                          key={unit.id}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                            checked
                              ? "border-primary bg-primary/5 text-foreground font-medium"
                              : "border-border bg-card text-muted-foreground"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSettingUnit(unit.id)}
                          />
                          <span className="truncate">
                            {unit.nama_unit} ({unit.jenjang})
                          </span>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Mode Peserta</label>
              <select
                value={settingsForm.data.enrollment_mode}
                onChange={(e) =>
                  settingsForm.setData(
                    "enrollment_mode",
                    e.target.value as Props["training"]["enrollment_mode"]
                  )
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              >
                <option value="all_in_target">Otomatis semua guru aktif di unit target</option>
                <option value="selected_teachers">Pilih guru peserta secara manual</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border">
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => setConfirmDeleteTraining(true)}
              >
                Hapus Pelatihan
              </Button>
              <Button type="submit" size="sm" loading={settingsForm.processing} className="font-semibold">
                Simpan Pengaturan
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Modal Modul */}
      <Modal
        open={moduleModalOpen}
        onClose={() => setModuleModalOpen(false)}
        maxWidth="lg"
        title={editingModule ? "Edit Modul Pelatihan" : "Tambah Modul Pelatihan"}
      >
        <form onSubmit={handleSaveModule} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3 space-y-1">
              <label className="text-xs font-medium text-foreground">Judul Modul *</label>
              <input
                type="text"
                required
                placeholder="Contoh: Modul 1 — Pengenalan Kurikulum"
                value={moduleForm.data.title}
                onChange={(e) => moduleForm.setData("title", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Urutan *</label>
              <input
                type="number"
                min={1}
                required
                value={moduleForm.data.order}
                onChange={(e) => moduleForm.setData("order", Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Deskripsi (Opsional)</label>
            <textarea
              rows={3}
              value={moduleForm.data.description}
              onChange={(e) => moduleForm.setData("description", e.target.value)}
              className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
            />
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={moduleForm.data.is_published}
              onChange={(e) => moduleForm.setData("is_published", e.target.checked)}
            />
            <span>Tampilkan modul ini kepada guru peserta</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setModuleModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={moduleForm.processing} className="font-semibold">
              Simpan Modul
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Materi */}
      <Modal
        open={materialModalOpen}
        onClose={() => setMaterialModalOpen(false)}
        maxWidth="lg"
        title={editingMaterial ? "Edit Materi Pelatihan" : "Tambah Materi Pelatihan"}
        description={materialTargetModule ? `Modul: ${materialTargetModule.title}` : undefined}
      >
        <form onSubmit={handleSaveMaterial} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Judul Materi *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Panduan Penyusunan Modul Ajar"
              value={materialForm.data.title}
              onChange={(e) => materialForm.setData("title", e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Jenis Materi *</label>
            <select
              value={materialForm.data.type}
              onChange={(e) =>
                materialForm.setData("type", e.target.value as "file" | "link" | "text")
              }
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            >
              <option value="file">File Dokumen / Media (Maks. 20 MB)</option>
              <option value="link">Tautan Luar / Video</option>
              <option value="text">Teks / Bacaan Langsung</option>
            </select>
          </div>

          {materialForm.data.type === "file" && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Unggah File {editingMaterial?.file_name ? `(Saat ini: ${editingMaterial.file_name})` : "*"}
              </label>
              <input
                type="file"
                required={!editingMaterial || !editingMaterial.file_name}
                onChange={(e) => materialForm.setData("file", e.target.files?.[0] || null)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
              <p className="text-[11px] text-muted-foreground">
                Ukuran maksimal 20 MB (disamakan dengan materi pembelajaran siswa).
              </p>
            </div>
          )}

          {materialForm.data.type === "link" && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">URL Tautan *</label>
              <input
                type="url"
                required
                placeholder="https://..."
                value={materialForm.data.link_url}
                onChange={(e) => materialForm.setData("link_url", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              {materialForm.data.type === "text" ? "Isi Materi *" : "Catatan Tambahan (Opsional)"}
            </label>
            <textarea
              rows={materialForm.data.type === "text" ? 6 : 3}
              required={materialForm.data.type === "text"}
              placeholder={
                materialForm.data.type === "text"
                  ? "Tuliskan isi bacaan atau ringkasan materi..."
                  : "Keterangan singkat mengenai materi..."
              }
              value={materialForm.data.content}
              onChange={(e) => materialForm.setData("content", e.target.value)}
              className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setMaterialModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={materialForm.processing} className="font-semibold">
              Simpan Materi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Atur Peserta Manual */}
      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        maxWidth="2xl"
        title="Pilih Guru Peserta Pelatihan"
        description="Centang guru yang diikutsertakan pada pelatihan ini."
      >
        <form onSubmit={handleSaveParticipants} className="space-y-4">
          <input
            type="text"
            placeholder="Cari nama, NIP/NUPTK, atau unit..."
            value={pickerSearch}
            onChange={(e) => setPickerSearch(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
          />

          <div className="max-h-72 overflow-y-auto border border-border rounded-lg divide-y divide-border/60">
            {filteredCandidates.length === 0 ? (
              <p className="p-4 text-xs text-muted-foreground text-center">
                Tidak ada data guru tersedia.
              </p>
            ) : (
              filteredCandidates.map((teacher) => {
                const checked = pickedTeacherIds.includes(teacher.id)
                return (
                  <label
                    key={teacher.id}
                    className="flex items-center gap-3 px-3 py-2.5 text-xs cursor-pointer hover:bg-muted/30"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setPickedTeacherIds((prev) =>
                          prev.includes(teacher.id)
                            ? prev.filter((id) => id !== teacher.id)
                            : [...prev, teacher.id]
                        )
                      }
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">{teacher.name}</div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {teacher.identifier} • {teacher.school_name}
                      </div>
                    </div>
                  </label>
                )
              })
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border">
            <span className="text-xs text-muted-foreground">
              Terpilih: <strong className="text-foreground">{pickedTeacherIds.length}</strong> guru
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" loading={savingParticipants} className="font-semibold">
                Simpan Peserta
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={confirmDeleteTraining}
        onClose={() => setConfirmDeleteTraining(false)}
        onConfirm={() => router.delete(`/admin/trainings/${training.id}`)}
        title="Hapus Pelatihan Guru"
        message={`Hapus pelatihan "${training.title}" beserta seluruh modul, materi, dan riwayat progres guru?`}
        confirmText="Ya, Hapus"
        variant="danger"
      />

      <ConfirmModal
        open={!!deletingModule}
        onClose={() => setDeletingModule(null)}
        onConfirm={() => {
          if (!deletingModule) return
          router.delete(`/admin/trainings/modules/${deletingModule.id}`, {
            preserveScroll: true,
            onFinish: () => setDeletingModule(null),
          })
        }}
        title="Hapus Modul Pelatihan"
        message={`Hapus modul "${deletingModule?.title}" beserta seluruh materi di dalamnya?`}
        confirmText="Ya, Hapus"
        variant="danger"
      />

      <ConfirmModal
        open={!!deletingMaterial}
        onClose={() => setDeletingMaterial(null)}
        onConfirm={() => {
          if (!deletingMaterial) return
          router.delete(`/admin/trainings/materials/${deletingMaterial.id}`, {
            preserveScroll: true,
            onFinish: () => setDeletingMaterial(null),
          })
        }}
        title="Hapus Materi"
        message={`Hapus materi "${deletingMaterial?.title}"?`}
        confirmText="Ya, Hapus"
        variant="danger"
      />
    </AdminLayout>
  )
}
