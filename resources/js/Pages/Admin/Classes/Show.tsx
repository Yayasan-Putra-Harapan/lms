import * as React from "react"
import { Head, Link, router, useForm } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  GraduationCap,
  Users,
  UserCheck,
  BookOpen,
  ArrowLeft,
  Plus,
  Trash2,
  Calendar,
  Building,
  CheckCircle2,
  Save,
  AlertCircle,
  Pencil,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Alert } from "@/components/Alert"
import { ConfirmModal } from "@/components/ConfirmModal"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface StudentItem {
  no: number
  id: number
  name: string
  identifier: string
  email: string
}

interface AvailableStudentItem {
  id: number
  name: string
  identifier: string
  email: string
}

interface TeachingSubjectItem {
  id: number
  subject_id: number
  subject_name: string
  subject_code: string
  teacher_id: number
  teacher_name: string
}

interface AvailableSubjectItem {
  id: number
  name: string
  code: string
  is_already_assigned?: boolean
}

interface AvailableTeacherItem {
  id: number
  name: string
  identifier: string
  is_current_homeroom?: boolean
}

interface AdminClassShowProps {
  classData: {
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
  students: StudentItem[]
  availableStudents: AvailableStudentItem[]
  teachingSubjects: TeachingSubjectItem[]
  availableTeachers: AvailableTeacherItem[]
  availableSubjects: AvailableSubjectItem[]
  isYayasanAdmin: boolean
}

export default function AdminClassShow({
  classData,
  students = [],
  availableStudents = [],
  teachingSubjects = [],
  availableTeachers = [],
  availableSubjects = [],
  isYayasanAdmin,
}: AdminClassShowProps) {
  const [activeTab, setActiveTab] = React.useState<"students" | "subjects">("students")
  const [studentSearch, setStudentSearch] = React.useState("")
  const [isAddStudentOpen, setIsAddStudentOpen] = React.useState(false)

  // State & form for Subject Assignment Modal
  const [isAssignSubjectOpen, setIsAssignSubjectOpen] = React.useState(false)
  const [editingAssignment, setEditingAssignment] = React.useState<TeachingSubjectItem | null>(null)

  // Confirmation / Action Validation Modal State
  const [confirmModal, setConfirmModal] = React.useState<{
    open: boolean
    title: string
    message: string
    confirmText?: string
    variant?: "danger" | "warning" | "info" | "success"
    loading?: boolean
    onConfirm?: () => void
  }>({
    open: false,
    title: "",
    message: "",
  })

  const assignSubjectForm = useForm({
    subject_id: "",
    teacher_id: "",
  })

  const handleOpenAssignModal = (assignment?: TeachingSubjectItem) => {
    if (assignment) {
      setEditingAssignment(assignment)
      assignSubjectForm.setData({
        subject_id: String(assignment.subject_id),
        teacher_id: String(assignment.teacher_id),
      })
    } else {
      setEditingAssignment(null)
      assignSubjectForm.setData({
        subject_id: "",
        teacher_id: "",
      })
    }
    assignSubjectForm.clearErrors()
    setIsAssignSubjectOpen(true)
  }

  const handleAssignSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    assignSubjectForm.post(`/admin/classes/${classData.id}/assignments`, {
      onSuccess: () => {
        setIsAssignSubjectOpen(false)
        setEditingAssignment(null)
        assignSubjectForm.reset()
      },
    })
  }

  const handleRemoveSubject = (assignmentId: number, subjectName: string) => {
    setConfirmModal({
      open: true,
      title: "Hapus Mata Pelajaran",
      message: `Apakah Anda yakin ingin menghapus mata pelajaran "${subjectName}" dari rombel ${classData.name}? Seluruh jadwal dan penugasan guru terkait akan dilepas dari rombel ini.`,
      confirmText: "Hapus Mapel",
      variant: "danger",
      onConfirm: () => {
        setConfirmModal((prev) => ({ ...prev, loading: true }))
        router.delete(`/admin/classes/${classData.id}/assignments/${assignmentId}`, {
          onFinish: () => {
            setConfirmModal((prev) => ({ ...prev, open: false, loading: false }))
          },
        })
      },
    })
  }

