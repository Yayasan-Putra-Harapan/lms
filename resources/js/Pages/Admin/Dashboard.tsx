import * as React from "react"
import { Head, Link, router } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  Building2,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  CalendarCheck,
  CheckCircle,
  Clock,
  Sparkles,
  UserCheck,
  Search,
  ArrowRight,
  ShieldCheck,
  Plus,
  Pencil,
  BarChart3,
  Filter,
  RefreshCw,
  ExternalLink,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"

interface SchoolData {
  id: number
  mdm_id?: number
  kode_unit?: string
  nama_unit: string
  jenjang: string
  kepala_sekolah?: string | null
  is_aktif: boolean
  total_siswa: number
  total_guru: number
  total_classes: number
  total_subjects: number
  student_teacher_ratio: number
  attendance_rate?: number | null
}

interface ClassData {
  id: number
  name: string
  level: string
  school_id?: number
  school_name?: string
  homeroom_teacher: string
  students_count: number
}

interface TeacherData {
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
  assignments: Array<{
    id: number
    subject_name: string
    subject_code: string
    class_name: string
    class_level: string
  }>
  total_classes_taught: number
  total_subjects_taught: number
}

interface AdminDashboardProps {
  stats: {
    total_schools: number
    total_teachers: number
    total_students: number
    total_classes: number
    total_subjects: number
    overall_attendance_rate?: number | null
  }
  schools: SchoolData[]
  selectedSchoolId?: number | null
  recentClasses: ClassData[]
  teachers?: TeacherData[]
  activeAcademicYear?: {
    nama: string
    semester: string
    kode?: string
  } | null
  isYayasanAdmin: boolean
}

