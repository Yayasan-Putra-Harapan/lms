import * as React from "react"
import { Head, Link, router, usePage } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Users,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ShieldAlert,
  Info,
  Filter,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Plus,
  Edit3,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Alert } from "@/components/Alert"
import { formatLocalDate } from "@/lib/date"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"
import { PageProps } from "@/types"

interface RecentAttendance {
  id: number
  date: string
  formatted_date: string
  total: number
  present: number
  sick: number
  permit: number
  absent: number
  attendance_rate: number
  notes?: string | null
}

interface CalendarDay {
  date: string
  day: number
  day_of_week: number
  is_today: boolean
  is_sunday: boolean
  is_recorded: boolean
  session_id?: number | null
  attendance_rate?: number | null
  present: number
  sick: number
  permit: number
  absent: number
  total: number
}

interface PaginationLink {
  url: string | null
  label: string
  active: boolean
}

interface PaginatedData<T> {
  data: T[]
  current_page: number
  first_page_url: string
  from: number | null
  last_page: number
  last_page_url: string
  links: PaginationLink[]
  next_page_url: string | null
  path: string
  per_page: number
  prev_page_url: string | null
  to: number | null
  total: number
}

interface TeacherAttendanceProps {
  isHomeroomTeacher: boolean
  homeroomClass?: {
    id: number
    name: string
    level: string
    school_name?: string
    students_count: number
  } | null
  schoolClasses?: Array<{
    id: number
    name: string
    level: string
    homeroom_teacher: string
    students_count: number
  }>
  calendar?: {
    month: number
    year: number
    month_name: string
    prev_month: number
    prev_year: number
    next_month: number
    next_year: number
    days: CalendarDay[]
  }
  recentAttendances?: PaginatedData<RecentAttendance> | RecentAttendance[]
  filters?: {
    start_date?: string
    end_date?: string
    per_page?: number
  }
  classStats?: {
    total_sessions: number
    total_students: number
    average_attendance_rate?: number | null
  }
  activeAcademicYear?: {
    id: number
    nama: string
    semester: string
  } | null
}

const DAYS_HEADER = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]

