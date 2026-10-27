import * as React from "react"
import { Head, router, useForm } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  BookOpen,
  Users,
  GraduationCap,
  Building,
  Search,
  Plus,
  Pencil,
  Eye,
  Save,
  CheckCircle2,
  Calendar,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Alert } from "@/components/Alert"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface SubjectTeacher {
  id: number
  name: string
}

interface SubjectClass {
  id: number
  name: string
}

interface SubjectAssignment {
  id: number
  teacher_name: string
  class_name: string
  class_level: string
}

interface SubjectItem {
  id: number
  name: string
  code: string
  school_id: number
  school_name?: string
  teachers: SubjectTeacher[]
  teachers_count: number
  classes: SubjectClass[]
  classes_count: number
  assignments: SubjectAssignment[]
}

interface SchoolItem {
  id: number
  nama_unit: string
  jenjang: string
}

interface AdminSubjectsProps {
  isYayasanAdmin: boolean
  selectedSchoolId?: number | null
  schools: SchoolItem[]
  subjects: SubjectItem[]
  summary: {
    total_subjects: number
    total_teachers_assigned: number
    total_classes_covered: number
  }
}

export default function AdminSubjects({
  isYayasanAdmin,
  selectedSchoolId,
  schools = [],
  subjects = [],
  summary,
}: AdminSubjectsProps) {
  const [searchTerm, setSearchTerm] = React.useState("")

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [editingSubject, setEditingSubject] = React.useState<SubjectItem | null>(null)
  const [distributionSubject, setDistributionSubject] = React.useState<SubjectItem | null>(null)

  // Create Form
  const createForm = useForm({
    name: "",
    code: "",
    school_id: selectedSchoolId ? String(selectedSchoolId) : (schools[0]?.id ? String(schools[0].id) : ""),
  })

  // Edit Form
  const editForm = useForm({
    name: "",
    code: "",
  })

  const handleSchoolChange = (schoolId: string) => {
    router.get(
      "/admin/subjects",
      schoolId ? { school_id: schoolId } : {},
      { preserveState: true, preserveScroll: true }
    )
  }

  const handleOpenEdit = (sub: SubjectItem) => {
    setEditingSubject(sub)
    editForm.setData({
      name: sub.name,
      code: sub.code,
    })
  }

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createForm.post("/admin/subjects", {
      onSuccess: () => {
        setIsCreateOpen(false)
        createForm.reset()
      },
    })
  }

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSubject) return
    editForm.put(`/admin/subjects/${editingSubject.id}`, {
      onSuccess: () => {
        setEditingSubject(null)
      },
    })
  }

  // Filtered subjects list
  const filteredSubjects = React.useMemo(() => {
    if (!searchTerm.trim()) return subjects
    const term = searchTerm.toLowerCase()
    return subjects.filter(
      (sub) =>
        sub.name.toLowerCase().includes(term) ||
        sub.code.toLowerCase().includes(term) ||
        (sub.school_name && sub.school_name.toLowerCase().includes(term)) ||
        sub.teachers.some((t) => t.name.toLowerCase().includes(term)) ||
        sub.classes.some((c) => c.name.toLowerCase().includes(term))
    )
  }, [subjects, searchTerm])

  return (
    <AdminLayout
      title="Manajemen Mata Pelajaran"
      subtitle="Pengelolaan kurikulum mata pelajaran dan distribusi penugasan guru pengampu"
      actions={
        <Button
          size="sm"
          onClick={() => setIsCreateOpen(true)}
          leftIcon={<Plus className="size-4" />}
          className="text-xs font-semibold shadow-xs"
        >
          Tambah Mata Pelajaran
        </Button>
      }
    >
      <Head title="Mata Pelajaran - Panel Admin" />

      <div className="space-y-6">
        {/* Unit Filter Bar & Search */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* School Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mr-1">
                <Building className="size-3.5" />
                Unit Sekolah:
              </span>

              {isYayasanAdmin ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleSchoolChange("")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                      !selectedSchoolId
                        ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Semua Unit
                  </button>
                  {schools.map((school) => (
                    <button
                      key={school.id}
                      type="button"
                      onClick={() => handleSchoolChange(school.id.toString())}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        selectedSchoolId === school.id
                          ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {school.nama_unit}
                    </button>
                  ))}
                </>
              ) : (
                <Badge variant="secondary" className="text-xs font-semibold">
                  {schools[0]?.nama_unit || "Unit Sekolah Anda"}
                </Badge>
              )}
            </div>

            {/* Quick Search */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Cari mapel, kode, guru..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Total Mata Pelajaran
              </span>
              <span className="text-2xl font-bold text-foreground">
                {summary.total_subjects} Mapel
              </span>
              <p className="text-[11px] text-muted-foreground">Kurikulum aktif terdaftar</p>
            </div>
            <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
              <BookOpen className="size-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Guru Pengampu Aktif
              </span>
              <span className="text-2xl font-bold text-primary">
                {summary.total_teachers_assigned} Guru
              </span>
              <p className="text-[11px] text-muted-foreground">Memiliki penugasan jadwal</p>
            </div>
            <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Users className="size-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Rombel Terlayani
              </span>
              <span className="text-2xl font-bold text-foreground">
                {summary.total_classes_covered} Rombel
              </span>
              <p className="text-[11px] text-muted-foreground">Kelas dengan jadwal mapel</p>
            </div>
            <div className="size-10 rounded-lg bg-muted text-foreground flex items-center justify-center">
              <GraduationCap className="size-5" />
            </div>
          </div>
        </div>

        {/* Subjects Table */}
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Daftar Mata Pelajaran
              </h3>
              <p className="text-xs text-muted-foreground">
                Daftar kurikulum mata pelajaran per unit sekolah dan distribusi guru pengampu
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {filteredSubjects.length} Mata Pelajaran
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Mata Pelajaran</TableHead>
                  <TableHead className="w-32">Kode</TableHead>
                  {isYayasanAdmin && <TableHead>Unit Sekolah</TableHead>}
                  <TableHead>Guru Pengampu</TableHead>
                  <TableHead>Rombel yang Diajar</TableHead>
                  <TableHead className="text-center">Distribusi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSubjects.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={isYayasanAdmin ? 8 : 7}
                      className="text-center py-8 text-xs text-muted-foreground"
                    >
                      Tidak ada mata pelajaran yang sesuai dengan filter atau pencarian.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSubjects.map((sub, index) => (
                    <TableRow key={sub.id}>
                      <TableCell className="text-center font-mono text-xs text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <span className="font-bold text-xs text-foreground block">
                          {sub.name}
                        </span>
                      </TableCell>

                      <TableCell>
                        <Badge variant="outline" className="text-[11px] font-mono">
                          {sub.code}
                        </Badge>
                      </TableCell>

                      {isYayasanAdmin && (
                        <TableCell>
                          <Badge variant="outline" className="text-[11px]">
                            {sub.school_name || "-"}
                          </Badge>
                        </TableCell>
                      )}

                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {sub.teachers.length === 0 ? (
                            <span className="text-xs text-muted-foreground italic">
                              Belum ditugaskan
                            </span>
                          ) : (
                            sub.teachers.map((t) => (
                              <Badge key={t.id} variant="secondary" className="text-[11px]">
                                {t.name}
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {sub.classes.length === 0 ? (
                            <span className="text-xs text-muted-foreground italic">-</span>
                          ) : (
                            sub.classes.map((c) => (
                              <Badge key={c.id} variant="outline" className="text-[11px]">
                                {c.name}
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-center">
                        <span className="text-xs font-semibold text-foreground block">
                          {sub.teachers_count} Guru
                        </span>
                        <span className="text-[10px] text-muted-foreground block">
                          {sub.classes_count} Rombel
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => setDistributionSubject(sub)}
                            className="text-xs gap-1"
                            title="Lihat distribusi guru & rombel"
                          >
                            <Eye className="size-3" />
                            <span>Distribusi</span>
                          </Button>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => handleOpenEdit(sub)}
                            className="text-xs gap-1"
                            title="Edit mata pelajaran"
                          >
                            <Pencil className="size-3" />
                            <span>Edit</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* MODAL 1: TAMBAH MAPEL */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-w-[95vw] bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <BookOpen className="size-4 text-primary" />
              Tambah Mata Pelajaran Baru
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Masukkan nama mata pelajaran kurikulum dan kode uniknya
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Nama Mata Pelajaran *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Informatika, Kimia"
                  value={createForm.data.name}
                  onChange={(e) => createForm.setData("name", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
                {createForm.errors.name && (
                  <span className="text-[11px] text-destructive block">{createForm.errors.name}</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Kode Mapel Unik *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: INF-SMP, KIM-SMA"
                  value={createForm.data.code}
                  onChange={(e) => createForm.setData("code", e.target.value.toUpperCase())}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground font-mono focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
                {createForm.errors.code && (
                  <span className="text-[11px] text-destructive block">{createForm.errors.code}</span>
                )}
              </div>

              {isYayasanAdmin && (
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-foreground">Unit Sekolah *</label>
                  <select
                    value={createForm.data.school_id}
                    onChange={(e) => createForm.setData("school_id", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    {schools.map((sch) => (
                      <option key={sch.id} value={sch.id}>
                        {sch.nama_unit} ({sch.jenjang})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={createForm.processing}
                leftIcon={<Save className="size-4" />}
                className="font-semibold"
              >
                Simpan Mata Pelajaran
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: EDIT MAPEL */}
      {editingSubject && (
        <Dialog open={!!editingSubject} onOpenChange={() => setEditingSubject(null)}>
          <DialogContent className="sm:max-w-2xl max-w-[95vw] bg-card text-foreground">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Pencil className="size-4 text-primary" />
                Edit Mata Pelajaran: {editingSubject.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Perbarui nama dan kode mata pelajaran
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Nama Mata Pelajaran *</label>
                  <input
                    type="text"
                    required
                    value={editForm.data.name}
                    onChange={(e) => editForm.setData("name", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                  {editForm.errors.name && (
                    <span className="text-[11px] text-destructive block">{editForm.errors.name}</span>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Kode Mapel *</label>
                  <input
                    type="text"
                    required
                    value={editForm.data.code}
                    onChange={(e) => editForm.setData("code", e.target.value.toUpperCase())}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground font-mono focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                  {editForm.errors.code && (
                    <span className="text-[11px] text-destructive block">{editForm.errors.code}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingSubject(null)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={editForm.processing}
                  leftIcon={<Save className="size-4" />}
                  className="font-semibold"
                >
                  Perbarui Mapel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL 3: RINCIAN DISTRIBUSI PENGAMPU */}
      {distributionSubject && (
        <Dialog open={!!distributionSubject} onOpenChange={() => setDistributionSubject(null)}>
          <DialogContent className="sm:max-w-2xl max-w-[95vw] bg-card text-foreground">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <BookOpen className="size-4 text-primary" />
                Distribusi Pengajar: {distributionSubject.name} ({distributionSubject.code})
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Daftar rombel kelas dan guru yang mengampu mata pelajaran ini
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-2">
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-center">No</TableHead>
                      <TableHead>Kelas / Rombel</TableHead>
                      <TableHead>Tingkat</TableHead>
                      <TableHead>Guru Pengampu</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {distributionSubject.assignments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-6 text-xs text-muted-foreground">
                          Belum ada penugasan guru untuk mata pelajaran ini di kelas manapun.
                        </TableCell>
                      </TableRow>
                    ) : (
                      distributionSubject.assignments.map((asg, idx) => (
                        <TableRow key={asg.id}>
                          <TableCell className="text-center font-mono text-xs text-muted-foreground">
                            {idx + 1}
                          </TableCell>
                          <TableCell className="font-semibold text-xs text-foreground">
                            {asg.class_name}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            Tingkat {asg.class_level}
                          </TableCell>
                          <TableCell className="text-xs font-medium text-foreground">
                            {asg.teacher_name}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-center justify-end pt-2">
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => setDistributionSubject(null)}
                >
                  Tutup
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AdminLayout>
  )
}
