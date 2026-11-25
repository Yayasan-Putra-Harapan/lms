import * as React from "react"
import { Head, Link } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  HelpCircle,
  XCircle,
  Calendar,
  UserCheck,
  Award,
  BookOpen,
  Info,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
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

interface StudentAttendanceRecord {
  id: number
  date: string
  formatted_date: string
  status: "present" | "sick" | "permit" | "absent" | string
  status_label: string
  status_badge: "default" | "secondary" | "outline" | "destructive"
  notes: string
  recorded_by: string
}

interface StudentAttendanceProps {
  hasEnrollment: boolean
  studentClass?: {
    id: number
    name: string
    level: string
    school_name?: string
    homeroom_teacher: string
  } | null
  summary: {
    total_sessions: number
    present_count: number
    sick_count: number
    permit_count: number
    absent_count: number
    percentage: number
  }
  records: StudentAttendanceRecord[]
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
}

export default function StudentAttendance({
  hasEnrollment,
  studentClass,
  summary,
  records = [],
  activeAcademicYear,
}: StudentAttendanceProps) {
  const getBadgeVariant = (status: string) => {
    switch (status) {
      case "present":
        return "default"
      case "sick":
        return "secondary"
      case "permit":
        return "outline"
      case "absent":
        return "destructive"
      default:
        return "outline"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "present":
        return <CheckCircle2 className="size-3.5 text-primary" />
      case "sick":
        return <HelpCircle className="size-3.5 text-secondary-foreground" />
      case "permit":
        return <Clock className="size-3.5 text-muted-foreground" />
      case "absent":
        return <XCircle className="size-3.5 text-destructive" />
      default:
        return null
    }
  }

  const [page, setPage] = React.useState(1)
  const [perPage, setPerPage] = React.useState(10)

  const totalPages = Math.max(1, Math.ceil(records.length / perPage))
  const paginatedRecords = records.slice((page - 1) * perPage, page * perPage)
  const fromItem = records.length === 0 ? 0 : (page - 1) * perPage + 1
  const toItem = Math.min(page * perPage, records.length)

  return (
    <StudentLayout
      title="Kehadiran Saya"
      subtitle={
        studentClass
          ? `Kelas ${studentClass.name} • Wali Kelas: ${studentClass.homeroom_teacher}`
          : "Rekapitulasi Kehadiran Harian Siswa"
      }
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
      <Head title="Kehadiran Saya - Portal Siswa" />

      {!hasEnrollment ? (
        <Alert
          type="warning"
          title="Belum Terdaftar di Rombongan Belajar"
          description="Akun Anda belum dialokasikan ke dalam rombongan belajar (kelas) aktif. Silakan hubungi wali kelas atau bagian tata usaha sekolah Anda."
        />
      ) : (
        <div className="space-y-6">
          {/* Homeroom & Class Profile Card */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="size-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <UserCheck className="size-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-foreground">
                      Kelas {studentClass?.name}
                    </h2>
                    <Badge variant="secondary" className="text-xs">
                      Tingkat {studentClass?.level}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Wali Kelas: <span className="font-semibold text-foreground">{studentClass?.homeroom_teacher}</span> • {studentClass?.school_name}
                  </p>
                </div>
              </div>

              {/* Attendance Rate Pill */}
              <div className="flex items-center gap-3 bg-muted/40 border border-border px-4 py-2.5 rounded-lg self-start md:self-center">
                <div className="text-right">
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    Persentase Kehadiran
                  </span>
                  <span className="text-lg font-bold text-foreground">
                    {summary.percentage}%
                  </span>
                </div>
                <div className="size-10 rounded-full border-2 border-primary flex items-center justify-center bg-primary/5">
                  <Award className="size-5 text-primary" />
                </div>
              </div>
            </div>
          </div>

          {/* Metric Cards Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Total Sesi
              </span>
              <span className="text-xl font-bold text-foreground">
                {summary.total_sessions}
              </span>
              <span className="text-[11px] text-muted-foreground block">Pertemuan</span>
            </div>

            <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Hadir (H)
              </span>
              <span className="text-xl font-bold text-primary">
                {summary.present_count}
              </span>
              <span className="text-[11px] text-muted-foreground block">Hari Masuk</span>
            </div>

            <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Sakit (S)
              </span>
              <span className="text-xl font-bold text-foreground">
                {summary.sick_count}
              </span>
              <span className="text-[11px] text-muted-foreground block">Surat Dokter</span>
            </div>

            <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Izin (I)
              </span>
              <span className="text-xl font-bold text-foreground">
                {summary.permit_count}
              </span>
              <span className="text-[11px] text-muted-foreground block">Izin Tertulis</span>
            </div>

            <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1 col-span-2 sm:col-span-1">
              <span className="text-xs font-medium text-muted-foreground block">
                Alfa (A)
              </span>
              <span className={`text-xl font-bold ${summary.absent_count > 0 ? "text-destructive" : "text-foreground"}`}>
                {summary.absent_count}
              </span>
              <span className="text-[11px] text-muted-foreground block">Tanpa Keterangan</span>
            </div>
          </div>

          {/* Attendance History Log Table */}
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  Riwayat Kehadiran Harian
                </h3>
                <p className="text-xs text-muted-foreground">
                  Catatan kehadiran resmi yang diverifikasi dan disimpan oleh Wali Kelas
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                {records.length} Catatan
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">No</TableHead>
                    <TableHead className="w-48">Hari & Tanggal</TableHead>
                    <TableHead className="w-36 text-center">Status Kehadiran</TableHead>
                    <TableHead className="w-48">Diverifikasi Oleh</TableHead>
                    <TableHead>Keterangan / Catatan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedRecords.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                        Belum ada data presensi yang dicatat untuk Anda pada semester ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedRecords.map((rec, index) => (
                      <TableRow key={rec.id}>
                        <TableCell className="text-center font-mono text-xs text-muted-foreground">
                          {(page - 1) * perPage + index + 1}
                        </TableCell>
                        <TableCell className="font-semibold text-xs text-foreground">
                          {rec.formatted_date}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex items-center gap-1.5">
                            {getStatusIcon(rec.status)}
                            <Badge variant={getBadgeVariant(rec.status)} className="text-xs">
                              {rec.status_label}
                            </Badge>
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {rec.recorded_by}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {rec.notes}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Controls matching Teacher Attendance */}
            {records.length > 0 && (
              <div className="px-5 py-3.5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground bg-muted/10">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span>Tampilkan</span>
                    <select
                      value={perPage}
                      onChange={(e) => {
                        setPerPage(Number(e.target.value))
                        setPage(1)
                      }}
                      className="h-7 rounded-md border border-input bg-card px-2 text-xs text-foreground"
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                  </div>
                  <span>
                    Menampilkan <strong className="text-foreground">{fromItem}</strong> -{" "}
                    <strong className="text-foreground">{toItem}</strong> dari{" "}
                    <strong className="text-foreground">{records.length}</strong> catatan • Halaman{" "}
                    <strong className="text-foreground">{page}</strong> dari{" "}
                    <strong className="text-foreground">{totalPages}</strong>
                  </span>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="h-7 px-2 rounded-md border border-border bg-card hover:bg-muted disabled:opacity-40 inline-flex items-center cursor-pointer disabled:cursor-not-allowed"
                      title="Halaman Sebelumnya"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                      .reduce<(number | string)[]>((acc, p, idx, arr) => {
                        if (idx > 0 && p - (arr[idx - 1] as number) > 1) {
                          acc.push(`ellipsis-${p}`)
                        }
                        acc.push(p)
                        return acc
                      }, [])
                      .map((item) =>
                        typeof item === "string" ? (
                          <span key={item} className="px-1.5 text-muted-foreground">
                            ...
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setPage(item)}
                            className={`h-7 min-w-7 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                              item === page
                                ? "bg-primary text-primary-foreground"
                                : "border border-border bg-card hover:bg-muted text-foreground"
                            }`}
                          >
                            {item}
                          </button>
                        )
                      )}

                    <button
                      type="button"
                      disabled={page === totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="h-7 px-2 rounded-md border border-border bg-card hover:bg-muted disabled:opacity-40 inline-flex items-center cursor-pointer disabled:cursor-not-allowed"
                      title="Halaman Berikutnya"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </StudentLayout>
  )
}
