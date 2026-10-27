import * as React from "react"
import { Head, router, useForm } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  Users,
  UserCheck,
  BookOpen,
  GraduationCap,
  Building,
  Calendar,
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  HelpCircle,
  Save,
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

interface TeachingAssignment {
  id: number
  subject_id: number
  subject_name: string
  subject_code: string
  class_id: number
  class_name: string
  class_level: string
}

interface TeacherItem {
  id: number
  name: string
  email: string
  identifier: string
  school_id: number | null
  school_name?: string
  is_homeroom: boolean
  homeroom_class?: {
    id: number
    name: string
    level: string
  } | null
  teaching_subjects: string[]
  teaching_classes: string[]
  assignments: TeachingAssignment[]
  total_classes_taught: number
  total_subjects_taught: number
}

interface SchoolItem {
  id: number
  nama_unit: string
  jenjang: string
}

interface AvailableClass {
  id: number
  name: string
  level: string
  school_id: number
  homeroom_teacher_id: number | null
  homeroom_teacher_name?: string | null
}

interface AvailableSubject {
  id: number
  name: string
  code: string
  school_id: number
}

interface AdminTeachersProps {
  isYayasanAdmin: boolean
  selectedSchoolId?: number | null
  schools: SchoolItem[]
  teachers: TeacherItem[]
  availableClasses?: AvailableClass[]
  availableSubjects?: AvailableSubject[]
  summary: {
    total_teachers: number
    total_homeroom: number
    total_subject_only: number
  }
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
}

interface AssignmentDraft {
  subject_id: number
  class_id: number
}

