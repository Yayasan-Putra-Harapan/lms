import * as React from "react"
import { Head, Link, router, useForm, usePage } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import {
  Calendar,
  Save,
  Users,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ArrowLeft,
  UserCheck,
  AlertCircle,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import { PageProps } from "@/types"

interface StudentItem {
  student_id: number
  name: string
  nisn: string
  status: "present" | "sick" | "permit" | "absent"
  notes: string
}

interface TeacherAttendanceManageProps {
  homeroomClass: {
    id: number
    name: string
    level: string
    school_name?: string
    students_count: number
  }
  selectedDate: string
  formattedDate: string
  isToday: boolean
  isSaved: boolean
  attendanceNotes?: string
  students: StudentItem[]
  activeAcademicYear?: {
    id: number
    nama: string
    semester: string
  } | null
}

export default function TeacherAttendanceManage({
  homeroomClass,
  selectedDate,
  formattedDate,
  isToday,
  isSaved,
  attendanceNotes = "",
  students = [],
  activeAcademicYear,
}: TeacherAttendanceManageProps) {
  const { props } = usePage<PageProps>()

  const { data, setData, post, processing, errors } = useForm({
    student_class_id: homeroomClass.id,
    date: selectedDate,
    notes: attendanceNotes,
    records: students.map((s) => ({
      student_id: s.student_id,
      status: s.status,
      notes: s.notes,
    })),
  })

  React.useEffect(() => {
    setData({
      student_class_id: homeroomClass.id,
      date: selectedDate,
      notes: attendanceNotes,
      records: students.map((s) => ({
        student_id: s.student_id,
        status: s.status,
        notes: s.notes,
      })),
    })
  }, [homeroomClass.id, selectedDate, attendanceNotes, students])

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    post("/teacher/attendance")
  }

  // Live counters
  const presentCount = data.records.filter((r) => r.status === "present").length
  const sickCount = data.records.filter((r) => r.status === "sick").length
  const permitCount = data.records.filter((r) => r.status === "permit").length
  const absentCount = data.records.filter((r) => r.status === "absent").length

  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("all")

  const filteredRecords = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.records.filter((record) => {
      if (statusFilter !== "all" && record.status !== statusFilter) return false
      if (!q) return true
      const studentInfo = students.find((s) => s.student_id === record.student_id)
      return (
        (studentInfo?.name || "").toLowerCase().includes(q) ||
        (studentInfo?.nisn || "").toLowerCase().includes(q)
      )
    })
  }, [data.records, students, search, statusFilter])

  const recordPagination = useTablePagination(filteredRecords, 15, [search, statusFilter])

  return (
    <TeacherLayout
      title={`Input Presensi: ${homeroomClass.name}`}
      subtitle={`${homeroomClass.school_name || "Unit Sekolah"} • ${formattedDate}`}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/teacher/attendance">
            <Button size="xs" variant="outline" className="gap-1.5 text-xs">
              <ArrowLeft className="size-3.5" />
              <span>Kembali ke Kalender</span>
            </Button>
          </Link>
        </div>
      }
    >
      <Head title={`Presensi ${homeroomClass.name} - ${formattedDate}`} />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header Summary & Date Info */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                  Sesi Presensi Siswa
                </span>
                {isToday && (
                  <Badge variant="default" className="text-[10px]">
                    Hari Ini
                  </Badge>
                )}
                {isSaved ? (
                  <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-700 bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:bg-emerald-950/40 gap-1">
                    <CheckCircle2 className="size-2.5" />
                    Sudah Tersimpan
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] border-amber-300 text-amber-700 bg-amber-50 dark:border-amber-800 dark:text-amber-300 dark:bg-amber-950/40 gap-1">
                    <Clock className="size-2.5" />
                    Belum Disimpan
                  </Badge>
                )}
              </div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                {homeroomClass.name} — {formattedDate}
              </h2>
              <p className="text-xs text-muted-foreground">
                Total {students.length} siswa terdaftar di rombongan belajar ini.
              </p>
            </div>

            {/* Quick Status Badges */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-center">
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase block">Hadir</span>
                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{presentCount}</span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-center">
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold uppercase block">Sakit</span>
                <span className="text-lg font-bold text-blue-700 dark:text-blue-300">{sickCount}</span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-center">
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold uppercase block">Izin</span>
                <span className="text-lg font-bold text-amber-700 dark:text-amber-300">{permitCount}</span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-center">
                <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold uppercase block">Alfa</span>
                <span className="text-lg font-bold text-rose-700 dark:text-rose-300">{absentCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Student Attendance Table */}
        <div className="rounded-xl border border-border bg-card shadow-xs">
          <div className="p-4 border-b border-border flex items-center justify-between gap-4 rounded-t-xl">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-primary" />
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Daftar Hadir Siswa ({students.length} Siswa)
              </h3>
            </div>

            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleSetAllPresent}
              className="text-xs gap-1.5"
            >
              <UserCheck className="size-3.5" />
              <span>Setel Semua Hadir</span>
            </Button>
          </div>

          <TableToolbar
            className="px-4 py-3 border-b border-border bg-muted/10"
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Cari nama atau NISN siswa..."
            filters={[
              {
                key: "status",
                label: "Status Kehadiran",
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { value: "all", label: "Semua Status" },
                  { value: "present", label: "Hadir" },
                  { value: "sick", label: "Sakit" },
                  { value: "permit", label: "Izin" },
                  { value: "absent", label: "Alfa" },
                ],
              },
            ]}
            onResetFilters={() => setStatusFilter("all")}
          />

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Nama Siswa & NISN</TableHead>
                  <TableHead className="w-80 text-center">Status Kehadiran</TableHead>
                  <TableHead>Keterangan / Catatan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recordPagination.paginatedItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-xs text-muted-foreground">
                      {students.length === 0
                        ? "Belum ada siswa yang terdaftar di rombongan belajar ini."
                        : "Tidak ditemukan siswa yang sesuai dengan pencarian atau filter."}
                    </TableCell>
                  </TableRow>
                ) : (
                  recordPagination.paginatedItems.map((record, index) => {
                  const studentInfo = students.find((s) => s.student_id === record.student_id)
                  return (
                    <TableRow key={record.student_id}>
                      <TableCell className="text-center font-mono text-xs text-muted-foreground">
                        {recordPagination.startItem + index}
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-xs text-foreground block">
                          {studentInfo?.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          NISN: {studentInfo?.nisn}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="inline-flex p-1 rounded-lg bg-muted/60 border border-border gap-1">
                          <button
                            type="button"
                            onClick={() => handleStatusChange(record.student_id, "present")}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                              record.status === "present"
                                ? "bg-emerald-600 text-white shadow-xs"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            Hadir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(record.student_id, "sick")}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                              record.status === "sick"
                                ? "bg-amber-500 text-white shadow-xs"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            Sakit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(record.student_id, "permit")}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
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
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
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
                })
                )}
              </TableBody>
            </Table>
          </div>
          <TablePagination
            page={recordPagination.page}
            totalPages={recordPagination.totalPages}
            totalItems={recordPagination.totalItems}
            perPage={recordPagination.perPage}
            startItem={recordPagination.startItem}
            endItem={recordPagination.endItem}
            onPageChange={recordPagination.setPage}
            onPerPageChange={recordPagination.setPerPage}
            perPageOptions={[15, 30, 50]}
          />

          {/* Bottom Actions & Notes */}
          <div className="p-5 border-t border-border bg-muted/10 space-y-4 rounded-b-xl">
            <div className="space-y-1.5">
              <label htmlFor="notes" className="text-xs font-medium text-foreground block">
                Catatan Sesi Presensi Kelas (Opsional)
              </label>
              <input
                id="notes"
                type="text"
                value={data.notes}
                onChange={(e) => setData("notes", e.target.value)}
                placeholder="Contoh: Pembelajaran kondusif, siswa antusias mengikuti materi."
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Link href="/teacher/attendance">
                <Button type="button" variant="outline" size="sm" className="text-xs gap-1">
                  <ArrowLeft className="size-3.5" />
                  <span>Batal</span>
                </Button>
              </Link>

              <Button
                type="submit"
                size="sm"
                loading={processing}
                leftIcon={<Save className="size-4" />}
                className="text-xs font-semibold px-6"
              >
                Simpan Presensi Harian
              </Button>
            </div>
          </div>
        </div>
      </form>
    </TeacherLayout>
  )
}