export default function TeacherAttendance({
  isHomeroomTeacher,
  homeroomClass,
  schoolClasses = [],
  calendar,
  recentAttendances = [],
  filters = {},
  classStats,
  activeAcademicYear,
}: TeacherAttendanceProps) {
  const { props } = usePage<PageProps>()
  const user = props.auth.user

  // Filter state
  const [filterStartDate, setFilterStartDate] = React.useState(filters?.start_date || "")
  const [filterEndDate, setFilterEndDate] = React.useState(filters?.end_date || "")
  const [perPage, setPerPage] = React.useState<number>(filters?.per_page || 10)

  // Normalize recent attendances
  const isPaginated = !Array.isArray(recentAttendances) && recentAttendances !== null && typeof recentAttendances === "object" && "data" in recentAttendances
  const attendanceList: RecentAttendance[] = isPaginated ? (recentAttendances as PaginatedData<RecentAttendance>).data : (recentAttendances as RecentAttendance[])
  const paginationData = isPaginated ? (recentAttendances as PaginatedData<RecentAttendance>) : null

  // Handle month navigation
  const handleMonthChange = (month: number, year: number) => {
    router.get(
      "/teacher/attendance",
      { month, year, per_page: perPage },
      { preserveState: true, preserveScroll: true }
    )
  }

  // Handle per page change
  const handlePerPageChange = (newPerPage: number) => {
    setPerPage(newPerPage)
    router.get(
      "/teacher/attendance",
      {
        month: calendar?.month,
        year: calendar?.year,
        start_date: filterStartDate || undefined,
        end_date: filterEndDate || undefined,
        per_page: newPerPage,
      },
      { preserveState: true, preserveScroll: true }
    )
  }

  // Handle filter submission
  const handleApplyFilter = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    router.get(
      "/teacher/attendance",
      {
        month: calendar?.month,
        year: calendar?.year,
        start_date: filterStartDate || undefined,
        end_date: filterEndDate || undefined,
        per_page: perPage,
      },
      { preserveState: true, preserveScroll: true }
    )
  }

  // Handle reset filter
  const handleResetFilter = () => {
    setFilterStartDate("")
    setFilterEndDate("")
    router.get(
      "/teacher/attendance",
      { month: calendar?.month, year: calendar?.year, per_page: perPage },
      { preserveState: true, preserveScroll: true }
    )
  }

  // Generate blank offset days for first day of month (1: Senin -> 0 offset, 7: Minggu -> 6 offset)
  const firstDayOfWeek = calendar?.days[0]?.day_of_week || 1
  const blankDaysCount = firstDayOfWeek - 1

  return (
    <TeacherLayout
      title="Presensi Harian Siswa"
      subtitle={
        isHomeroomTeacher && homeroomClass
          ? `${homeroomClass.name} • ${homeroomClass.school_name || "Unit Sekolah"}`
          : "Pencatatan Kehadiran Siswa"
      }
      actions={
        activeAcademicYear && (
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5">
            <CalendarIcon className="size-3.5 text-primary" />
            <span>
              T.A. {activeAcademicYear.nama} ({activeAcademicYear.semester})
            </span>
          </Badge>
        )
      }
    >
      <Head title="Presensi Harian" />

      {/* Fallback untuk guru yang BUKAN wali kelas */}
      {!isHomeroomTeacher && (
        <div className="space-y-6">
          <Alert type="warning">
            <div>
              <h4 className="font-semibold text-sm">Informasi Penugasan Wali Kelas</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Anda saat ini tidak terdaftar sebagai <strong>Wali Kelas</strong> pada semester aktif ini.
                Pencatatan presensi harian per rombongan belajar dilakukan oleh wali kelas masing-masing.
              </p>
            </div>
          </Alert>

          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Daftar Rombel & Wali Kelas Sekolah Anda
              </h3>
              <p className="text-xs text-muted-foreground">
                Silakan koordinasikan dengan administrator sekolah apabila terdapat ketidaksesuaian penugasan
              </p>
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Kelas</TableHead>
                    <TableHead>Tingkat</TableHead>
                    <TableHead>Wali Kelas Terdaftar</TableHead>
                    <TableHead className="text-center">Jumlah Siswa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schoolClasses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-6 text-xs text-muted-foreground">
                        Belum ada kelas yang terdaftar.
                      </TableCell>
                    </TableRow>
                  ) : (
                    schoolClasses.map((cls) => (
                      <TableRow key={cls.id}>
                        <TableCell className="font-semibold">{cls.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            Tingkat {cls.level}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">{cls.homeroom_teacher}</TableCell>
                        <TableCell className="text-center text-xs font-medium">
                          {cls.students_count} Siswa
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {/* Main Interface untuk Wali Kelas */}
      {isHomeroomTeacher && homeroomClass && calendar && (
        <div className="space-y-6">
          {/* Hero Welcome & KPI Cards */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  Kalender Presensi {homeroomClass.name}
                </h2>
                <p className="text-sm text-muted-foreground max-w-2xl">
                  Klik pada tanggal di kalender untuk mencatat atau memperbarui presensi kehadiran siswa.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link href={`/teacher/attendance/manage?date=${formatLocalDate()}`}>
                  <Button size="sm" className="gap-1.5 text-xs font-semibold shadow-2xs">
                    <Plus className="size-3.5" />
                    <span>Presensi Hari Ini</span>
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Total Siswa Terdaftar</span>
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {homeroomClass.students_count} Siswa
                </div>
                <p className="text-xs text-muted-foreground">Rombel {homeroomClass.name}</p>
              </div>
              <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Users className="size-5" />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Total Sesi Presensi</span>
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {classStats?.total_sessions || 0} Sesi
                </div>
                <p className="text-xs text-muted-foreground">Tercatat semester ini</p>
              </div>
              <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <CalendarIcon className="size-5" />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Rata-rata Kehadiran</span>
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {classStats?.average_attendance_rate !== null ? `${classStats?.average_attendance_rate}%` : "-"}
                </div>
                <p className="text-xs text-muted-foreground">Akumulasi semester berjalan</p>
              </div>
              <div className="size-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="size-5" />
              </div>
            </div>
          </div>

          {/* Monthly Calendar View */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            {/* Calendar Navigation Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-bold tracking-tight text-foreground">
                  {calendar.month_name}
                </h3>
                <Badge variant="outline" className="text-xs">
                  {calendar.days.filter((d) => d.is_recorded).length} Sesi Terisi
                </Badge>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => handleMonthChange(calendar.prev_month, calendar.prev_year)}
                  className="gap-1 text-xs"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Bulan Lalu</span>
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    const now = new Date()
                    handleMonthChange(now.getMonth() + 1, now.getFullYear())
                  }}
                  className="text-xs"
                >
                  Bulan Ini
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => handleMonthChange(calendar.next_month, calendar.next_year)}
                  className="gap-1 text-xs"
                >
                  <span>Bulan Depan</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-2">
              {/* Day Name Headers */}
              {DAYS_HEADER.map((dayName, idx) => (
                <div
                  key={idx}
                  className={`text-center py-2 text-xs font-semibold ${
                    idx === 6 ? "text-destructive" : "text-muted-foreground"
                  }`}
                >
                  {dayName}
                </div>
              ))}

              {/* Blank Offset Cells */}
              {Array.from({ length: blankDaysCount }).map((_, idx) => (
                <div
                  key={`blank-${idx}`}
                  className="min-h-24 rounded-lg border border-transparent bg-muted/5 opacity-40"
                />
              ))}

              {/* Day Cells */}
              {calendar.days.map((day) => {
                const hasSession = day.is_recorded
                return (
                  <Link
                    key={day.date}
                    href={`/teacher/attendance/manage?date=${day.date}`}
                    className={`min-h-28 p-3 rounded-xl border transition-all flex flex-col justify-between group cursor-pointer ${
                      day.is_today
                        ? "border-primary bg-primary/5 ring-1 ring-primary/40 shadow-xs"
                        : hasSession
                        ? "border-border bg-card hover:border-primary/50 hover:bg-muted/30 shadow-2xs"
                        : day.is_sunday
                        ? "border-border/60 bg-muted/20 opacity-70 hover:opacity-100"
                        : "border-border/60 bg-muted/10 hover:border-primary/40 hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-sm font-bold size-7 rounded-full flex items-center justify-center ${
                          day.is_today
                            ? "bg-primary text-primary-foreground shadow-2xs"
                            : day.is_sunday
                            ? "text-destructive font-bold"
                            : "text-foreground font-semibold"
                        }`}
                      >
                        {day.day}
                      </span>

                      {hasSession ? (
                        <Badge
                          variant="outline"
                          className={`text-xs px-2 py-0.5 font-bold font-mono ${
                            day.attendance_rate! >= 90
                              ? "border-emerald-300 text-emerald-700 bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:bg-emerald-950/40"
                              : "border-amber-300 text-amber-700 bg-amber-50 dark:border-amber-800 dark:text-amber-300 dark:bg-amber-950/40"
                          }`}
                        >
                          {day.attendance_rate}%
                        </Badge>
                      ) : day.is_today ? (
                        <Badge variant="default" className="text-[10px] px-1.5 py-0 font-medium">
                          Hari Ini
                        </Badge>
                      ) : null}
                    </div>

                    {/* Day Content / Status */}
                    <div className="mt-2.5 space-y-1.5">
                      {hasSession ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              Hadir:
                            </span>
                            <span className="font-bold text-foreground">
                              {day.present}
                            </span>
                          </div>

                          {(day.sick > 0 || day.permit > 0 || day.absent > 0) ? (
                            <div className="flex flex-col gap-0.5 text-[11px] pt-1 border-t border-border/50">
                              {day.sick > 0 && (
                                <div className="flex items-center justify-between text-blue-600 dark:text-blue-400 font-medium">
                                  <span>Sakit:</span>
                                  <span>{day.sick}</span>
                                </div>
                              )}
                              {day.permit > 0 && (
                                <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 font-medium">
                                  <span>Izin:</span>
                                  <span>{day.permit}</span>
                                </div>
                              )}
                              {day.absent > 0 && (
                                <div className="flex items-center justify-between text-destructive font-bold">
                                  <span>Alfa:</span>
                                  <span>{day.absent}</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] text-muted-foreground block text-right italic">
                              Semua hadir
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground/60 group-hover:text-primary transition-colors flex items-center gap-1.5 pt-1">
                          <Edit3 className="size-3" />
                          <span className="font-medium">Isi presensi</span>
                        </div>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>

            {/* Calendar Legend */}
            <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-border text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" />
                <span>Hari Ini</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-emerald-500" />
                <span>Sudah Ada Presensi</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                <span>Belum Diisi</span>
              </div>
              <span className="text-muted-foreground/60 text-[11px] ml-auto">
                Tip: Klik kotak tanggal untuk membuka formulir presensi siswa
              </span>
            </div>
          </div>

          {/* Recent Attendance History Table with Filter & Pagination */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  Riwayat Sesi Presensi ({homeroomClass.name})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Rekapitulasi seluruh sesi kehadiran harian yang telah disimpan
                </p>
              </div>
              <div className="flex items-center gap-2">
                {paginationData && (
                  <span className="text-xs text-muted-foreground">
                    Menampilkan {paginationData.from || 0} - {paginationData.to || 0} dari {paginationData.total} sesi
                  </span>
                )}
                <Badge variant="outline" className="text-xs">
                  {classStats?.total_sessions || 0} Total Sesi
                </Badge>
              </div>
            </div>

            {/* Filter Rentang Tanggal */}
            <form onSubmit={handleApplyFilter} className="p-3 rounded-lg border border-border bg-muted/20 flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Filter className="size-3.5 text-primary" />
                <span>Filter Tanggal:</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  aria-label="Tanggal Awal"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-md border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
                <span className="text-xs text-muted-foreground">s/d</span>
                <input
                  type="date"
                  aria-label="Tanggal Akhir"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-md border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <Button type="submit" size="xs" className="text-xs gap-1">
                  <Filter className="size-3" />
                  <span>Terapkan</span>
                </Button>
                {(filterStartDate || filterEndDate) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={handleResetFilter}
                    className="text-xs gap-1"
                  >
                    <RotateCcw className="size-3" />
                    <span>Reset</span>
                  </Button>
                )}
              </div>
            </form>

            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="text-center">Tingkat Kehadiran</TableHead>
                    <TableHead className="text-center">Hadir</TableHead>
                    <TableHead className="text-center">Sakit</TableHead>
                    <TableHead className="text-center">Izin</TableHead>
                    <TableHead className="text-center">Alfa</TableHead>
                    <TableHead>Catatan Sesi</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-6 text-xs text-muted-foreground">
                        {filterStartDate || filterEndDate
                          ? "Tidak ada riwayat presensi yang sesuai dengan rentang tanggal tersebut."
                          : "Belum ada riwayat presensi yang disimpan untuk kelas ini."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    attendanceList.map((att) => (
                      <TableRow key={att.id}>
                        <TableCell className="font-semibold text-xs">
                          {att.formatted_date}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="text-xs font-bold text-primary">
                            {att.attendance_rate}%
                          </span>
                        </TableCell>
                        <TableCell className="text-center font-medium">{att.present}</TableCell>
                        <TableCell className="text-center text-muted-foreground">{att.sick}</TableCell>
                        <TableCell className="text-center text-muted-foreground">{att.permit}</TableCell>
                        <TableCell className="text-center">
                          {att.absent > 0 ? (
                            <span className="text-xs font-bold text-destructive">{att.absent}</span>
                          ) : (
                            <span className="text-muted-foreground">0</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground truncate max-w-xs">
                          {att.notes || "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Link href={`/teacher/attendance/manage?date=${att.date}`}>
                            <Button size="xs" variant="outline" className="text-xs gap-1">
                              <Edit3 className="size-3" />
                              <span>Presensi / Edit</span>
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Controls with Sliding Window & Per Page Selector */}
            {paginationData && paginationData.total > 0 && (
              <div className="flex flex-col md:flex-row items-center justify-between gap-3 pt-3 border-t border-border">
                {/* Per Page Selector & Info */}
                <div className="flex items-center gap-3 text-xs text-muted-foreground w-full md:w-auto justify-between md:justify-start">
                  <div className="flex items-center gap-1.5">
                    <span>Tampilkan</span>
                    <select
                      aria-label="Jumlah per halaman"
                      value={perPage}
                      onChange={(e) => handlePerPageChange(Number(e.target.value))}
                      className="px-2 py-1 text-xs rounded-md border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary cursor-pointer"
                    >
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                    <span>sesi</span>
                  </div>

                  <span className="hidden sm:inline-block">•</span>
                  <span>
                    Halaman <strong className="text-foreground">{paginationData.current_page}</strong> dari{" "}
                    <strong className="text-foreground">{paginationData.last_page}</strong>
                  </span>
                </div>

                {/* Sliding Window Pagination Buttons */}
                {paginationData.last_page > 1 && (
                  <div className="inline-flex items-center gap-1">
                    {/* First Page */}
                    {paginationData.first_page_url && paginationData.current_page > 2 && (
                      <Link
                        href={paginationData.first_page_url}
                        preserveScroll
                        preserveState
                        title="Halaman Pertama"
                        className="p-1.5 text-xs font-medium rounded-md border border-border bg-background text-foreground hover:bg-muted/50 transition-colors"
                      >
                        <ChevronsLeft className="size-3.5" />
                      </Link>
                    )}

                    {/* Previous Page */}
                    {paginationData.prev_page_url ? (
                      <Link
                        href={paginationData.prev_page_url}
                        preserveScroll
                        preserveState
                        title="Halaman Sebelumnya"
                        className="p-1.5 text-xs font-medium rounded-md border border-border bg-background text-foreground hover:bg-muted/50 transition-colors"
                      >
                        <ChevronLeft className="size-3.5" />
                      </Link>
                    ) : (
                      <span className="p-1.5 text-xs rounded-md text-muted-foreground/40 border border-border/50 bg-muted/20 cursor-not-allowed">
                        <ChevronLeft className="size-3.5" />
                      </span>
                    )}

                    {/* Sliding Window Page Numbers (Only current +/- 2, plus edges) */}
                    {Array.from({ length: paginationData.last_page }, (_, i) => i + 1)
                      .filter((pageNum) => {
                        // Always show 1, last page, and window of +/- 2 around current page
                        if (pageNum === 1 || pageNum === paginationData.last_page) return true
                        return Math.abs(pageNum - paginationData.current_page) <= 1
                      })
                      .reduce<(number | string)[]>((acc, pageNum, idx, arr) => {
                        if (idx > 0 && pageNum - (arr[idx - 1] as number) > 1) {
                          acc.push(`ellipsis-${pageNum}`)
                        }
                        acc.push(pageNum)
                        return acc
                      }, [])
                      .map((item) => {
                        if (typeof item === "string") {
                          return (
                            <span
                              key={item}
                              className="px-2 py-1 text-xs text-muted-foreground select-none"
                            >
                              …
                            </span>
                          )
                        }

                        const pageNum = item
                        const isCurrent = pageNum === paginationData.current_page
                        const targetUrl = `${paginationData.path}?page=${pageNum}&month=${calendar.month}&year=${calendar.year}&per_page=${perPage}${
                          filterStartDate ? `&start_date=${filterStartDate}` : ""
                        }${filterEndDate ? `&end_date=${filterEndDate}` : ""}`

                        return (
                          <Link
                            key={pageNum}
                            href={targetUrl}
                            preserveScroll
                            preserveState
                            className={`min-w-8 text-center px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                              isCurrent
                                ? "bg-primary text-primary-foreground border-primary font-semibold shadow-2xs"
                                : "bg-background text-foreground border-border hover:bg-muted/50"
                            }`}
                          >
                            {pageNum}
                          </Link>
                        )
                      })}

                    {/* Next Page */}
                    {paginationData.next_page_url ? (
                      <Link
                        href={paginationData.next_page_url}
                        preserveScroll
                        preserveState
                        title="Halaman Selanjutnya"
                        className="p-1.5 text-xs font-medium rounded-md border border-border bg-background text-foreground hover:bg-muted/50 transition-colors"
                      >
                        <ChevronRight className="size-3.5" />
                      </Link>
                    ) : (
                      <span className="p-1.5 text-xs rounded-md text-muted-foreground/40 border border-border/50 bg-muted/20 cursor-not-allowed">
                        <ChevronRight className="size-3.5" />
                      </span>
                    )}

                    {/* Last Page */}
                    {paginationData.last_page_url && paginationData.current_page < paginationData.last_page - 1 && (
                      <Link
                        href={paginationData.last_page_url}
                        preserveScroll
                        preserveState
                        title="Halaman Terakhir"
                        className="p-1.5 text-xs font-medium rounded-md border border-border bg-background text-foreground hover:bg-muted/50 transition-colors"
                      >
                        <ChevronsRight className="size-3.5" />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </TeacherLayout>
  )
}