export default function AdminDashboard({
  stats,
  schools = [],
  selectedSchoolId = null,
  recentClasses = [],
  teachers = [],
  activeAcademicYear,
  isYayasanAdmin,
}: AdminDashboardProps) {
  const [teacherSearch, setTeacherSearch] = React.useState("")
  const [teacherRoleFilter, setTeacherRoleFilter] = React.useState<"all" | "homeroom" | "subject">("all")
  const [teacherSchoolFilter, setTeacherSchoolFilter] = React.useState<string>(
    selectedSchoolId ? String(selectedSchoolId) : "all"
  )

  // Handle unit switcher for Yayasan Admin
  const handleSchoolChange = (schoolId: string) => {
    if (schoolId === "all") {
      router.get("/admin/dashboard", {}, { preserveState: true, preserveScroll: true })
    } else {
      router.get(
        "/admin/dashboard",
        { school_id: schoolId },
        { preserveState: true, preserveScroll: true }
      )
    }
  }

  // Filtered teachers list
  const filteredTeachers = React.useMemo(() => {
    return teachers.filter((teacher) => {
      if (teacherRoleFilter === "homeroom" && !teacher.is_homeroom) return false
      if (teacherRoleFilter === "subject" && teacher.is_homeroom) return false

      if (teacherSchoolFilter !== "all" && String(teacher.school_id) !== teacherSchoolFilter) {
        return false
      }

      if (!teacherSearch.trim()) return true
      const term = teacherSearch.toLowerCase()
      return (
        teacher.name.toLowerCase().includes(term) ||
        teacher.email.toLowerCase().includes(term) ||
        teacher.identifier.toLowerCase().includes(term) ||
        teacher.teaching_subjects.some((s) => s.toLowerCase().includes(term)) ||
        teacher.teaching_classes.some((c) => c.toLowerCase().includes(term)) ||
        (teacher.homeroom_class?.name && teacher.homeroom_class.name.toLowerCase().includes(term))
      )
    })
  }, [teachers, teacherRoleFilter, teacherSchoolFilter, teacherSearch])

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase()
  }

  const getJenjangBadge = (jenjang: string) => {
    switch (jenjang) {
      case "Playgroup":
        return <Badge variant="outline" className="text-[11px] border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40">Playgroup</Badge>
      case "TK":
        return <Badge variant="outline" className="text-[11px] border-purple-300 text-purple-700 dark:border-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40">TK</Badge>
      case "SD":
        return <Badge variant="outline" className="text-[11px] border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40">SD</Badge>
      case "SMP":
      case "SMP Boarding":
        return <Badge variant="outline" className="text-[11px] border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40">{jenjang}</Badge>
      case "SMA":
      case "SMA Boarding":
        return <Badge variant="outline" className="text-[11px] border-indigo-300 text-indigo-700 dark:border-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40">{jenjang}</Badge>
      default:
        return <Badge variant="secondary" className="text-[11px]">{jenjang}</Badge>
    }
  }

  // Selected school object if filtered
  const activeSelectedSchool = selectedSchoolId
    ? schools.find((s) => s.id === selectedSchoolId)
    : null

  return (
    <AdminLayout
      title={isYayasanAdmin ? "Ringkasan Eksekutif Yayasan" : "Dashboard Administrator Unit Sekolah"}
      subtitle={
        isYayasanAdmin
          ? activeSelectedSchool
            ? `Filter Aktif: ${activeSelectedSchool.nama_unit} — Ringkasan unit sekolah`
            : "Pusat pemantauan makro dan analitik terpadu 7 unit sekolah di bawah naungan Yayasan Putra Harapan"
          : "Pengelolaan data akademik dan operasional unit sekolah"
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {activeAcademicYear && (
            <Badge variant="outline" className="gap-1.5 py-1 px-2.5">
              <Calendar className="size-3.5 text-primary" />
              <span>
                T.A. {activeAcademicYear.nama} ({activeAcademicYear.semester})
              </span>
            </Badge>
          )}

          {isYayasanAdmin && schools.length > 0 && (
            <div className="inline-flex items-center gap-1.5 bg-background border border-border rounded-lg px-2.5 py-1 shadow-2xs">
              <Filter className="size-3 text-muted-foreground" />
              <select
                aria-label="Filter Unit Sekolah"
                value={selectedSchoolId ? String(selectedSchoolId) : "all"}
                onChange={(e) => handleSchoolChange(e.target.value)}
                className="text-xs bg-transparent border-0 text-foreground font-medium focus:ring-0 cursor-pointer pr-1"
              >
                <option value="all">Semua Unit Yayasan ({schools.length} Sekolah)</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama_unit} ({s.kode_unit})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      }
    >
      <Head title={isYayasanAdmin ? "Ringkasan Eksekutif Yayasan" : "Dashboard Admin"} />

      {/* Hero Welcome Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
            <Sparkles className="size-3.5" />
            {isYayasanAdmin ? "Supervisi Terpadu Yayasan Putra Harapan" : "Akses Administrator Unit Sekolah"}
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {isYayasanAdmin
              ? activeSelectedSchool
                ? `Ringkasan Eksekutif: ${activeSelectedSchool.nama_unit}`
                : "Pusat Data & Analitik 7 Unit Sekolah"
              : "Pusat Data Unit Sekolah"}
          </h2>
          <p className="text-sm text-muted-foreground max-w-3xl">
            {isYayasanAdmin
              ? "Memantau performa makro 7 sekolah (Playgroup, TK, SD, SMP Reguler, SMP Boarding, SMA Reguler, dan SMA Boarding). Informasi tersinkronisasi otomatis dengan Master Data Management (MDM)."
              : "Kelola data operasional sekolah Anda, pantau tenaga pendidik, rekap presensi harian siswa, dan pemantauan rombongan belajar."}
          </p>
        </div>
      </div>

      {/* KPI Stats Cards - 5 Cards Responsif */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Sekolah */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              {isYayasanAdmin ? "Unit Sekolah Aktif" : "Status Unit"}
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_schools} Unit
            </div>
            <p className="text-xs text-muted-foreground truncate max-w-[130px]">
              {isYayasanAdmin ? "Playgroup s/d SMA Brd" : schools[0]?.nama_unit || "Unit Sekolah"}
            </p>
          </div>
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Building2 className="size-5" />
          </div>
        </div>

        {/* Siswa Terdaftar */}
        <Link
          href="/admin/classes"
          className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between hover:border-primary/50 hover:shadow-xs transition-all group"
        >
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Total Peserta Didik
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_students} Siswa
            </div>
            <p className="text-xs text-muted-foreground">
              Di {stats.total_classes} rombel kelas &rarr;
            </p>
          </div>
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            <GraduationCap className="size-5" />
          </div>
        </Link>

        {/* Guru */}
        <Link
          href="/admin/teachers"
          className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between hover:border-primary/50 hover:shadow-xs transition-all group"
        >
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Tenaga Pendidik
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_teachers} Guru
            </div>
            <p className="text-xs text-muted-foreground">
              {isYayasanAdmin ? "Seluruh unit sekolah &rarr;" : "Kelola penugasan &rarr;"}
            </p>
          </div>
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            <Users className="size-5" />
          </div>
        </Link>

        {/* Rata-Rata Kehadiran */}
        <Link
          href="/admin/attendance"
          className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between hover:border-primary/50 hover:shadow-xs transition-all group"
        >
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              {isYayasanAdmin ? "Rata-rata Presensi" : "Presensi Siswa"}
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.overall_attendance_rate !== null ? `${stats.overall_attendance_rate}%` : "-"}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.overall_attendance_rate !== null ? "Tingkat kehadiran aktif &rarr;" : "Belum ada sesi presensi &rarr;"}
            </p>
          </div>
          <div className="size-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
            <CalendarCheck className="size-5" />
          </div>
        </Link>

        {/* Mata Pelajaran */}
        <Link
          href="/admin/subjects"
          className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between hover:border-primary/50 hover:shadow-xs transition-all group"
        >
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Mata Pelajaran
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_subjects} Mapel
            </div>
            <p className="text-xs text-muted-foreground">
              Kurikulum semester &rarr;
            </p>
          </div>
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            <BookOpen className="size-5" />
          </div>
        </Link>
      </div>

      {/* Matriks Komparasi 7 Unit Sekolah (KHUSUS ADMIN YAYASAN) */}
      {isYayasanAdmin && (
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
          <div className="p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <BarChart3 className="size-4 text-primary" />
                <h3 className="text-base font-bold tracking-tight text-foreground">
                  Matriks Komparasi 7 Unit Sekolah Yayasan
                </h3>
                <Badge variant="secondary" className="text-xs">
                  {schools.length} Unit
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Ringkasan komparatif peserta didik, tenaga pendidik, rasio siswa:guru, dan performa presensi seluruh sekolah
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectedSchoolId && (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => handleSchoolChange("all")}
                  className="text-xs gap-1"
                >
                  <RefreshCw className="size-3" />
                  <span>Reset Filter</span>
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Unit Sekolah</TableHead>
                  <TableHead>Jenjang</TableHead>
                  <TableHead>Kepala Sekolah</TableHead>
                  <TableHead className="text-center">Siswa</TableHead>
                  <TableHead className="text-center">Guru</TableHead>
                  <TableHead className="text-center">Rasio (G : S)</TableHead>
                  <TableHead className="text-center">Rombel</TableHead>
                  <TableHead className="text-center">Kehadiran</TableHead>
                  <TableHead className="text-center">Status MDM</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schools.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-xs text-muted-foreground">
                      Belum ada data unit sekolah yang terdaftar.
                    </TableCell>
                  </TableRow>
                ) : (
                  schools.map((school, index) => {
                    const isRowSelected = selectedSchoolId === school.id
                    return (
                      <TableRow
                        key={school.id}
                        className={isRowSelected ? "bg-primary/5 hover:bg-primary/10" : undefined}
                      >
                        <TableCell className="text-center font-mono text-xs text-muted-foreground">
                          {index + 1}
                        </TableCell>
                        <TableCell>
                          <div>
                            <span className="font-semibold text-xs text-foreground block">
                              {school.nama_unit}
                            </span>
                            <span className="text-[11px] text-muted-foreground font-mono">
                              Kode: {school.kode_unit || "-"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getJenjangBadge(school.jenjang)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {school.kepala_sekolah || "-"}
                        </TableCell>
                        <TableCell className="text-center font-semibold text-xs text-foreground">
                          {school.total_siswa}
                        </TableCell>
                        <TableCell className="text-center font-semibold text-xs text-foreground">
                          {school.total_guru}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="text-xs font-mono text-muted-foreground">
                            {school.total_guru > 0
                              ? `1 : ${school.student_teacher_ratio}`
                              : "-"}
                          </span>
                        </TableCell>
                        <TableCell className="text-center font-medium text-xs">
                          {school.total_classes}
                        </TableCell>
                        <TableCell className="text-center">
                          {school.attendance_rate !== null ? (
                            <Badge
                              variant="outline"
                              className={`text-[11px] font-mono ${
                                school.attendance_rate >= 85
                                  ? "border-emerald-300 text-emerald-700 bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:bg-emerald-950/40"
                                  : "border-amber-300 text-amber-700 bg-amber-50 dark:border-amber-800 dark:text-amber-300 dark:bg-amber-950/40"
                              }`}
                            >
                              {school.attendance_rate}%
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-[10px] gap-1 border-primary/20 bg-primary/5 text-primary">
                            <CheckCircle className="size-2.5" />
                            <span>MDM #{school.mdm_id ?? school.id}</span>
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="xs"
                              variant={isRowSelected ? "default" : "outline"}
                              onClick={() => handleSchoolChange(isRowSelected ? "all" : String(school.id))}
                              className="text-xs h-7 px-2"
                            >
                              {isRowSelected ? "Reset" : "Filter"}
                            </Button>
                            <Link href={`/admin/classes?school_id=${school.id}`}>
                              <Button size="xs" variant="ghost" className="text-xs h-7 px-2 gap-1 text-muted-foreground hover:text-foreground">
                                <span>Rombel</span>
                                <ExternalLink className="size-3" />
                              </Button>
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Visualisasi Distribusi Peserta Didik per Jenjang (KHUSUS ADMIN YAYASAN) */}
      {isYayasanAdmin && schools.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
          <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  Sebaran Siswa & Kapasitas per Unit Sekolah
                </h3>
                <p className="text-xs text-muted-foreground">
                  Proporsi peserta didik aktif di 7 unit sekolah Yayasan Putra Harapan
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                Total {stats.total_students} Siswa
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
              {schools.map((s) => {
                const percentage =
                  stats.total_students > 0
                    ? Math.round((s.total_siswa / stats.total_students) * 100)
                    : 0
                return (
                  <div
                    key={s.id}
                    onClick={() => handleSchoolChange(String(s.id))}
                    className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                      selectedSchoolId === s.id
                        ? "border-primary bg-primary/5 shadow-2xs"
                        : "border-border bg-muted/20 hover:border-border hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-foreground truncate max-w-[100px]">
                        {s.nama_unit}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {percentage}%
                      </span>
                    </div>

                    <div className="w-full bg-muted rounded-full h-1.5 mb-2 overflow-hidden">
                      <div
                        className="bg-primary h-1.5 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{s.total_siswa} Siswa</span>
                      <span>{s.total_guru} Guru</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Prominent Section: Data Guru & Penugasan Mengajar */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
        <div className="p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold tracking-tight text-foreground">
                Data Tenaga Pendidik & Penugasan Mengajar
              </h3>
              <Badge variant="secondary" className="text-xs">
                {teachers.length} Guru
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {isYayasanAdmin
                ? "Daftar guru terdaftar, status wali kelas, dan mata pelajaran yang diampu di unit sekolah"
                : "Daftar seluruh guru unit sekolah, status wali kelas, dan mata pelajaran yang diampu"}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Filter Unit Sekolah untuk Admin Yayasan */}
            {isYayasanAdmin && schools.length > 0 && (
              <select
                aria-label="Filter Guru Unit Sekolah"
                value={teacherSchoolFilter}
                onChange={(e) => setTeacherSchoolFilter(e.target.value)}
                className="text-xs rounded-lg border border-input bg-background text-foreground py-1.5 px-2.5 focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="all">Semua Sekolah</option>
                {schools.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.nama_unit}
                  </option>
                ))}
              </select>
            )}

            {/* Filter Pills */}
            <div className="inline-flex p-1 rounded-lg bg-muted/60 border border-border gap-1 text-xs">
              <button
                type="button"
                onClick={() => setTeacherRoleFilter("all")}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  teacherRoleFilter === "all"
                    ? "bg-background text-foreground shadow-2xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Semua ({teachers.length})
              </button>
              <button
                type="button"
                onClick={() => setTeacherRoleFilter("homeroom")}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  teacherRoleFilter === "homeroom"
                    ? "bg-background text-foreground shadow-2xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Wali Kelas ({teachers.filter((t) => t.is_homeroom).length})
              </button>
              <button
                type="button"
                onClick={() => setTeacherRoleFilter("subject")}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  teacherRoleFilter === "subject"
                    ? "bg-background text-foreground shadow-2xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Guru Mapel ({teachers.filter((t) => !t.is_homeroom).length})
              </button>
            </div>

            {/* Quick Search */}
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Cari nama, NIP, mapel..."
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Link to Add Teacher and Full Management */}
            <div className="flex items-center gap-2">
              <Link href="/admin/teachers?action=create">
                <Button size="xs" className="gap-1 text-xs shrink-0 font-semibold shadow-2xs">
                  <Plus className="size-3" />
                  <span>Tambah Guru</span>
                </Button>
              </Link>
              <Link href="/admin/teachers">
                <Button size="xs" variant="outline" className="gap-1 text-xs shrink-0">
                  <span>Kelola Semua</span>
                  <ArrowRight className="size-3" />
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Teachers Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Guru & Identitas</TableHead>
                {isYayasanAdmin && <TableHead>Unit Sekolah</TableHead>}
                <TableHead>Peran / Wali Kelas</TableHead>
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
                    Tidak ada data guru yang cocok dengan filter.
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
                        <div className="size-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(teacher.name)}
                        </div>
                        <div>
                          <span className="font-semibold text-xs text-foreground block">
                            {teacher.name}
                          </span>
                          <span className="text-[11px] text-muted-foreground font-mono block">
                            NIP: {teacher.identifier}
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
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                          <UserCheck className="size-3.5" />
                          <span>Wali {teacher.homeroom_class.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                          <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                          Guru Mapel
                        </span>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {teacher.teaching_subjects.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">
                            Belum ada mapel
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
                          <span className="text-xs text-muted-foreground italic">-</span>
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
                        {teacher.total_classes_taught} Rombel
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        {teacher.total_subjects_taught} Mapel
                      </span>
                    </TableCell>

                    <TableCell className="text-right">
                      <Link href="/admin/teachers">
                        <Button size="xs" variant="outline" className="text-xs gap-1">
                          <Pencil className="size-3" />
                          <span>Edit</span>
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Secondary Grid: Unit Sekolah & Rombel Kelas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Unit Sekolah Card - Untuk Admin Sekolah atau Rangkuman Ringkas */}
        {!isYayasanAdmin && (
          <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  Informasi Unit Sekolah
                </h3>
                <p className="text-xs text-muted-foreground">
                  Identitas operasional unit sekolah Anda
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                {schools[0]?.jenjang || "Unit"}
              </Badge>
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Sekolah</TableHead>
                    <TableHead>Jenjang</TableHead>
                    <TableHead>Kepala Sekolah</TableHead>
                    <TableHead className="text-center">Siswa</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schools.map((school) => (
                    <TableRow key={school.id}>
                      <TableCell className="font-semibold text-foreground">
                        {school.nama_unit}
                        {school.kode_unit && (
                          <span className="block text-[11px] text-muted-foreground font-normal">
                            {school.kode_unit}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[11px]">
                          {school.jenjang}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {school.kepala_sekolah || "-"}
                      </TableCell>
                      <TableCell className="text-center font-medium">
                        {school.total_siswa}
                      </TableCell>
                      <TableCell className="text-right">
                        {school.is_aktif ? (
                          <Badge variant="default" className="text-[11px] gap-1">
                            <CheckCircle className="size-3" />
                            Aktif
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[11px]">
                            Non-Aktif
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Classes & Homeroom Teachers */}
        <div className={!isYayasanAdmin ? "lg:col-span-5 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4" : "lg:col-span-12 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4"}>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Rombongan Belajar & Wali Kelas Terkini
              </h3>
              <p className="text-xs text-muted-foreground">
                {isYayasanAdmin
                  ? "Daftar rombel aktif di seluruh sekolah pada semester berjalan"
                  : "Alokasi kelas pada semester ini"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {recentClasses.length} Rombel
              </Badge>
              <Link href="/admin/classes">
                <Button size="xs" variant="ghost" className="text-xs gap-1 h-7 px-2">
                  <span>Lihat Semua Rombel</span>
                  <ArrowRight className="size-3" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentClasses.map((cls) => (
              <Link
                key={cls.id}
                href={`/admin/classes/${cls.id}`}
                className="p-3.5 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 hover:border-primary/40 transition-all flex flex-col justify-between group cursor-pointer gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                      {cls.name}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      Tingkat {cls.level}
                    </Badge>
                  </div>
                  {cls.school_name && (
                    <span className="text-[11px] text-muted-foreground block truncate">
                      {cls.school_name}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
                  <span className="text-muted-foreground text-[11px]">
                    Wali: <strong className="text-foreground font-medium">{cls.homeroom_teacher}</strong>
                  </span>
                  <Badge variant="secondary" className="text-[10px] font-mono">
                    {cls.students_count} Siswa
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

