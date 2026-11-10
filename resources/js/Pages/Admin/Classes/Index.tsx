import * as React from "react"
import { Head, Link, router, useForm } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  GraduationCap,
  Users,
  UserCheck,
  Building,
  Calendar,
  Search,
  Plus,
  Pencil,
  Eye,
  ArrowRight,
  BookOpen,
  Save,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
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

interface ClassItem {
  id: number
  name: string
  level: string
  school_id: number
  school_name?: string
  academic_year?: string
  semester?: string
  homeroom_teacher_id?: number | null
  homeroom_teacher_name: string
  students_count: number
  subjects_count: number
}

interface SchoolItem {
  id: number
  nama_unit: string
  jenjang: string
}

interface TeacherOption {
  id: number
  name: string
  identifier: string
  school_id: number
  is_homeroom: boolean
  homeroom_class_name?: string | null
}

interface LevelOption {
  value: string
  label: string
}

export function getLevelOptionsByJenjang(jenjang?: string): LevelOption[] {
  if (!jenjang) {
    return [
      { value: "7", label: "Tingkat 7 (Kelas 7 SMP)" },
      { value: "8", label: "Tingkat 8 (Kelas 8 SMP)" },
      { value: "9", label: "Tingkat 9 (Kelas 9 SMP)" },
      { value: "10", label: "Tingkat 10 (Kelas 10 SMA)" },
      { value: "11", label: "Tingkat 11 (Kelas 11 SMA)" },
      { value: "12", label: "Tingkat 12 (Kelas 12 SMA)" },
    ]
  }

  const normalized = jenjang.toUpperCase()

  if (normalized.includes("SMP") || normalized.includes("MTS")) {
    return [
      { value: "7", label: "Tingkat 7 (Kelas 7 SMP)" },
      { value: "8", label: "Tingkat 8 (Kelas 8 SMP)" },
      { value: "9", label: "Tingkat 9 (Kelas 9 SMP)" },
    ]
  }

  if (normalized.includes("SMA") || normalized.includes("SMK") || normalized.includes("MA")) {
    return [
      { value: "10", label: "Tingkat 10 (Kelas 10 SMA)" },
      { value: "11", label: "Tingkat 11 (Kelas 11 SMA)" },
      { value: "12", label: "Tingkat 12 (Kelas 12 SMA)" },
    ]
  }

  if (normalized.includes("SD") || normalized.includes("MI")) {
    return [
      { value: "1", label: "Tingkat 1 (Kelas 1 SD)" },
      { value: "2", label: "Tingkat 2 (Kelas 2 SD)" },
      { value: "3", label: "Tingkat 3 (Kelas 3 SD)" },
      { value: "4", label: "Tingkat 4 (Kelas 4 SD)" },
      { value: "5", label: "Tingkat 5 (Kelas 5 SD)" },
      { value: "6", label: "Tingkat 6 (Kelas 6 SD)" },
    ]
  }

  if (normalized.includes("TK") || normalized.includes("PAUD")) {
    return [
      { value: "TK-A", label: "TK-A (Kelompok A)" },
      { value: "TK-B", label: "TK-B (Kelompok B)" },
    ]
  }

  if (normalized.includes("PLAYGROUP") || normalized.includes("KB") || normalized.includes("BERMAIN")) {
    return [
      { value: "KB", label: "Kelompok Bermain (Playgroup)" },
    ]
  }

  return [
    { value: "7", label: "Tingkat 7" },
    { value: "8", label: "Tingkat 8" },
    { value: "9", label: "Tingkat 9" },
    { value: "10", label: "Tingkat 10" },
    { value: "11", label: "Tingkat 11" },
    { value: "12", label: "Tingkat 12" },
  ]
}

interface AdminClassesProps {
  isYayasanAdmin: boolean
  selectedSchoolId?: number | null
  schools: SchoolItem[]
  classes: ClassItem[]
  availableTeachers: TeacherOption[]
  summary: {
    total_classes: number
    total_students: number
    classes_with_homeroom: number
    average_students_per_class: number
  }
  activeAcademicYear?: {
    id: number
    nama: string
    semester: string
  } | null
}