  // Form to add student
  const addStudentForm = useForm({
    student_id: "",
  })

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    addStudentForm.post(`/admin/classes/${classData.id}/students`, {
      onSuccess: () => {
        setIsAddStudentOpen(false)
        addStudentForm.reset()
      },
    })
  }

  const handleRemoveStudent = (studentId: number, studentName: string) => {
    setConfirmModal({
      open: true,
      title: "Keluarkan Siswa",
      message: `Apakah Anda yakin ingin mengeluarkan siswa "${studentName}" dari rombel ${classData.name}? Siswa ini tidak akan lagi terdaftar dalam rombel ini.`,
      confirmText: "Keluarkan Siswa",
      variant: "danger",
      onConfirm: () => {
        setConfirmModal((prev) => ({ ...prev, loading: true }))
        router.delete(`/admin/classes/${classData.id}/students/${studentId}`, {
          onFinish: () => {
            setConfirmModal((prev) => ({ ...prev, open: false, loading: false }))
          },
        })
      },
    })
  }

  // Filtered enrolled students list
  const filteredStudents = React.useMemo(() => {
    if (!studentSearch.trim()) return students
    const term = studentSearch.toLowerCase()
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.identifier.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term)
    )
  }, [students, studentSearch])

  const studentPagination = useTablePagination(filteredStudents, 10, [studentSearch])
  const subjectPagination = useTablePagination(teachingSubjects, 10)

  return (
    <AdminLayout
      title={`Detail Rombel: ${classData.name}`}
      subtitle={`${classData.school_name || "Unit Sekolah"} • Tingkat ${classData.level} • Tahun Ajaran ${classData.academic_year || "Aktif"}`}
      actions={
        <Link href="/admin/classes">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="size-4" />} className="text-xs">
            Kembali ke Daftar Kelas
          </Button>
        </Link>
      }
    >
      <Head title={`${classData.name} - Manajemen Kelas`} />

      <div className="space-y-6">
        {/* Class Overview Banner Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <GraduationCap className="size-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-foreground">{classData.name}</h2>
                  <Badge variant="secondary" className="text-xs">
                    Tingkat {classData.level}
                  </Badge>
                  {classData.school_name && (
                    <Badge variant="outline" className="text-xs">
                      {classData.school_name}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <UserCheck className="size-3.5 text-primary" />
                  Wali Kelas: <span className="font-semibold text-foreground">{classData.homeroom_teacher_name}</span>
                </p>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg border border-border bg-muted/30 text-center min-w-24">
                <span className="text-[11px] text-muted-foreground block font-medium">Siswa Terdaftar</span>
                <span className="text-lg font-bold text-foreground">{students.length} Siswa</span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/30 text-center min-w-24">
                <span className="text-[11px] text-muted-foreground block font-medium">Mata Pelajaran</span>
                <span className="text-lg font-bold text-primary">{teachingSubjects.length} Mapel</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-border pb-px">
          <button
            type="button"
            onClick={() => setActiveTab("students")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "students"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="size-3.5" />
            Peserta Didik ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("subjects")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "subjects"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <BookOpen className="size-3.5" />
            Mata Pelajaran & Pengampu ({teachingSubjects.length})
          </button>
        </div>

        {/* TAB 1: DAFTAR PESERTA DIDIK */}
        {activeTab === "students" && (
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
            <TableToolbar
              searchValue={studentSearch}
              onSearchChange={setStudentSearch}
              searchPlaceholder="Cari nama, NISN, atau email siswa..."
              rightActions={
                <Button
                  size="xs"
                  onClick={() => setIsAddStudentOpen(true)}
                  leftIcon={<Plus className="size-3.5" />}
                  className="font-medium text-xs"
                >
                  Tambah Siswa ke Rombel
                </Button>
              }
            />

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">No</TableHead>
                    <TableHead>Nama Peserta Didik</TableHead>
                    <TableHead className="w-36">NISN / Identitas</TableHead>
                    <TableHead>Email Akun</TableHead>
                    <TableHead className="w-24 text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentPagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                        {studentSearch
                          ? `Tidak ditemukan siswa dengan kata kunci "${studentSearch}".`
                          : "Belum ada siswa yang terdaftar di rombel ini."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    studentPagination.paginatedItems.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="text-center font-mono text-xs text-muted-foreground">
                          {s.no}
                        </TableCell>
                        <TableCell className="font-semibold text-xs text-foreground">
                          {s.name}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {s.identifier}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {s.email}
                        </TableCell>
                        <TableCell className="text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveStudent(s.id, s.name)}
                            className="text-xs text-destructive hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                            title="Keluarkan dari kelas"
                          >
                            <Trash2 className="size-3" />
                            Keluarkan
                          </button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <TablePagination
              page={studentPagination.page}
              totalPages={studentPagination.totalPages}
              totalItems={studentPagination.totalItems}
              perPage={studentPagination.perPage}
              startItem={studentPagination.startItem}
              endItem={studentPagination.endItem}
              onPageChange={studentPagination.setPage}
              onPerPageChange={studentPagination.setPerPage}
            />
          </div>
        )}

        {/* TAB 2: MATA PELAJARAN & GURU PENGAMPU */}
        {activeTab === "subjects" && (
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden space-y-0">
            <div className="px-5 py-3.5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold text-foreground">
                  Daftar Mata Pelajaran & Tenaga Pendidik Pengampu
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Plotting mata pelajaran dan guru yang aktif mengajar di {classData.name} semester ini
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="xs"
                  variant="default"
                  onClick={() => handleOpenAssignModal()}
                  leftIcon={<Plus className="size-3.5" />}
                  className="text-xs font-medium"
                >
                  Tetapkan Mapel & Pengampu
                </Button>
                <Link href="/admin/teachers">
                  <Button size="xs" variant="outline" className="text-xs">
                    Lihat Beban Guru &rarr;
                  </Button>
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">No</TableHead>
                    <TableHead>Mata Pelajaran</TableHead>
                    <TableHead className="w-32">Kode Mapel</TableHead>
                    <TableHead>Guru Pengampu</TableHead>
                    <TableHead className="w-28 text-center">Status</TableHead>
                    <TableHead className="w-40 text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subjectPagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                        Belum ada mata pelajaran dan guru yang ditugaskan untuk kelas ini. Klik tombol "Tetapkan Mapel & Pengampu" untuk menambahkan.
                      </TableCell>
                    </TableRow>
                  ) : (
                    subjectPagination.paginatedItems.map((ts, idx) => (
                      <TableRow key={ts.id}>
                        <TableCell className="text-center font-mono text-xs text-muted-foreground">
                          {subjectPagination.startItem + idx}
                        </TableCell>
                        <TableCell className="font-semibold text-xs text-foreground">
                          {ts.subject_name}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-[11px]">
                            {ts.subject_code}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-foreground font-medium">
                          {ts.teacher_name}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="text-[10px] gap-1">
                            <CheckCircle2 className="size-3" />
                            Aktif Diajar
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2.5">
                            <button
                              type="button"
                              onClick={() => handleOpenAssignModal(ts)}
                              className="text-xs text-primary hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                              title="Ubah guru pengampu"
                            >
                              <Pencil className="size-3" />
                              Ganti Guru
                            </button>
                            <span className="text-border">|</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSubject(ts.id, ts.subject_name)}
                              className="text-xs text-destructive hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                              title="Hapus mapel dari kelas"
                            >
                              <Trash2 className="size-3" />
                              Hapus
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <TablePagination
              page={subjectPagination.page}
              totalPages={subjectPagination.totalPages}
              totalItems={subjectPagination.totalItems}
              perPage={subjectPagination.perPage}
              startItem={subjectPagination.startItem}
              endItem={subjectPagination.endItem}
              onPageChange={subjectPagination.setPage}
              onPerPageChange={subjectPagination.setPerPage}
            />
          </div>
        )}
      </div>

      {/* MODAL: TAMBAH SISWA KE KELAS */}
      <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
        <DialogContent className="sm:max-w-xl max-w-[95vw] bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Users className="size-4 text-primary" />
              Alokasikan Siswa ke {classData.name}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Pilih peserta didik yang terdaftar di sekolah ini untuk dimasukkan ke dalam rombel
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddStudentSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Pilih Peserta Didik *</label>
              {availableStudents.length === 0 ? (
                <Alert
                  type="info"
                  title="Seluruh Siswa Sudah Terdaftar"
                  description="Tidak ada siswa sekolah lain yang belum terdaftar di kelas ini."
                />
              ) : (
                <select
                  required
                  value={addStudentForm.data.student_id}
                  onChange={(e) => addStudentForm.setData("student_id", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                >
                  <option value="">-- Pilih Siswa ({availableStudents.length} Tersedia) --</option>
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (NISN: {s.identifier}) • {s.email}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAddStudentOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={availableStudents.length === 0}
                loading={addStudentForm.processing}
                leftIcon={<Save className="size-4" />}
                className="font-semibold"
              >
                Masukkan ke Kelas
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: TETAPKAN / UBAH MATA PELAJARAN & GURU PENGAMPU */}
      <Dialog open={isAssignSubjectOpen} onOpenChange={setIsAssignSubjectOpen}>
        <DialogContent className="sm:max-w-xl max-w-[95vw] bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <BookOpen className="size-4 text-primary" />
              {editingAssignment ? "Ubah Guru Pengampu Mata Pelajaran" : "Tetapkan Mata Pelajaran & Pengampu"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {editingAssignment
                ? `Pilih tenaga pendidik baru untuk mengajar ${editingAssignment.subject_name} di ${classData.name}`
                : `Tentukan mata pelajaran dan guru yang akan mengampu materi tersebut di ${classData.name}`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAssignSubjectSubmit} className="space-y-4 pt-2">
            {/* Field Mata Pelajaran */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Mata Pelajaran *</label>
              <select
                required
                disabled={!!editingAssignment}
                value={assignSubjectForm.data.subject_id}
                onChange={(e) => assignSubjectForm.setData("subject_id", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground disabled:opacity-70 disabled:bg-muted focus:outline-hidden focus:ring-1 focus:ring-primary"
              >
                <option value="">-- Pilih Mata Pelajaran --</option>
                {availableSubjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.code}) {sub.is_already_assigned && !editingAssignment ? "• [Sudah Diajarkan di Kelas Ini]" : ""}
                  </option>
                ))}
              </select>
              {assignSubjectForm.errors.subject_id && (
                <p className="text-[11px] text-destructive">{assignSubjectForm.errors.subject_id}</p>
              )}
            </div>

            {/* Field Guru Pengampu */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Guru Pengampu *</label>
              <select
                required
                value={assignSubjectForm.data.teacher_id}
                onChange={(e) => assignSubjectForm.setData("teacher_id", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              >
                <option value="">-- Pilih Guru Pengampu --</option>
                {availableTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (NIP: {t.identifier})
                  </option>
                ))}
              </select>
              {assignSubjectForm.errors.teacher_id && (
                <p className="text-[11px] text-destructive">{assignSubjectForm.errors.teacher_id}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAssignSubjectOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={assignSubjectForm.processing}
                leftIcon={<Save className="size-4" />}
                className="font-semibold"
              >
                Simpan Penugasan
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Action Validation / Confirmation Modal */}
      <ConfirmModal
        open={confirmModal.open}
        onClose={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        variant={confirmModal.variant}
        loading={confirmModal.loading}
      />
    </AdminLayout>
  )
}
