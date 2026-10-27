import * as React from "react"
import { Head, Link } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  Building2,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Sparkles,
  UserCheck,
  Search,
  ArrowRight,
  ShieldCheck,
  Plus,
  Pencil,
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
  kode_unit?: string
  nama_unit: string
  jenjang: string
  kepala_sekolah?: string | null
  is_aktif: boolean
  total_siswa: number
  total_karyawan: number
  total_classes: number
}

interface ClassData {
  id: number
  name: string
  level: string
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
  }
  schools: SchoolData[]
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
  schools,
  recentClasses,
  teachers = [],
  activeAcademicYear,
  isYayasanAdmin,
}: AdminDashboardProps) {
  const [teacherSearch, setTeacherSearch] = React.useState("")
  const [teacherRoleFilter, setTeacherRoleFilter] = React.useState<"all" | "homeroom" | "subject">("all")

  // Filtered teachers list for dashboard view
  const filteredTeachers = React.useMemo(() => {
    return teachers.filter((teacher) => {
      if (teacherRoleFilter === "homeroom" && !teacher.is_homeroom) return false
      if (teacherRoleFilter === "subject" && teacher.is_homeroom) return false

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
  }, [teachers, teacherRoleFilter, teacherSearch])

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
      title={isYayasanAdmin ? "Dashboard Administrator Yayasan" : "Dashboard Administrator Unit Sekolah"}
      subtitle={
        isYayasanAdmin
          ? "Monitoring terpadu seluruh sekolah di bawah naungan Yayasan Putra Harapan"
          : "Pengelolaan data akademik dan operasional unit sekolah"
      }
      actions={
        activeAcademicYear && (
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5">
            <Calendar className="size-3.5 text-primary" />
            <span>
              Tahun Ajaran {activeAcademicYear.nama} ({activeAcademicYear.semester})
            </span>
          </Badge>
        )
      }
    >
      <Head title="Dashboard Admin" />

      {/* Hero Welcome Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
            <Sparkles className="size-3.5" />
            {isYayasanAdmin ? "Akses Multi-Tenancy Yayasan" : "Akses Administrator Sekolah"}
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {isYayasanAdmin ? "Pusat Data Akademik Yayasan" : "Pusat Data Unit Sekolah"}
          </h2>
          <p className="text-sm text-muted-foreground max-w-2xl">
            {isYayasanAdmin
              ? "Informasi disinkronkan dengan Master Data Management (MDM). Seluruh modul (Presensi, Bank Soal, CBT, dan Nilai) beroperasi secara terisolasi per sekolah."
              : "Kelola data operasional sekolah Anda, pantau tenaga pendidik, rekap presensi harian siswa, dan pantau sesi ujian CBT."}
          </p>
        </div>
      </div>

      {/* KPI Stats Cards - Menggunakan sistem token shadcn */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Sekolah */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              {isYayasanAdmin ? "Unit Sekolah Aktif" : "Status Unit"}
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_schools} Unit
            </div>
            <p className="text-xs text-muted-foreground">
              {schools[0]?.nama_unit || "SMP & SMA Putra Harapan"}
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
            <Building2 className="size-5" />
          </div>
        </div>

        {/* Guru */}
        <Link
          href="/admin/teachers"
          className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between hover:border-primary/50 hover:shadow-xs transition-all group"
        >
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Tenaga Pendidik / Guru
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_teachers} Orang
            </div>
            <p className="text-xs text-muted-foreground">
              Kelola penugasan mengajar &rarr;
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            <Users className="size-5" />
          </div>
        </Link>

        {/* Siswa & Rombel */}
        <Link
          href="/admin/classes"
          className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between hover:border-primary/50 hover:shadow-xs transition-all group"
        >
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Total Siswa Terdaftar
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_students} Siswa
            </div>
            <p className="text-xs text-muted-foreground">
              Di {stats.total_classes} rombel kelas &rarr;
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            <GraduationCap className="size-5" />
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
              Kurikulum semester aktif &rarr;
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            <BookOpen className="size-5" />
          </div>
        </Link>
      </div>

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
              Daftar seluruh guru sekolah, status wali kelas, dan mata pelajaran yang diampu
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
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
        {/* Unit Sekolah Table */}
        <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Daftar Unit Sekolah
              </h3>
              <p className="text-xs text-muted-foreground">
                Unit sekolah di bawah Yayasan Putra Harapan
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {schools.length} Unit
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

        {/* Classes & Homeroom Teachers */}
        <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Rombel & Wali Kelas
              </h3>
              <p className="text-xs text-muted-foreground">
                Alokasi kelas pada semester ini
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {recentClasses.length} Kelas
              </Badge>
              <Link href="/admin/classes">
                <Button size="xs" variant="ghost" className="text-xs gap-1 h-7 px-2">
                  <span>Semua</span>
                  <ArrowRight className="size-3" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="space-y-2">
            {recentClasses.map((cls) => (
              <Link
                key={cls.id}
                href={`/admin/classes/${cls.id}`}
                className="p-3 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 hover:border-primary/40 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                      {cls.name}
                    </span>
                    {cls.school_name && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {cls.school_name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Wali: <span className="text-foreground">{cls.homeroom_teacher}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {cls.students_count} Siswa
                  </Badge>
                  <ArrowRight className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