export default function AdminTeachers({
  isYayasanAdmin,
  selectedSchoolId,
  schools = [],
  teachers = [],
  availableClasses = [],
  availableSubjects = [],
  summary,
  activeAcademicYear,
}: AdminTeachersProps) {
  const [searchTerm, setSearchTerm] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<"all" | "homeroom" | "subject">("all")

  // Modals state
  const [detailTeacher, setDetailTeacher] = React.useState<TeacherItem | null>(null)
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [editTeacher, setEditTeacher] = React.useState<TeacherItem | null>(null)

  // Check URL query on mount (e.g. ?action=create)
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      if (params.get("action") === "create") {
        setIsCreateOpen(true)
      }
    }
  }, [])

  // Form for Creating New Teacher
  const createForm = useForm({
    name: "",
    email: "",
    identifier: "",
    password: "",
    school_id: selectedSchoolId ? String(selectedSchoolId) : (schools[0]?.id ? String(schools[0].id) : ""),
    homeroom_class_id: "",
    assignments: [] as AssignmentDraft[],
  })

  // Form for Editing Teacher & Responsibilities
  const editForm = useForm({
    name: "",
    email: "",
    identifier: "",
    password: "",
    school_id: "",
    homeroom_class_id: "",
    assignments: [] as AssignmentDraft[],
  })

  // Assignment picker state for Create modal
  const [newSubjId, setNewSubjId] = React.useState("")
  const [newClassId, setNewClassId] = React.useState("")

  // Assignment picker state for Edit modal
  const [editSubjId, setEditSubjId] = React.useState("")
  const [editClassId, setEditClassId] = React.useState("")

  const handleSchoolChange = (schoolId: string) => {
    router.get(
      "/admin/teachers",
      schoolId ? { school_id: schoolId } : {},
      { preserveState: true, preserveScroll: true }
    )
  }

  // Open Edit Modal and pre-fill form
  const handleOpenEdit = (teacher: TeacherItem) => {
    setEditTeacher(teacher)
    editForm.setData({
      name: teacher.name,
      email: teacher.email,
      identifier: teacher.identifier,
      password: "",
      school_id: teacher.school_id ? String(teacher.school_id) : "",
      homeroom_class_id: teacher.homeroom_class ? String(teacher.homeroom_class.id) : "",
      assignments: teacher.assignments.map((a) => ({
        subject_id: a.subject_id,
        class_id: a.class_id,
      })),
    })
    setEditSubjId("")
    setEditClassId("")
  }

  // Handle Add Assignment in Create modal
  const handleAddCreateAssignment = () => {
    if (!newSubjId || !newClassId) return
    const sId = parseInt(newSubjId)
    const cId = parseInt(newClassId)
    const exists = createForm.data.assignments.some(
      (a) => a.subject_id === sId && a.class_id === cId
    )
    if (!exists) {
      createForm.setData("assignments", [
        ...createForm.data.assignments,
        { subject_id: sId, class_id: cId },
      ])
    }
    setNewSubjId("")
    setNewClassId("")
  }

  // Handle Remove Assignment in Create modal
  const handleRemoveCreateAssignment = (sId: number, cId: number) => {
    createForm.setData(
      "assignments",
      createForm.data.assignments.filter(
        (a) => !(a.subject_id === sId && a.class_id === cId)
      )
    )
  }

  // Handle Add Assignment in Edit modal
  const handleAddEditAssignment = () => {
    if (!editSubjId || !editClassId) return
    const sId = parseInt(editSubjId)
    const cId = parseInt(editClassId)
    const exists = editForm.data.assignments.some(
      (a) => a.subject_id === sId && a.class_id === cId
    )
    if (!exists) {
      editForm.setData("assignments", [
        ...editForm.data.assignments,
        { subject_id: sId, class_id: cId },
      ])
    }
    setEditSubjId("")
    setEditClassId("")
  }

  // Handle Remove Assignment in Edit modal
  const handleRemoveEditAssignment = (sId: number, cId: number) => {
    editForm.setData(
      "assignments",
      editForm.data.assignments.filter(
        (a) => !(a.subject_id === sId && a.class_id === cId)
      )
    )
  }

  // Submit Create Teacher
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createForm.post("/admin/teachers", {
      onSuccess: () => {
        setIsCreateOpen(false)
        createForm.reset()
      },
    })
  }

  // Submit Edit Teacher
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editTeacher) return
    editForm.put(`/admin/teachers/${editTeacher.id}`, {
      onSuccess: () => {
        setEditTeacher(null)
      },
    })
  }

  // Filtered teachers list
  const filteredTeachers = React.useMemo(() => {
    return teachers.filter((teacher) => {
      if (roleFilter === "homeroom" && !teacher.is_homeroom) return false
      if (roleFilter === "subject" && teacher.is_homeroom) return false

      if (!searchTerm.trim()) return true
      const term = searchTerm.toLowerCase()
      return (
        teacher.name.toLowerCase().includes(term) ||
        teacher.email.toLowerCase().includes(term) ||
        teacher.identifier.toLowerCase().includes(term) ||
        teacher.teaching_subjects.some((s) => s.toLowerCase().includes(term)) ||
        teacher.teaching_classes.some((c) => c.toLowerCase().includes(term)) ||
        (teacher.homeroom_class?.name && teacher.homeroom_class.name.toLowerCase().includes(term))
      )
    })
  }, [teachers, roleFilter, searchTerm])

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase()
  }

  return (
    <AdminLayout
      title="Manajemen Guru & Tenaga Pendidik"
      subtitle="Pengelolaan data pendidik, penetapan wali kelas, dan penugasan mengajar mata pelajaran"
      actions={
        <div className="flex items-center gap-2">
          {activeAcademicYear && (
            <Badge variant="outline" className="gap-1.5 py-1 px-2.5 hidden sm:inline-flex">
              <Calendar className="size-3.5 text-primary" />
              <span>
                Tahun Ajaran {activeAcademicYear.nama} ({activeAcademicYear.semester})
              </span>
            </Badge>
          )}
          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            leftIcon={<Plus className="size-4" />}
            className="text-xs font-semibold shadow-xs"
          >
            Tambah Guru
          </Button>
        </div>
      }
    >
      <Head title="Manajemen Guru - Panel Admin" />

      <div className="space-y-6">
        {/* Unit Filter Bar & Stats Banner */}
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
                placeholder="Cari guru, NIP, mapel, kelas..."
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
                Total Tenaga Pendidik
              </span>
              <span className="text-2xl font-bold text-foreground">
                {summary.total_teachers} Orang
              </span>
              <p className="text-[11px] text-muted-foreground">
                Guru aktif terdaftar dalam sistem
              </p>
            </div>
            <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
              <Users className="size-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Guru Wali Kelas
              </span>
              <span className="text-2xl font-bold text-primary">
                {summary.total_homeroom} Orang
              </span>
              <p className="text-[11px] text-muted-foreground">
                Bertanggung jawab mencatat presensi harian
              </p>
            </div>
            <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <UserCheck className="size-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Guru Mata Pelajaran
              </span>
              <span className="text-2xl font-bold text-foreground">
                {summary.total_subject_only} Orang
              </span>
              <p className="text-[11px] text-muted-foreground">
                Fokus pengajaran kurikulum & CBT
              </p>
            </div>
            <div className="size-10 rounded-lg bg-muted text-foreground flex items-center justify-center">
              <BookOpen className="size-5" />
            </div>
          </div>
        </div>

        {/* Filter Pills: All / Homeroom / Subject only */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRoleFilter("all")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              roleFilter === "all"
                ? "bg-foreground text-background font-semibold"
                : "bg-muted/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            Semua Guru ({teachers.length})
          </button>
          <button
            type="button"
            onClick={() => setRoleFilter("homeroom")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              roleFilter === "homeroom"
                ? "bg-foreground text-background font-semibold"
                : "bg-muted/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            Wali Kelas Saja ({summary.total_homeroom})
          </button>
          <button
            type="button"
            onClick={() => setRoleFilter("subject")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              roleFilter === "subject"
                ? "bg-foreground text-background font-semibold"
                : "bg-muted/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            Guru Mapel Saja ({summary.total_subject_only})
          </button>
        </div>

        {/* Main Teachers Table */}
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Daftar Tenaga Pendidik & Penugasan Mengajar
              </h3>
              <p className="text-xs text-muted-foreground">
                Kelola identitas guru, tanggung jawab wali kelas, serta mata pelajaran yang diampu
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {filteredTeachers.length} Guru
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Nama Guru & Identitas</TableHead>
                  {isYayasanAdmin && <TableHead>Unit Sekolah</TableHead>}
                  <TableHead>Tugas Wali Kelas</TableHead>
                  <TableHead>Mata Pelajaran yang Diampu</TableHead>
                  <TableHead>Rombel Kelas yang Diajar</TableHead>
                  <TableHead className="text-center">Beban Mengajar</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTeachers.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={isYayasanAdmin ? 8 : 7}
                      className="text-center py-8 text-xs text-muted-foreground"
                    >
                      Tidak ada data guru yang sesuai dengan kriteria pencarian atau filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTeachers.map((teacher, index) => (
                    <TableRow key={teacher.id}>
                      <TableCell className="text-center font-mono text-xs text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-full bg-primary/10 text-primary font-semibold text-xs flex items-center justify-center shrink-0">
                            {getInitials(teacher.name)}
                          </div>
                          <div>
                            <span className="font-semibold text-xs text-foreground block">
                              {teacher.name}
                            </span>
                            <span className="text-[11px] text-muted-foreground font-mono block">
                              NIP/NUPTK: {teacher.identifier}
                            </span>
                            <span className="text-[11px] text-muted-foreground block">
                              {teacher.email}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      {isYayasanAdmin && (
                        <TableCell>
                          <Badge variant="outline" className="text-[11px]">
                            {teacher.school_name || "-"}
                          </Badge>
                        </TableCell>
                      )}

                      <TableCell>
                        {teacher.is_homeroom && teacher.homeroom_class ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                            <UserCheck className="size-3.5" />
                            <span>Wali {teacher.homeroom_class.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                            <span className="size-1.5 rounded-full bg-muted-foreground/50" />
                            Guru Mapel
                          </span>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {teacher.teaching_subjects.length === 0 ? (
                            <span className="text-xs text-muted-foreground italic">
                              Belum ditugaskan mapel
                            </span>
                          ) : (
                            teacher.teaching_subjects.map((sub, idx) => (
                              <Badge key={idx} variant="secondary" className="text-[11px]">
                                {sub}
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {teacher.teaching_classes.length === 0 ? (
                            <span className="text-xs text-muted-foreground italic">
                              -
                            </span>
                          ) : (
                            teacher.teaching_classes.map((cls, idx) => (
                              <Badge key={idx} variant="outline" className="text-[11px]">
                                {cls}
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-center">
                        <span className="text-xs font-semibold text-foreground block">
                          {teacher.total_classes_taught} Kelas
                        </span>
                        <span className="text-[10px] text-muted-foreground block">
                          {teacher.total_subjects_taught} Mapel
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => setDetailTeacher(teacher)}
                            className="text-xs gap-1"
                            title="Lihat rincian"
                          >
                            <Eye className="size-3" />
                            Rincian
                          </Button>
                          <Button
                            size="xs"
                            variant="default"
                            onClick={() => handleOpenEdit(teacher)}
                            className="text-xs gap-1"
                            title="Edit data dan tanggung jawab"
                          >
                            <Pencil className="size-3" />
                            Edit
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

      {/* MODAL 1: TAMBAH DATA GURU BARU */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-4xl max-w-[95vw] bg-card text-foreground max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Users className="size-4 text-primary" />
              Tambah Data Tenaga Pendidik / Guru
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Masukkan identitas guru baru dan konfigurasikan tanggung jawabnya (wali kelas & jadwal mapel)
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
            {/* Bagian 1: Identitas Guru */}
            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
              <span className="text-xs font-bold text-foreground block uppercase tracking-wider">
                1. Identitas Akun Guru
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Budi Santoso, S.Pd."
                    value={createForm.data.name}
                    onChange={(e) => createForm.setData("name", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                  {createForm.errors.name && (
                    <span className="text-[11px] text-destructive block">{createForm.errors.name}</span>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">NIP / NUPTK / Identifier *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 198501102010011001"
                    value={createForm.data.identifier}
                    onChange={(e) => createForm.setData("identifier", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground font-mono focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                  {createForm.errors.identifier && (
                    <span className="text-[11px] text-destructive block">{createForm.errors.identifier}</span>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Alamat Email Resmi *</label>
                  <input
                    type="email"
                    required
                    placeholder="budi.guru@putraharapan.sch.id"
                    value={createForm.data.email}
                    onChange={(e) => createForm.setData("email", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                  {createForm.errors.email && (
                    <span className="text-[11px] text-destructive block">{createForm.errors.email}</span>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Password Awal</label>
                  <input
                    type="password"
                    placeholder="Default: password"
                    value={createForm.data.password}
                    onChange={(e) => createForm.setData("password", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                  <span className="text-[10px] text-muted-foreground block">
                    Kosongkan untuk menggunakan password default: password
                  </span>
                </div>

                {isYayasanAdmin && (
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-medium text-foreground">Penempatan Unit Sekolah *</label>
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
            </div>

            {/* Bagian 2: Tanggung Jawab Wali Kelas */}
            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-foreground block uppercase tracking-wider">
                  2. Tanggung Jawab Wali Kelas
                </span>
                <p className="text-[11px] text-muted-foreground">
                  Pilih apakah guru ini bertindak sebagai wali kelas binaan tertentu
                </p>
              </div>

              <div className="space-y-1">
                <select
                  value={createForm.data.homeroom_class_id}
                  onChange={(e) => createForm.setData("homeroom_class_id", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                >
                  <option value="">Bukan Wali Kelas (Hanya Guru Mata Pelajaran)</option>
                  {availableClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      Wali {cls.name} (Tingkat {cls.level})
                      {cls.homeroom_teacher_name ? ` • Saat ini: ${cls.homeroom_teacher_name}` : " • Belum ada wali"}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-muted-foreground block">
                  *Guru wali kelas berwenang mencatat presensi harian siswa untuk kelas tersebut.
                </span>
              </div>
            </div>

            {/* Bagian 3: Penugasan Mengajar Mata Pelajaran */}
            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-foreground block uppercase tracking-wider">
                  3. Penugasan Mata Pelajaran & Kelas yang Diajar
                </span>
                <p className="text-[11px] text-muted-foreground">
                  Tentukan kombinasi mata pelajaran dan rombel kelas yang diampu guru ini
                </p>
              </div>

              {/* Assignment Selector Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-5 space-y-1">
                  <label className="text-[11px] font-medium text-foreground">Pilih Mata Pelajaran</label>
                  <select
                    value={newSubjId}
                    onChange={(e) => setNewSubjId(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    <option value="">-- Pilih Mapel --</option>
                    {availableSubjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name} ({sub.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-5 space-y-1">
                  <label className="text-[11px] font-medium text-foreground">Pilih Kelas / Rombel</label>
                  <select
                    value={newClassId}
                    onChange={(e) => setNewClassId(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    <option value="">-- Pilih Kelas --</option>
                    {availableClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} (Tingkat {cls.level})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <Button
                    type="button"
                    size="xs"
                    onClick={handleAddCreateAssignment}
                    disabled={!newSubjId || !newClassId}
                    className="w-full text-xs"
                  >
                    + Tambah
                  </Button>
                </div>
              </div>

              {/* Selected Assignments List */}
              <div className="rounded-lg border border-border bg-background overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Mata Pelajaran</TableHead>
                      <TableHead className="text-xs">Kelas</TableHead>
                      <TableHead className="w-16 text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {createForm.data.assignments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center py-4 text-xs text-muted-foreground">
                          Belum ada penugasan mengajar yang ditambahkan.
                        </TableCell>
                      </TableRow>
                    ) : (
                      createForm.data.assignments.map((asg) => {
                        const sub = availableSubjects.find((s) => s.id === asg.subject_id)
                        const cls = availableClasses.find((c) => c.id === asg.class_id)
                        return (
                          <TableRow key={`${asg.subject_id}-${asg.class_id}`}>
                            <TableCell className="font-semibold text-xs text-foreground">
                              {sub?.name || "Mapel"} ({sub?.code})
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {cls?.name || "Kelas"}
                            </TableCell>
                            <TableCell className="text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveCreateAssignment(asg.subject_id, asg.class_id)}
                                className="text-destructive hover:text-destructive/80 p-1 cursor-pointer"
                                title="Hapus penugasan"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Dialog Footer Actions */}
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
                Simpan Data Guru
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: EDIT DATA & TANGGUNG JAWAB GURU */}
      {editTeacher && (
        <Dialog open={!!editTeacher} onOpenChange={() => setEditTeacher(null)}>
          <DialogContent className="sm:max-w-4xl max-w-[95vw] bg-card text-foreground max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Pencil className="size-4 text-primary" />
                Edit Data & Tanggung Jawab: {editTeacher.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Perbarui peran wali kelas dan daftar penugasan mata pelajaran yang diampu guru
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
              {/* Bagian 1: Identitas Guru */}
              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                <span className="text-xs font-bold text-foreground block uppercase tracking-wider">
                  1. Identitas Akun Guru
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-foreground">Nama Lengkap *</label>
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
                    <label className="text-xs font-medium text-foreground">NIP / NUPTK *</label>
                    <input
                      type="text"
                      required
                      value={editForm.data.identifier}
                      onChange={(e) => editForm.setData("identifier", e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground font-mono focus:outline-hidden focus:ring-1 focus:ring-primary"
                    />
                    {editForm.errors.identifier && (
                      <span className="text-[11px] text-destructive block">{editForm.errors.identifier}</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-foreground">Alamat Email *</label>
                    <input
                      type="email"
                      required
                      value={editForm.data.email}
                      onChange={(e) => editForm.setData("email", e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                    />
                    {editForm.errors.email && (
                      <span className="text-[11px] text-destructive block">{editForm.errors.email}</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-foreground">Ganti Password (Opsional)</label>
                    <input
                      type="password"
                      placeholder="Kosongkan jika tidak ingin diubah"
                      value={editForm.data.password}
                      onChange={(e) => editForm.setData("password", e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>

              {/* Bagian 2: Tanggung Jawab Wali Kelas */}
              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-foreground block uppercase tracking-wider">
                    2. Tanggung Jawab Wali Kelas
                  </span>
                  <p className="text-[11px] text-muted-foreground">
                    Tentukan kelas yang menjadi binaan guru ini (hanya 1 kelas per wali kelas)
                  </p>
                </div>

                <div className="space-y-1">
                  <select
                    value={editForm.data.homeroom_class_id}
                    onChange={(e) => editForm.setData("homeroom_class_id", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    <option value="">Bukan Wali Kelas (Hanya Guru Mata Pelajaran)</option>
                    {availableClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        Wali {cls.name} (Tingkat {cls.level})
                        {cls.homeroom_teacher_id === editTeacher.id
                          ? " (Saat ini dibina guru ini)"
                          : cls.homeroom_teacher_name
                          ? ` (Saat ini: ${cls.homeroom_teacher_name})`
                          : " (Belum ada wali)"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Bagian 3: Penugasan Mengajar Mata Pelajaran */}
              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-foreground block uppercase tracking-wider">
                    3. Penugasan Mengajar Mata Pelajaran & Kelas
                  </span>
                  <p className="text-[11px] text-muted-foreground">
                    Tambah atau hapus penugasan kelas dan mata pelajaran yang diampu
                  </p>
                </div>

                {/* Assignment Selector Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-5 space-y-1">
                    <label className="text-[11px] font-medium text-foreground">Pilih Mata Pelajaran</label>
                    <select
                      value={editSubjId}
                      onChange={(e) => setEditSubjId(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                    >
                      <option value="">-- Pilih Mapel --</option>
                      {availableSubjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name} ({sub.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-5 space-y-1">
                    <label className="text-[11px] font-medium text-foreground">Pilih Kelas / Rombel</label>
                    <select
                      value={editClassId}
                      onChange={(e) => setEditClassId(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                    >
                      <option value="">-- Pilih Kelas --</option>
                      {availableClasses.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} (Tingkat {cls.level})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <Button
                      type="button"
                      size="xs"
                      onClick={handleAddEditAssignment}
                      disabled={!editSubjId || !editClassId}
                      className="w-full text-xs"
                    >
                      + Tambah
                    </Button>
                  </div>
                </div>

                {/* Selected Assignments List */}
                <div className="rounded-lg border border-border bg-background overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Mata Pelajaran</TableHead>
                        <TableHead className="text-xs">Kelas / Rombel</TableHead>
                        <TableHead className="w-16 text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {editForm.data.assignments.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-4 text-xs text-muted-foreground">
                            Belum ada penugasan mengajar yang aktif.
                          </TableCell>
                        </TableRow>
                      ) : (
                        editForm.data.assignments.map((asg) => {
                          const sub = availableSubjects.find((s) => s.id === asg.subject_id)
                          const cls = availableClasses.find((c) => c.id === asg.class_id)
                          return (
                            <TableRow key={`${asg.subject_id}-${asg.class_id}`}>
                              <TableCell className="font-semibold text-xs text-foreground">
                                {sub?.name || "Mapel"} ({sub?.code})
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {cls?.name || "Kelas"}
                              </TableCell>
                              <TableCell className="text-right">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveEditAssignment(asg.subject_id, asg.class_id)}
                                  className="text-destructive hover:text-destructive/80 p-1 cursor-pointer"
                                  title="Hapus penugasan"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </TableCell>
                            </TableRow>
                          )
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Dialog Footer Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditTeacher(null)}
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
                  Perbarui Tanggung Jawab
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL 3: RINCIAN GURU */}
      {detailTeacher && (
        <Dialog open={!!detailTeacher} onOpenChange={() => setDetailTeacher(null)}>
          <DialogContent className="sm:max-w-2xl max-w-[95vw] bg-card text-foreground max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Users className="size-4 text-primary" />
                Rincian Penugasan Tenaga Pendidik
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Profil pengajaran dan tanggung jawab akademik guru pada semester aktif
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              {/* Profile Card Chip */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/30 flex items-center gap-3">
                <div className="size-11 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center">
                  {getInitials(detailTeacher.name)}
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-foreground">
                    {detailTeacher.name}
                  </h4>
                  <p className="text-xs text-muted-foreground font-mono">
                    NIP / NUPTK: {detailTeacher.identifier}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {detailTeacher.email} • {detailTeacher.school_name}
                  </p>
                </div>
              </div>

              {/* Homeroom Assignment */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-foreground block">
                  Tugas Tambahan / Wali Kelas
                </span>
                {detailTeacher.is_homeroom && detailTeacher.homeroom_class ? (
                  <div className="p-3 rounded-lg border border-primary/30 bg-primary/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <UserCheck className="size-4 text-primary" />
                      <div>
                        <span className="font-semibold text-xs text-foreground block">
                          Wali Kelas {detailTeacher.homeroom_class.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Tingkat {detailTeacher.homeroom_class.level} • Berwenang mencatat presensi harian
                        </span>
                      </div>
                    </div>
                    <Badge variant="default" className="text-xs">
                      Aktif
                    </Badge>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg border border-border bg-muted/20 text-xs text-muted-foreground">
                    Guru ini bertugas sebagai Guru Mata Pelajaran (Bukan Wali Kelas).
                  </div>
                )}
              </div>

              {/* Teaching Assignments Table */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground block">
                    Penugasan Jadwal & Rombel Mengajar ({detailTeacher.assignments.length} Sesi)
                  </span>
                </div>

                <div className="rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Mata Pelajaran</TableHead>
                        <TableHead className="text-xs">Kode</TableHead>
                        <TableHead className="text-xs text-right">Kelas / Rombel</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detailTeacher.assignments.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-4 text-xs text-muted-foreground">
                            Belum ada penugasan kelas yang tercatat untuk guru ini.
                          </TableCell>
                        </TableRow>
                      ) : (
                        detailTeacher.assignments.map((asg) => (
                          <TableRow key={asg.id}>
                            <TableCell className="font-medium text-xs text-foreground">
                              {asg.subject_name}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground font-mono">
                              {asg.subject_code}
                            </TableCell>
                            <TableCell className="text-xs font-semibold text-right">
                              <Badge variant="outline" className="text-[11px]">
                                {asg.class_name}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AdminLayout>
  )
}