export default function AdminClasses({
  isYayasanAdmin,
  selectedSchoolId,
  schools = [],
  classes = [],
  availableTeachers = [],
  summary,
  activeAcademicYear,
}: AdminClassesProps) {
  const [searchTerm, setSearchTerm] = React.useState("")
  const [selectedLevel, setSelectedLevel] = React.useState<string>("all")

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [editingClass, setEditingClass] = React.useState<ClassItem | null>(null)

  const initialSchool = (selectedSchoolId ? schools.find((s) => s.id === selectedSchoolId) : null) || schools[0]
  const initialLevels = getLevelOptionsByJenjang(initialSchool?.jenjang)

  // Create Form
  const createForm = useForm({
    name: "",
    level: initialLevels[0]?.value || "7",
    school_id: initialSchool ? String(initialSchool.id) : "",
    homeroom_teacher_id: "",
  })

  // Edit Form
  const editForm = useForm({
    name: "",
    level: "",
    homeroom_teacher_id: "",
  })

  // Selected school for create modal
  const createSelectedSchool = React.useMemo(() => {
    if (createForm.data.school_id) {
      const found = schools.find((s) => String(s.id) === String(createForm.data.school_id))
      if (found) return found
    }
    if (selectedSchoolId) {
      const found = schools.find((s) => s.id === selectedSchoolId)
      if (found) return found
    }
    return schools[0]
  }, [schools, createForm.data.school_id, selectedSchoolId])

  // Available level options for create modal based on the selected school
  const createLevelOptions = React.useMemo(() => {
    return getLevelOptionsByJenjang(createSelectedSchool?.jenjang)
  }, [createSelectedSchool?.jenjang])

  // Selected school and level options for edit modal
  const editSelectedSchool = React.useMemo(() => {
    if (!editingClass) return schools[0]
    return schools.find((s) => s.id === editingClass.school_id) || schools[0]
  }, [editingClass, schools])

  const editLevelOptions = React.useMemo(() => {
    return getLevelOptionsByJenjang(editSelectedSchool?.jenjang)
  }, [editSelectedSchool?.jenjang])

  // Filter available teachers by selected school
  const availableTeachersForCreate = React.useMemo(() => {
    if (!createForm.data.school_id) return availableTeachers
    return availableTeachers.filter((t) => String(t.school_id) === String(createForm.data.school_id))
  }, [availableTeachers, createForm.data.school_id])

  const availableTeachersForEdit = React.useMemo(() => {
    if (!editingClass) return availableTeachers
    return availableTeachers.filter((t) => t.school_id === editingClass.school_id)
  }, [availableTeachers, editingClass])

  const handleOpenCreate = () => {
    const defaultSchool = (selectedSchoolId ? schools.find((s) => s.id === selectedSchoolId) : null) || schools[0]
    const schoolIdStr = defaultSchool ? String(defaultSchool.id) : ""
    const levels = getLevelOptionsByJenjang(defaultSchool?.jenjang)

    createForm.setData({
      name: "",
      level: levels[0]?.value || "7",
      school_id: schoolIdStr,
      homeroom_teacher_id: "",
    })
    createForm.clearErrors()
    setIsCreateOpen(true)
  }

  const handleCreateSchoolChange = (newSchoolId: string) => {
    const targetSchool = schools.find((s) => String(s.id) === String(newSchoolId))
    const levels = getLevelOptionsByJenjang(targetSchool?.jenjang)

    createForm.setData((prev) => ({
      ...prev,
      school_id: newSchoolId,
      level: levels[0]?.value || prev.level,
      homeroom_teacher_id: "",
    }))
  }

  const handleSchoolChange = (schoolId: string) => {
    router.get(
      "/admin/classes",
      schoolId ? { school_id: schoolId } : {},
      { preserveState: true, preserveScroll: true }
    )
  }

  const handleOpenEdit = (cls: ClassItem) => {
    setEditingClass(cls)
    editForm.setData({
      name: cls.name,
      level: cls.level,
      homeroom_teacher_id: cls.homeroom_teacher_id ? String(cls.homeroom_teacher_id) : "",
    })
  }

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createForm.post("/admin/classes", {
      onSuccess: () => {
        setIsCreateOpen(false)
        createForm.reset()
      },
    })
  }

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingClass) return
    editForm.put(`/admin/classes/${editingClass.id}`, {
      onSuccess: () => {
        setEditingClass(null)
      },
    })
  }

  // Get distinct levels for level filter pills
  const distinctLevels = React.useMemo(() => {
    const set = new Set<string>()
    classes.forEach((c) => set.add(c.level))
    return Array.from(set).sort((a, b) => {
      const numA = parseInt(a, 10)
      const numB = parseInt(b, 10)
      if (isNaN(numA) || isNaN(numB)) return a.localeCompare(b)
      return numA - numB
    })
  }, [classes])

  // Filtered classes list
  const filteredClasses = React.useMemo(() => {
    return classes.filter((cls) => {
      if (selectedLevel !== "all" && cls.level !== selectedLevel) return false

      if (!searchTerm.trim()) return true
      const term = searchTerm.toLowerCase()
      return (
        cls.name.toLowerCase().includes(term) ||
        cls.homeroom_teacher_name.toLowerCase().includes(term) ||
        (cls.school_name && cls.school_name.toLowerCase().includes(term))
      )
    })
  }, [classes, selectedLevel, searchTerm])

  return (
    <AdminLayout
      title="Manajemen Rombongan Belajar (Kelas)"
      subtitle="Kelola struktur kelas, penetapan wali kelas, dan alokasi peserta didik per rombel"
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
            onClick={handleOpenCreate}
            leftIcon={<Plus className="size-4" />}
            className="text-xs font-semibold shadow-xs"
          >
            Tambah Kelas
          </Button>
        </div>
      }
    >
      <Head title="Manajemen Kelas - Panel Admin" />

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
                placeholder="Cari rombel / wali kelas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Total Rombel
              </span>
              <span className="text-2xl font-bold text-foreground">
                {summary.total_classes} Kelas
              </span>
              <p className="text-[11px] text-muted-foreground">Rombongan belajar aktif</p>
            </div>
            <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
              <GraduationCap className="size-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Total Siswa Terdaftar
              </span>
              <span className="text-2xl font-bold text-foreground">
                {summary.total_students} Siswa
              </span>
              <p className="text-[11px] text-muted-foreground">Terdistribusi di kelas</p>
            </div>
            <div className="size-10 rounded-lg bg-muted text-foreground flex items-center justify-center">
              <Users className="size-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Memiliki Wali Kelas
              </span>
              <span className="text-2xl font-bold text-primary">
                {summary.classes_with_homeroom} / {summary.total_classes}
              </span>
              <p className="text-[11px] text-muted-foreground">Kelas dengan wali aktif</p>
            </div>
            <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <UserCheck className="size-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Rata-rata Siswa/Kelas
              </span>
              <span className="text-2xl font-bold text-foreground">
                {summary.average_students_per_class} Siswa
              </span>
              <p className="text-[11px] text-muted-foreground">Kepadatan per rombel</p>
            </div>
            <div className="size-10 rounded-lg bg-muted text-foreground flex items-center justify-center">
              <Users className="size-5" />
            </div>
          </div>
        </div>

        {/* Level Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedLevel("all")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              selectedLevel === "all"
                ? "bg-foreground text-background font-semibold"
                : "bg-muted/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            Semua Tingkat ({classes.length})
          </button>
          {distinctLevels.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSelectedLevel(lvl)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                selectedLevel === lvl
                  ? "bg-foreground text-background font-semibold"
                  : "bg-muted/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              Tingkat {lvl} ({classes.filter((c) => c.level === lvl).length})
            </button>
          ))}
        </div>

        {/* Classes Table */}
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Daftar Rombongan Belajar (Rombel)
              </h3>
              <p className="text-xs text-muted-foreground">
                Daftar rombel aktif, alokasi wali kelas, serta keterhubungan siswa dan mata pelajaran
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {filteredClasses.length} Rombel
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Nama Kelas</TableHead>
                  <TableHead>Tingkat</TableHead>
                  {isYayasanAdmin && <TableHead>Unit Sekolah</TableHead>}
                  <TableHead>Wali Kelas</TableHead>
                  <TableHead className="text-center">Jumlah Siswa</TableHead>
                  <TableHead className="text-center">Mata Pelajaran</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClasses.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={isYayasanAdmin ? 8 : 7}
                      className="text-center py-8 text-xs text-muted-foreground"
                    >
                      Tidak ada kelas yang sesuai dengan filter atau pencarian.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredClasses.map((cls, index) => (
                    <TableRow key={cls.id}>
                      <TableCell className="text-center font-mono text-xs text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <span className="font-bold text-xs text-foreground block">
                          {cls.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground block">
                          {cls.academic_year || "Tahun Ajaran Aktif"}
                        </span>
                      </TableCell>

                      <TableCell>
                        <Badge variant="secondary" className="text-[11px]">
                          Tingkat {cls.level}
                        </Badge>
                      </TableCell>

                      {isYayasanAdmin && (
                        <TableCell>
                          <Badge variant="outline" className="text-[11px]">
                            {cls.school_name || "-"}
                          </Badge>
                        </TableCell>
                      )}

                      <TableCell>
                        {cls.homeroom_teacher_name !== "Belum Ditentukan" ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                            <UserCheck className="size-3.5" />
                            <span>{cls.homeroom_teacher_name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">
                            Belum Ditentukan
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-center">
                        <span className="text-xs font-bold text-foreground block">
                          {cls.students_count} Siswa
                        </span>
                      </TableCell>

                      <TableCell className="text-center">
                        <span className="text-xs font-medium text-foreground block">
                          {cls.subjects_count} Mapel
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <Link href={`/admin/classes/${cls.id}`}>
                            <Button size="xs" variant="default" className="text-xs gap-1">
                              <Users className="size-3" />
                              <span>Kelola</span>
                            </Button>
                          </Link>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => handleOpenEdit(cls)}
                            className="text-xs gap-1"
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

      {/* MODAL 1: TAMBAH KELAS */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-w-[95vw] bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <GraduationCap className="size-4 text-primary" />
              Tambah Rombongan Belajar (Kelas) Baru
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Tentukan nama kelas, tingkat jenjang, dan penugasan wali kelas
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {isYayasanAdmin ? (
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-foreground">Unit Sekolah *</label>
                  <select
                    value={createForm.data.school_id}
                    onChange={(e) => handleCreateSchoolChange(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    {schools.map((sch) => (
                      <option key={sch.id} value={sch.id}>
                        {sch.nama_unit} ({sch.jenjang})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="sm:col-span-2 p-2.5 rounded-lg border border-border bg-muted/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building className="size-4 text-primary" />
                    <span className="text-xs text-muted-foreground">Unit Sekolah:</span>
                    <span className="text-xs font-semibold text-foreground">
                      {createSelectedSchool?.nama_unit}
                    </span>
                  </div>
                  <Badge variant="secondary" className="text-[10px]">
                    Jenjang {createSelectedSchool?.jenjang}
                  </Badge>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Nama Rombel / Kelas *</label>
                <input
                  type="text"
                  required
                  placeholder={
                    createSelectedSchool?.jenjang?.toUpperCase().includes("SMP")
                      ? "Contoh: Kelas 7-A, Kelas 8-B"
                      : createSelectedSchool?.jenjang?.toUpperCase().includes("SMA")
                      ? "Contoh: Kelas 10-MIPA-1, Kelas 11-IPS"
                      : createSelectedSchool?.jenjang?.toUpperCase().includes("SD")
                      ? "Contoh: Kelas 1-A, Kelas 2-B"
                      : "Contoh: Rombel Melati, Rombel Bintang"
                  }
                  value={createForm.data.name}
                  onChange={(e) => createForm.setData("name", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
                {createForm.errors.name && (
                  <span className="text-[11px] text-destructive block">{createForm.errors.name}</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Tingkat Jenjang *</label>
                <select
                  value={createForm.data.level}
                  onChange={(e) => createForm.setData("level", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                >
                  {createLevelOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-muted-foreground block">
                  *Tingkat disesuaikan otomatis dengan jenjang {createSelectedSchool?.jenjang || "unit"}
                </span>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-foreground">Penetapan Wali Kelas (Opsional)</label>
                <select
                  value={createForm.data.homeroom_teacher_id}
                  onChange={(e) => createForm.setData("homeroom_teacher_id", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                >
                  <option value="">-- Belum Ditentukan --</option>
                  {availableTeachersForCreate.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (NIP: {t.identifier})
                      {t.is_homeroom ? ` • Saat ini Wali: ${t.homeroom_class_name}` : " • Belum jadi wali"}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-muted-foreground block">
                  *Wali kelas bertugas memverifikasi dan mencatat presensi harian siswa rombel ini.
                </span>
              </div>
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
                Simpan Kelas Baru
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: EDIT KELAS */}
      {editingClass && (
        <Dialog open={!!editingClass} onOpenChange={() => setEditingClass(null)}>
          <DialogContent className="sm:max-w-2xl max-w-[95vw] bg-card text-foreground">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Pencil className="size-4 text-primary" />
                Edit Rombel: {editingClass.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Perbarui nama rombel, tingkat, atau ganti penugasan wali kelas
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 p-2.5 rounded-lg border border-border bg-muted/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building className="size-4 text-primary" />
                    <span className="text-xs text-muted-foreground">Unit Sekolah:</span>
                    <span className="text-xs font-semibold text-foreground">
                      {editingClass.school_name || editSelectedSchool?.nama_unit}
                    </span>
                  </div>
                  <Badge variant="secondary" className="text-[10px]">
                    Jenjang {editSelectedSchool?.jenjang}
                  </Badge>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Nama Rombel / Kelas *</label>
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
                  <label className="text-xs font-medium text-foreground">Tingkat Jenjang *</label>
                  <select
                    value={editForm.data.level}
                    onChange={(e) => editForm.setData("level", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    {editLevelOptions.every((opt) => opt.value !== editForm.data.level) && editForm.data.level && (
                      <option value={editForm.data.level}>Tingkat {editForm.data.level}</option>
                    )}
                    {editLevelOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-foreground">Wali Kelas</label>
                  <select
                    value={editForm.data.homeroom_teacher_id}
                    onChange={(e) => editForm.setData("homeroom_teacher_id", e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    <option value="">-- Kosongkan / Belum Ditentukan --</option>
                    {availableTeachersForEdit.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (NIP: {t.identifier})
                        {t.id === editingClass.homeroom_teacher_id
                          ? " (Wali Kelas Saat Ini)"
                          : t.is_homeroom
                          ? ` • Saat ini Wali: ${t.homeroom_class_name}`
                          : " • Belum jadi wali"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingClass(null)}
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
                  Perbarui Kelas
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </AdminLayout>
  )
}
