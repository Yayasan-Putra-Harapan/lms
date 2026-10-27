import * as React from "react"
import { Head, router } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  HelpCircle,
  XCircle,
  Building,
  GraduationCap,
  Calendar,
  Filter,
  Users,
  Search,
  Sparkles,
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

interface SchoolItem {
  id: number
  nama_unit: string
  jenjang: string
}

interface ClassRecap {
  id: number
  name: string
  level: string
  school_name?: string
  homeroom_teacher: string
  students_count: number
  total_sessions: number
  present_count: number
  sick_count: number
  permit_count: number
  absent_count: number
  attendance_rate: number
}

interface RecentSession {
  id: number
  date: string
  formatted_date: string
  class_name: string
  school_name?: string
  homeroom_teacher: string
  total_students: number
  present: number
  rate: number
  notes: string
}

interface AdminAttendanceProps {
  isYayasanAdmin: boolean
  selectedSchoolId?: number | null
  schools: SchoolItem[]
  summary: {
    total_classes: number
    total_sessions: number
    overall_rate: number
    total_present: number
    total_sick: number
    total_permit: number
    total_absent: number
  }
  classRecaps: ClassRecap[]
  recentSessions: RecentSession[]
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
}

export default function AdminAttendance({
  isYayasanAdmin,
  selectedSchoolId,
  schools = [],
  summary,
  classRecaps = [],
  recentSessions = [],
  activeAcademicYear,
}: AdminAttendanceProps) {
  const [searchTerm, setSearchTerm] = React.useState("")

  const handleSchoolChange = (schoolId: string) => {
    router.get(
      "/admin/attendance",
      schoolId ? { school_id: schoolId } : {},
      { preserveState: true, preserveScroll: true }
    )
  }

  const filteredClassRecaps = React.useMemo(() => {
    if (!searchTerm.trim()) return classRecaps
    const term = searchTerm.toLowerCase()
    return classRecaps.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.homeroom_teacher.toLowerCase().includes(term) ||
        (c.school_name && c.school_name.toLowerCase().includes(term))
    )
  }, [classRecaps, searchTerm])

  return (
    <AdminLayout
      title="Rekapitulasi Presensi Siswa"
      subtitle="Monitoring kehadiran harian siswa per rombel kelas yang diverifikasi oleh wali kelas"
      actions={
        activeAcademicYear && (
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5">
            <Calendar className="size-3.5 text-primary" />
            <span>
              Semester {activeAcademicYear.semester} ({activeAcademicYear.nama})
            </span>
          </Badge>
        )
      }
    >
      <Head title="Rekap Presensi Siswa - Panel Admin" />

      <div className="space-y-6">
        {/* Unit Filter (For Yayasan Admin) & Search Bar */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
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

            {/* Quick Search in Table */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Cari kelas / wali kelas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* Aggregate KPI Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">
              Total Rombel
            </span>
            <span className="text-xl font-bold text-foreground">
              {summary.total_classes}
            </span>
            <span className="text-[11px] text-muted-foreground block">Kelas Binaan</span>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">
              Sesi Presensi
            </span>
            <span className="text-xl font-bold text-foreground">
              {summary.total_sessions}
            </span>
            <span className="text-[11px] text-muted-foreground block">Total Hari Input</span>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">
              Tingkat Hadir
            </span>
            <span className="text-xl font-bold text-primary">
              {summary.overall_rate}%
            </span>
            <span className="text-[11px] text-muted-foreground block">Rata-rata Presensi</span>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">
              Hadir (H)
            </span>
            <span className="text-xl font-bold text-foreground">
              {summary.total_present}
            </span>
            <span className="text-[11px] text-muted-foreground block">Kumulatif Siswa</span>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">
              Sakit (S)
            </span>
            <span className="text-xl font-bold text-foreground">
              {summary.total_sick}
            </span>
            <span className="text-[11px] text-muted-foreground block">Kumulatif Siswa</span>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
            <span className="text-xs font-medium text-muted-foreground block">
              Izin (I)
            </span>
            <span className="text-xl font-bold text-foreground">
              {summary.total_permit}
            </span>
            <span className="text-[11px] text-muted-foreground block">Kumulatif Siswa</span>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1 col-span-2 sm:col-span-1">
            <span className="text-xs font-medium text-muted-foreground block">
              Alfa (A)
            </span>
            <span className={`text-xl font-bold ${summary.total_absent > 0 ? "text-destructive" : "text-foreground"}`}>
              {summary.total_absent}
            </span>
            <span className="text-[11px] text-muted-foreground block">Tanpa Keterangan</span>
          </div>
        </div>

        {/* Class Recaps Table */}
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
          <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Rekap Kehadiran per Rombongan Belajar
              </h3>
              <p className="text-xs text-muted-foreground">
                Tiap kelas dikelola secara mandiri oleh Wali Kelas yang bertugas
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {filteredClassRecaps.length} Kelas
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Kelas / Rombel</TableHead>
                  <TableHead>Unit Sekolah</TableHead>
                  <TableHead>Wali Kelas</TableHead>
                  <TableHead className="text-center">Siswa</TableHead>
                  <TableHead className="text-center">Sesi</TableHead>
                  <TableHead className="text-center">H</TableHead>
                  <TableHead className="text-center">S</TableHead>
                  <TableHead className="text-center">I</TableHead>
                  <TableHead className="text-center">A</TableHead>
                  <TableHead className="text-center">Tingkat Hadir</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClassRecaps.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-xs text-muted-foreground">
                      Tidak ada data kelas yang cocok dengan filter atau pencarian.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredClassRecaps.map((cls, index) => (
                    <TableRow key={cls.id}>
                      <TableCell className="text-center font-mono text-xs text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell className="font-semibold text-xs text-foreground">
                        {cls.name}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {cls.school_name || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-xs text-foreground">
                            {cls.homeroom_teacher}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-xs">{cls.students_count}</TableCell>
                      <TableCell className="text-center text-xs font-mono">{cls.total_sessions}</TableCell>
                      <TableCell className="text-center text-xs font-semibold text-primary">{cls.present_count}</TableCell>
                      <TableCell className="text-center text-xs text-muted-foreground">{cls.sick_count}</TableCell>
                      <TableCell className="text-center text-xs text-muted-foreground">{cls.permit_count}</TableCell>
                      <TableCell className="text-center text-xs">
                        {cls.absent_count > 0 ? (
                          <span className="font-bold text-destructive">{cls.absent_count}</span>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={cls.attendance_rate >= 90 ? "default" : cls.attendance_rate >= 75 ? "secondary" : "destructive"}
                          className="text-xs font-bold"
                        >
                          {cls.attendance_rate}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Recent Attendance Sessions Table */}
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Riwayat Sesi Presensi Terbaru
              </h3>
              <p className="text-xs text-muted-foreground">
                10 catatan sesi presensi harian terkini yang diinput oleh wali kelas
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {recentSessions.length} Sesi Terakhir
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Kelas</TableHead>
                  <TableHead>Unit Sekolah</TableHead>
                  <TableHead>Wali Kelas</TableHead>
                  <TableHead className="text-center">Hadir / Total</TableHead>
                  <TableHead className="text-center">% Hadir</TableHead>
                  <TableHead>Catatan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentSessions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-xs text-muted-foreground">
                      Belum ada sesi presensi yang tersimpan dalam sistem.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentSessions.map((session, index) => (
                    <TableRow key={session.id}>
                      <TableCell className="text-center font-mono text-xs text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell className="font-semibold text-xs text-foreground">
                        {session.formatted_date}
                      </TableCell>
                      <TableCell className="font-medium text-xs text-foreground">
                        {session.class_name}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {session.school_name || "-"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {session.homeroom_teacher}
                      </TableCell>
                      <TableCell className="text-center text-xs font-mono">
                        {session.present} / {session.total_students}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={session.rate >= 90 ? "default" : session.rate >= 75 ? "secondary" : "destructive"}
                          className="text-xs font-bold"
                        >
                          {session.rate}%
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground truncate max-w-xs">
                        {session.notes}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
