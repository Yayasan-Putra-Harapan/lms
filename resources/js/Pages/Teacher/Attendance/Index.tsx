import * as React from "react"
import { Head, router, useForm, usePage } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import {
  Calendar,
  CheckCircle2,
  Clock,
  Save,
  Users,
  AlertCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Info,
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
import { PageProps } from "@/types"

interface StudentItem {
  student_id: number
  name: string
  nisn: string
  status: "present" | "sick" | "permit" | "absent"
  notes: string
}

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
  selectedDate?: string
  isToday?: boolean
  isSaved?: boolean
  attendanceNotes?: string
  students?: StudentItem[]
  recentAttendances?: RecentAttendance[]
  classStats?: {
    total_sessions: number
    total_students: number
  }
  activeAcademicYear?: {
    id: number
    nama: string
    semester: string
  } | null
}

export default function TeacherAttendance({
  isHomeroomTeacher,
  homeroomClass,
  schoolClasses = [],
  selectedDate = new Date().toISOString().slice(0, 10),
  isToday = true,
  isSaved = false,
  attendanceNotes = "",
  students = [],
  recentAttendances = [],
  classStats,
  activeAcademicYear,
}: TeacherAttendanceProps) {
  const { props } = usePage<PageProps>()
  const user = props.auth.user

  // Form state
  const { data, setData, post, processing, errors } = useForm({
    student_class_id: homeroomClass?.id || 0,
    date: selectedDate,
    notes: attendanceNotes,
    records: students.map((s) => ({
      student_id: s.student_id,
      status: s.status,
      notes: s.notes,
    })),
  })

  // Sync form data if props change
  React.useEffect(() => {
    setData({
      student_class_id: homeroomClass?.id || 0,
      date: selectedDate,
      notes: attendanceNotes,
      records: students.map((s) => ({
        student_id: s.student_id,
        status: s.status,
        notes: s.notes,
      })),
    })
  }, [selectedDate, homeroomClass, students, attendanceNotes])

  // Handle changing status for a student
  const handleStatusChange = (studentId: number, status: "present" | "sick" | "permit" | "absent") => {
    setData(
      "records",
      data.records.map((r) => (r.student_id === studentId ? { ...r, status } : r))
    )
  }

  // Handle changing note for a student
  const handleNoteChange = (studentId: number, notes: string) => {
    setData(
      "records",
      data.records.map((r) => (r.student_id === studentId ? { ...r, notes } : r))
    )
  }

  // Quick action: set all to present
  const handleSetAllPresent = () => {
    setData(
      "records",
      data.records.map((r) => ({ ...r, status: "present" }))
    )
  }

  // Handle date change
  const handleDateChange = (newDate: string) => {
    router.get(
      "/teacher/attendance",
      { date: newDate },
      { preserveState: false, preserveScroll: true }
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    post("/teacher/attendance")
  }

  // Calculate live tallies from form state
  const presentCount = data.records.filter((r) => r.status === "present").length
  const sickCount = data.records.filter((r) => r.status === "sick").length
  const permitCount = data.records.filter((r) => r.status === "permit").length
  const absentCount = data.records.filter((r) => r.status === "absent").length

  return (
    <TeacherLayout
      title="Presensi Harian Siswa"
      subtitle={
        homeroomClass
          ? `Wali Kelas ${homeroomClass.name} • ${homeroomClass.school_name || "Sekolah Putra Harapan"}`
          : "Pencatatan Kehadiran Rombel Kelas"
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
      <Head title="Presensi Harian - Portal Guru" />

      {/* Non-Homeroom Teacher Fallback View */}
      {!isHomeroomTeacher ? (
        <div className="space-y-6">
          <Alert
            type="info"
            title="Wewenang Presensi Harian"
            description="Pencatatan presensi harian per kelas dilakukan oleh Wali Kelas dari rombel yang bersangkutan. Akun Anda saat ini belum terdaftar sebagai wali kelas aktif."
          />

          <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Daftar Wali Kelas Unit Sekolah Anda
              </h3>
              <p className="text-xs text-muted-foreground">
                Berikut adalah daftar rombel kelas dan guru yang bertugas sebagai wali kelas:
              </p>
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rombel / Kelas</TableHead>
                    <TableHead>Tingkat</TableHead>
                    <TableHead>Wali Kelas</TableHead>
                    <TableHead className="text-right">Jumlah Siswa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schoolClasses.map((cls) => (
                    <TableRow key={cls.id}>
                      <TableCell className="font-semibold">{cls.name}</TableCell>
                      <TableCell>{cls.level}</TableCell>
                      <TableCell className="font-medium text-foreground">
                        {cls.homeroom_teacher}
                      </TableCell>
                      <TableCell className="text-right">{cls.students_count} Siswa</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      ) : (
        /* Homeroom Teacher Daily Attendance Interface */
        <div className="space-y-6">
          {/* Header Card with Date Selector & Live Counts */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
                  <Sparkles className="size-3.5" />
                  Presensi Kelas {homeroomClass?.name}
                </div>
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  Catat Kehadiran Harian Rombel
                </h2>
                <p className="text-xs text-muted-foreground">
                  Pilih tanggal dan tentukan status kehadiran masing-masing siswa di bawah ini.
                </p>
              </div>

              {/* Date Selector Controls */}
              <div className="flex items-center gap-2 self-start sm:self-center">
                <div className="flex items-center border border-border rounded-lg bg-background px-3 py-1.5 gap-2 shadow-2xs">
                  <Calendar className="size-4 text-muted-foreground" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-foreground focus:outline-hidden"
                  />
                </div>
                {isSaved ? (
                  <Badge variant="default" className="text-xs gap-1 py-1">
                    <CheckCircle2 className="size-3" />
                    Tersimpan
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-xs gap-1 py-1 text-muted-foreground">
                    <Clock className="size-3" />
                    Belum Disimpan
                  </Badge>
                )}
              </div>
            </div>

            {/* Quick Live Summary Tallies */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border">
              <div className="p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    Hadir (H)
                  </span>
                  <span className="text-lg font-bold text-foreground">{presentCount}</span>
                </div>
                <span className="text-xs font-semibold text-primary">
                  {data.records.length > 0 ? Math.round((presentCount / data.records.length) * 100) : 0}%
                </span>
              </div>

              <div className="p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    Sakit (S)
                  </span>
                  <span className="text-lg font-bold text-foreground">{sickCount}</span>
                </div>
                <Badge variant="secondary" className="text-[10px]">
                  Sakit
                </Badge>
              </div>

              <div className="p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    Izin (I)
                  </span>
                  <span className="text-lg font-bold text-foreground">{permitCount}</span>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  Izin
                </Badge>
              </div>

              <div className="p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    Alfa (A)
                  </span>
                  <span className="text-lg font-bold text-foreground">{absentCount}</span>
                </div>
                <Badge variant={absentCount > 0 ? "destructive" : "outline"} className="text-[10px]">
                  Alfa
                </Badge>
              </div>
            </div>
          </div>

          {/* Form Presensi Siswa */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-muted/20">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold tracking-tight text-foreground">
                    Daftar Kehadiran Siswa ({students.length} Siswa)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Klik tombol status untuk mengubah kehadiran siswa
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleSetAllPresent}
                  className="text-xs"
                >
                  Set Semua Hadir (H)
                </Button>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-center">No</TableHead>
                      <TableHead className="w-48">Nama Siswa</TableHead>
                      <TableHead className="w-32">NISN</TableHead>
                      <TableHead className="w-72 text-center">Status Kehadiran</TableHead>
                      <TableHead>Keterangan / Catatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.records.map((record, index) => {
                      const studentInfo = students.find((s) => s.student_id === record.student_id)
                      return (
                        <TableRow key={record.student_id}>
                          <TableCell className="text-center font-mono text-xs text-muted-foreground">
                            {index + 1}
                          </TableCell>
                          <TableCell className="font-semibold text-foreground text-sm">
                            {studentInfo?.name}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {studentInfo?.nisn || "-"}
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="inline-flex p-1 rounded-lg bg-muted/60 border border-border gap-1">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(record.student_id, "present")}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                                  record.status === "present"
                                    ? "bg-primary text-primary-foreground shadow-xs"
                                    : "text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                Hadir
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(record.student_id, "sick")}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                                  record.status === "sick"
                                    ? "bg-secondary text-secondary-foreground shadow-xs"
                                    : "text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                Sakit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(record.student_id, "permit")}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                                  record.status === "permit"
                                    ? "bg-background text-foreground border border-border shadow-xs"
                                    : "text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                Izin
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(record.student_id, "absent")}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                                  record.status === "absent"
                                    ? "bg-destructive text-white shadow-xs"
                                    : "text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                Alfa
                              </button>
                            </div>
                          </TableCell>
                          <TableCell>
                            <input
                              type="text"
                              value={record.notes}
                              onChange={(e) => handleNoteChange(record.student_id, e.target.value)}
                              placeholder="Catatan tambahan (opsional)..."
                              className="w-full text-xs px-2.5 py-1.5 rounded-md border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Bottom Actions & Notes */}
              <div className="p-4 border-t border-border bg-muted/10 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="notes" className="text-xs font-medium text-foreground block">
                    Catatan Sesi Presensi Kelas (Opsional)
                  </label>
                  <input
                    id="notes"
                    type="text"
                    value={data.notes}
                    onChange={(e) => setData("notes", e.target.value)}
                    placeholder="Contoh: Upacara bendera hari Senin, seluruh siswa lengkap."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="submit"
                    loading={processing}
                    leftIcon={<Save className="size-4" />}
                    className="text-xs font-semibold px-5"
                  >
                    Simpan Presensi Harian
                  </Button>
                </div>
              </div>
            </div>
          </form>

          {/* Recent Attendance History Table */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  Riwayat 7 Sesi Presensi Terakhir ({homeroomClass?.name})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Rekapitulasi kehadiran harian yang telah Anda simpan sebelumnya
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                {classStats?.total_sessions || 0} Total Sesi
              </Badge>
            </div>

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
                  {recentAttendances.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-6 text-xs text-muted-foreground">
                        Belum ada riwayat presensi yang disimpan untuk kelas ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    recentAttendances.map((att) => (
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
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => handleDateChange(att.date)}
                          >
                            Edit
                          </Button>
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
    </TeacherLayout>
  )
}
