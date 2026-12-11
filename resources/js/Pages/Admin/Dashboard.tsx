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
  Sparkles,
  UserCheck,
  Search,
  ArrowRight,
  Plus,
  Pencil,
  BarChart3,
  Filter,
  RefreshCw,
  ExternalLink,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"
import { PageBanner } from "@/components/PageBanner"
import { StatCard } from "@/components/StatCard"
import { SectionCard } from "@/components/SectionCard"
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

  const teacherPagination = useTablePagination(filteredTeachers, 10, [
    teacherRoleFilter,
    teacherSchoolFilter,
    teacherSearch,
  ])

  const classPagination = useTablePagination(recentClasses, 8)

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
        return <Badge variant="warning" className="text-[11px]">Playgroup</Badge>
      case "TK":
        return <Badge variant="secondary" className="text-[11px] bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/70">TK</Badge>
      case "SD":
        return <Badge variant="success" className="text-[11px]">SD</Badge>
      case "SMP":
      case "SMP Boarding":
        return <Badge variant="info" className="text-[11px]">{jenjang}</Badge>
      case "SMA":
      case "SMA Boarding":
        return <Badge variant="secondary" className="text-[11px] bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/70">{jenjang}</Badge>
      default:
        return <Badge variant="secondary" className="text-[11px]">{jenjang}</Badge>
    }
  }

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
            <Badge variant="outline" className="gap-1.5 py-1.5 px-3 rounded-lg">
              <Calendar className="size-3.5 text-primary" />
              <span>
                T.A. {activeAcademicYear.nama} ({activeAcademicYear.semester})
              </span>
            </Badge>
          )}

          {isYayasanAdmin && schools.length > 0 && (
            <div className="inline-flex items-center gap-1.5 bg-card border border-border rounded-lg px-2.5 py-1.5 shadow-2xs">
              <Filter className="size-3.5 text-muted-foreground" />
              <select
                aria-label="Filter Unit Sekolah"
                value={selectedSchoolId ? String(selectedSchoolId) : "all"}
                onChange={(e) => handleSchoolChange(e.target.value)}
                className="text-xs bg-transparent border-0 text-foreground font-medium focus:ring-0 cursor-pointer pr-1 outline-none"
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.post("/admin/mdm-cache/refresh", {}, { preserveScroll: true })}
            className="text-xs"
            title="Muat ulang cache data master dari MDM"
          >
            <RefreshCw className="size-3.5 mr-1.5" />
            Refresh Data MDM
          </Button>
        </div>
      }
    >
      <Head title={isYayasanAdmin ? "Ringkasan Eksekutif Yayasan" : "Dashboard Admin"} />

      {/* Hero Welcome Banner */}
      <PageBanner
        eyebrow={
          <>
            <Sparkles className="size-3.5" />
            <span>
              {isYayasanAdmin ? "Supervisi Terpadu Yayasan Putra Harapan" : "Akses Administrator Unit Sekolah"}
            </span>
          </>
        }
        title={
          isYayasanAdmin
            ? activeSelectedSchool
              ? `Ringkasan Eksekutif: ${activeSelectedSchool.nama_unit}`
              : "Pusat Data & Analitik 7 Unit Sekolah"
            : "Pusat Data Unit Sekolah"
        }
        description={
          isYayasanAdmin
            ? "Memantau performa makro 7 sekolah (Playgroup, TK, SD, SMP Reguler, SMP Boarding, SMA Reguler, dan SMA Boarding). Informasi tersinkronisasi otomatis dengan Master Data Management (MDM)."
            : "Kelola data operasional sekolah Anda, pantau tenaga pendidik, rekap presensi harian siswa, dan pemantauan rombongan belajar."
        }
      />

      {/* KPI Stats Cards - 5 Cards Responsif */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label={isYayasanAdmin ? "Unit Sekolah Aktif" : "Status Unit"}
          value={`${stats.total_schools} Unit`}
          subtext={isYayasanAdmin ? "Playgroup s/d SMA Brd" : schools[0]?.nama_unit || "Unit Sekolah"}
          icon={<Building2 className="size-5" />}
          tone="blue"
        />

        <StatCard
          label="Total Peserta Didik"
          value={`${stats.total_students} Siswa`}
          subtext={`Di ${stats.total_classes} rombel kelas →`}
          icon={<GraduationCap className="size-5" />}
          tone="purple"
          href="/admin/classes"
        />

        <StatCard
          label="Tenaga Pendidik"
          value={`${stats.total_teachers} Guru`}
          subtext={isYayasanAdmin ? "Seluruh unit sekolah →" : "Kelola penugasan →"}
          icon={<Users className="size-5" />}
          tone="navy"
          href="/admin/teachers"
        />

        <StatCard
          label={isYayasanAdmin ? "Rata-rata Presensi" : "Presensi Siswa"}
          value={stats.overall_attendance_rate != null ? `${stats.overall_attendance_rate}%` : "-"}
          subtext={stats.overall_attendance_rate != null ? "Tingkat kehadiran aktif →" : "Belum ada sesi presensi →"}
          icon={<CalendarCheck className="size-5" />}
          tone="emerald"
          href="/admin/attendance"
        />

        <StatCard
          label="Mata Pelajaran"
          value={`${stats.total_subjects} Mapel`}
          subtext="Kurikulum semester →"
          icon={<BookOpen className="size-5" />}
          tone="amber"
          href="/admin/subjects"
        />
      </div>

      {/* Matriks Komparasi 7 Unit Sekolah (KHUSUS ADMIN YAYASAN) */}
      {isYayasanAdmin && (
        <SectionCard
          title="Matriks Komparasi 7 Unit Sekolah Yayasan"
          subtitle="Ringkasan komparatif peserta didik, tenaga pendidik, rasio siswa:guru, dan performa presensi seluruh sekolah"
          icon={<BarChart3 className="size-4" />}
          badge={<Badge variant="secondary" className="text-xs">{schools.length} Unit</Badge>}
          actions={
            selectedSchoolId ? (
              <Button
                size="xs"
                variant="outline"
                onClick={() => handleSchoolChange("all")}
                className="text-xs gap-1"
              >
                <RefreshCw className="size-3" />
                <span>Reset Filter</span>
              </Button>
            ) : undefined
          }
          noPadding
        >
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
                  const rate = school.attendance_rate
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
                      <TableCell>{getJenjangBadge(school.jenjang)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {school.kepala_sekolah || "-"}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-xs text-foreground tabular-nums">
                        {school.total_siswa}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-xs text-foreground tabular-nums">
                        {school.total_guru}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-xs font-mono text-muted-foreground">
                          {school.total_guru > 0
                            ? `1 : ${school.student_teacher_ratio}`
                            : "-"}
                        </span>
                      </TableCell>
                      <TableCell className="text-center font-medium text-xs tabular-nums">
                        {school.total_classes}
                      </TableCell>
                      <TableCell className="text-center">
                        {rate != null ? (
                          <Badge
                            variant={rate >= 85 ? "success" : "warning"}
                            className="text-[11px] font-mono"
                          >
                            {rate}%
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="info" className="text-[10px] gap-1">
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
        </SectionCard>
      )}

      {/* Visualisasi Distribusi Peserta Didik per Jenjang (KHUSUS ADMIN YAYASAN) */}
      {isYayasanAdmin && schools.length > 0 && (
        <SectionCard
          title="Sebaran Siswa & Kapasitas per Unit Sekolah"
          subtitle="Proporsi peserta didik aktif di 7 unit sekolah Yayasan Putra Harapan"
          badge={<Badge variant="outline" className="text-xs">Total {stats.total_students} Siswa</Badge>}
        >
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
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedSchoolId === s.id
                      ? "border-primary bg-primary/5 shadow-2xs"
                      : "border-border/80 bg-muted/25 hover:border-primary/40 hover:bg-muted/50"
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
        </SectionCard>
      )}

      {/* Prominent Section: Data Guru & Penugasan Mengajar */}
      <SectionCard
        title="Data Tenaga Pendidik & Penugasan Mengajar"
        subtitle={
          isYayasanAdmin
            ? "Daftar guru terdaftar, status wali kelas, dan mata pelajaran yang diampu di unit sekolah"
            : "Daftar seluruh guru unit sekolah, status wali kelas, dan mata pelajaran yang diampu"
        }
        badge={<Badge variant="secondary" className="text-xs">{filteredTeachers.length} Guru</Badge>}
        actions={
          <div className="flex items-center gap-1.5">
            <Link href="/admin/teachers?action=create">
              <Button size="xs" className="gap-1 text-xs shrink-0 font-semibold">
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
        }
        noPadding
      >
        <div className="px-5 py-3.5 border-b border-border/80 bg-muted/15">
          <TableToolbar
            searchValue={teacherSearch}
            onSearchChange={setTeacherSearch}
            searchPlaceholder="Cari nama, NIP, mapel, rombel..."
            filters={[
              ...(isYayasanAdmin && schools.length > 0
                ? [
                    {
                      key: "school",
                      label: "Unit Sekolah",
                      value: teacherSchoolFilter,
                      onChange: setTeacherSchoolFilter,
                      options: [
                        { value: "all", label: "Semua Sekolah" },
                        ...schools.map((s) => ({ value: String(s.id), label: s.nama_unit })),
                      ],
                    },
                  ]
                : []),
              {
                key: "role",
                label: "Peran Guru",
                value: teacherRoleFilter,
                onChange: (val) => setTeacherRoleFilter(val as "all" | "homeroom" | "subject"),
                options: [
                  { value: "all", label: `Semua (${teachers.length})` },
                  { value: "homeroom", label: `Wali Kelas (${teachers.filter((t) => t.is_homeroom).length})` },
                  { value: "subject", label: `Guru Mapel (${teachers.filter((t) => !t.is_homeroom).length})` },
                ],
              },
            ]}
            onResetFilters={() => {
              setTeacherSchoolFilter("all")
              setTeacherRoleFilter("all")
            }}
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">No</TableHead>
              <TableHead>Guru &amp; Identitas</TableHead>
              {isYayasanAdmin && <TableHead>Unit Sekolah</TableHead>}
              <TableHead>Peran / Wali Kelas</TableHead>
              <TableHead>Mata Pelajaran yang Diampu</TableHead>
              <TableHead>Rombel Kelas yang Diajar</TableHead>
              <TableHead className="text-center">Beban Mengajar</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teacherPagination.paginatedItems.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isYayasanAdmin ? 8 : 7}
                  className="text-center py-8 text-xs text-muted-foreground"
                >
                  Tidak ada data guru yang cocok dengan filter.
                </TableCell>
              </TableRow>
            ) : (
              teacherPagination.paginatedItems.map((teacher, index) => (
                <TableRow key={teacher.id}>
                  <TableCell className="text-center font-mono text-xs text-muted-foreground">
                    {teacherPagination.startItem + index}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-full bg-brand-soft text-brand-deep dark:text-primary font-bold text-xs flex items-center justify-center shrink-0">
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
                      <Badge variant="info" className="text-xs gap-1">
                        <UserCheck className="size-3" />
                        <span>Wali {teacher.homeroom_class.name}</span>
                      </Badge>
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
        <TablePagination
          page={teacherPagination.page}
          totalPages={teacherPagination.totalPages}
          totalItems={teacherPagination.totalItems}
          perPage={teacherPagination.perPage}
          startItem={teacherPagination.startItem}
          endItem={teacherPagination.endItem}
          onPageChange={teacherPagination.setPage}
          onPerPageChange={teacherPagination.setPerPage}
        />
      </SectionCard>

      {/* Secondary Grid: Unit Sekolah & Rombel Kelas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {!isYayasanAdmin && (
          <div className="lg:col-span-7">
            <SectionCard
              title="Informasi Unit Sekolah"
              subtitle="Identitas operasional unit sekolah Anda"
              badge={<Badge variant="outline" className="text-xs">{schools[0]?.jenjang || "Unit"}</Badge>}
              noPadding
            >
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
                          <Badge variant="success" className="text-[11px] gap-1">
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
            </SectionCard>
          </div>
        )}

        <div className={!isYayasanAdmin ? "lg:col-span-5" : "lg:col-span-12"}>
          <SectionCard
            title="Rombongan Belajar & Wali Kelas Terkini"
            subtitle={
              isYayasanAdmin
                ? "Daftar rombel aktif di seluruh sekolah pada semester berjalan"
                : "Alokasi kelas pada semester ini"
            }
            badge={<Badge variant="secondary" className="text-xs">{recentClasses.length} Rombel</Badge>}
            actions={
              <Link href="/admin/classes">
                <Button size="xs" variant="ghost" className="text-xs gap-1 h-7 px-2">
                  <span>Lihat Semua Rombel</span>
                  <ArrowRight className="size-3" />
                </Button>
              </Link>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {classPagination.paginatedItems.map((cls) => (
                <Link
                  key={cls.id}
                  href={`/admin/classes/${cls.id}`}
                  className="p-3.5 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/40 hover:border-primary/40 transition-all flex flex-col justify-between group cursor-pointer gap-2"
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

                  <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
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
            <TablePagination
              page={classPagination.page}
              totalPages={classPagination.totalPages}
              totalItems={classPagination.totalItems}
              perPage={classPagination.perPage}
              startItem={classPagination.startItem}
              endItem={classPagination.endItem}
              onPageChange={classPagination.setPage}
              onPerPageChange={classPagination.setPerPage}
              perPageOptions={[8, 16, 32]}
              className="mt-4 -mx-5 -mb-5 rounded-b-2xl"
            />
          </SectionCard>
        </div>
      </div>
    </AdminLayout>
  )
}
