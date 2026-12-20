import * as React from "react"
import { Head, Link, useForm } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import { formatLocalDateTime } from "@/lib/date"
import {
  Plus,
  Calendar,
  Clock,
  FileQuestion,
  Users,
  ArrowRight,
  KeyRound,
  Search,
} from "lucide-react"

interface TopicOption {
  id: number
  title: string
}

interface CourseOption {
  id: number
  label: string
  class_name: string
  subject_name: string
  topics: TopicOption[]
}

interface ExamItem {
  id: number
  title: string
  category: "quiz" | "uts" | "uas" | "practice"
  status: "draft" | "published" | "closed"
  course_id: number
  class_name: string
  subject_name: string
  topic_title: string | null
  formatted_schedule: string
  duration_minutes: number
  require_token: boolean
  token: string | null
  questions_count: number
  attempts_count: number
}

interface Props {
  exams: ExamItem[]
  courses: CourseOption[]
}

const categoryLabels: Record<ExamItem["category"], string> = {
  quiz: "Kuis",
  uts: "UTS",
  uas: "UAS",
  practice: "Latihan",
}

const statusBadges: Record<ExamItem["status"], { label: string; className: string }> = {
  draft: { label: "Draf", className: "bg-slate-100 text-slate-600 border-slate-200" },
  published: { label: "Dipublikasikan", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  closed: { label: "Ditutup", className: "bg-rose-50 text-rose-700 border-rose-200" },
}

export default function TeacherExamsIndex({ exams = [], courses = [] }: Props) {
  const [modalOpen, setModalOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")

  const filteredExams = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return exams.filter((exam) => {
      if (categoryFilter !== "all" && exam.category !== categoryFilter) return false
      if (statusFilter !== "all" && exam.status !== statusFilter) return false
      if (!q) return true
      return (
        exam.title.toLowerCase().includes(q) ||
        exam.subject_name.toLowerCase().includes(q) ||
        exam.class_name.toLowerCase().includes(q) ||
        categoryLabels[exam.category].toLowerCase().includes(q)
      )
    })
  }, [exams, searchQuery, categoryFilter, statusFilter])

  const examPagination = useTablePagination(filteredExams, 10, [
    searchQuery,
    categoryFilter,
    statusFilter,
  ])

  const defaultStart = new Date()
  defaultStart.setMinutes(0, 0, 0)
  const defaultEnd = new Date(defaultStart.getTime() + 2 * 60 * 60 * 1000)

  const form = useForm({
    class_subject_teacher_id: courses[0]?.id ? String(courses[0].id) : "",
    course_topic_id: "",
    title: "",
    category: "quiz" as ExamItem["category"],
    instructions: "",
    start_at: formatLocalDateTime(defaultStart),
    end_at: formatLocalDateTime(defaultEnd),
    duration_minutes: 60,
    require_token: false,
    shuffle_questions: true,
    shuffle_options: true,
    show_result_after_submit: true,
  })

  const selectedCourse = courses.find((c) => String(c.id) === String(form.data.class_subject_teacher_id))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    form.post("/teacher/exams", {
      onSuccess: () => {
        setModalOpen(false)
        form.reset()
      },
    })
  }

  return (
    <TeacherLayout
      title="Jadwal & Sesi Ujian"
      subtitle="Buat jadwal Kuis, UTS, atau UAS serta tarik butir soal dari Bank Soal Induk."
      actions={
        <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5 text-xs font-semibold">
          <Plus className="size-3.5" />
          <span>Buat Sesi Ujian</span>
        </Button>
      }
    >
      <Head title="Jadwal & Sesi Ujian" />

      <div className="space-y-4">
        {exams.length > 0 && (
          <TableToolbar
            align="right"
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Cari judul ujian, mata pelajaran, atau kelas..."
            filters={[
              {
                key: "category",
                label: "Kategori Ujian",
                value: categoryFilter,
                onChange: setCategoryFilter,
                options: [
                  { value: "all", label: "Semua Kategori" },
                  { value: "quiz", label: "Kuis" },
                  { value: "uts", label: "UTS" },
                  { value: "uas", label: "UAS" },
                  { value: "practice", label: "Latihan" },
                ],
              },
              {
                key: "status",
                label: "Status Publikasi",
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { value: "all", label: "Semua Status" },
                  { value: "draft", label: "Draf" },
                  { value: "published", label: "Dipublikasikan" },
                  { value: "closed", label: "Ditutup" },
                ],
              },
            ]}
            onResetFilters={() => {
              setCategoryFilter("all")
              setStatusFilter("all")
            }}
          />
        )}

        {exams.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <Calendar className="size-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-sm font-semibold text-foreground">Belum Ada Sesi Ujian</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4">
              Jadwalkan Kuis, UTS, atau UAS untuk kelas yang Anda ampu.
            </p>
            <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5 text-xs font-semibold">
              <Plus className="size-3.5" />
              <span>Buat Sesi Ujian</span>
            </Button>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <Search className="size-8 mx-auto text-muted-foreground/50 mb-2.5" />
            <h3 className="text-sm font-semibold text-foreground">Ujian Tidak Ditemukan</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Tidak ada sesi ujian yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {examPagination.paginatedItems.map((exam) => (
              <div
                key={exam.id}
                className="rounded-xl border border-border bg-card p-4 shadow-2xs flex flex-col justify-between gap-4 hover:border-primary/40 transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">
                        {categoryLabels[exam.category]}
                      </Badge>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadges[exam.status].className}`}
                      >
                        {statusBadges[exam.status].label}
                      </span>
                      {exam.require_token && exam.token && (
                        <Badge variant="secondary" className="text-[10px] font-mono gap-1">
                          <KeyRound className="size-2.5" />
                          {exam.token}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{exam.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {exam.class_name} • {exam.subject_name}
                      {exam.topic_title ? ` • ${exam.topic_title}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3" />
                      {exam.formatted_schedule}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {exam.duration_minutes} Menit
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <FileQuestion className="size-3.5 text-primary" />
                      <strong className="text-foreground">{exam.questions_count}</strong> Soal
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5 text-emerald-600" />
                      <strong className="text-foreground">{exam.attempts_count}</strong> Peserta
                    </span>
                  </div>
                  <Link href={`/teacher/exams/${exam.id}`}>
                    <Button size="xs" variant="outline" className="text-xs gap-1">
                      <span>Kelola Ujian</span>
                      <ArrowRight className="size-3" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
            </div>
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <TablePagination
                page={examPagination.page}
                totalPages={examPagination.totalPages}
                totalItems={examPagination.totalItems}
                perPage={examPagination.perPage}
                startItem={examPagination.startItem}
                endItem={examPagination.endItem}
                onPageChange={examPagination.setPage}
                onPerPageChange={examPagination.setPerPage}
                perPageOptions={[10, 20, 40]}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modal Buat Sesi Ujian */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="2xl"
        title="Buat Jadwal & Sesi Ujian Baru"
        description="Setelah sesi dibuat, Anda dapat menarik soal secara manual atau acak dari Bank Soal."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Kelas & Mata Pelajaran *</label>
              <select
                required
                value={form.data.class_subject_teacher_id}
                onChange={(e) => {
                  form.setData({
                    ...form.data,
                    class_subject_teacher_id: e.target.value,
                    course_topic_id: "",
                  })
                }}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              >
                <option value="">Pilih Kelas</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Kategori Ujian *</label>
              <select
                required
                value={form.data.category}
                onChange={(e) => form.setData("category", e.target.value as ExamItem["category"])}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              >
                <option value="quiz">Kuis Harian</option>
                <option value="uts">Ujian Tengah Semester (UTS)</option>
                <option value="uas">Ujian Akhir Semester (UAS)</option>
                <option value="practice">Latihan Soal</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Judul Ujian *</label>
            <input
              type="text"
              required
              placeholder="Contoh: UTS Matematika Semester Ganjil"
              value={form.data.title}
              onChange={(e) => form.setData("title", e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
          </div>

          {selectedCourse && selectedCourse.topics.length > 0 && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Tautkan ke Pertemuan Ruang Kelas (Opsional)
              </label>
              <select
                value={form.data.course_topic_id}
                onChange={(e) => form.setData("course_topic_id", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              >
                <option value="">Tidak ditautkan ke pertemuan spesifik</option>
                {selectedCourse.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Waktu Mulai *</label>
              <input
                type="datetime-local"
                required
                value={form.data.start_at}
                onChange={(e) => form.setData("start_at", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Waktu Selesai *</label>
              <input
                type="datetime-local"
                required
                value={form.data.end_at}
                onChange={(e) => form.setData("end_at", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Durasi (Menit) *</label>
              <input
                type="number"
                min={5}
                max={360}
                required
                value={form.data.duration_minutes}
                onChange={(e) => form.setData("duration_minutes", Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Petunjuk Pengerjaan (Opsional)</label>
            <textarea
              rows={3}
              placeholder="Tuliskan instruksi atau ketentuan ujian bagi siswa..."
              value={form.data.instructions}
              onChange={(e) => form.setData("instructions", e.target.value)}
              className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.data.require_token}
                onChange={(e) => form.setData("require_token", e.target.checked)}
              />
              <span>Wajibkan Token Ujian</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.data.shuffle_questions}
                onChange={(e) => form.setData("shuffle_questions", e.target.checked)}
              />
              <span>Acak Urutan Soal</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.data.shuffle_options}
                onChange={(e) => form.setData("shuffle_options", e.target.checked)}
              />
              <span>Acak Opsi Pilihan Ganda</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.data.show_result_after_submit}
                onChange={(e) => form.setData("show_result_after_submit", e.target.checked)}
              />
              <span>Tampilkan Nilai ke Siswa Setelah Selesai</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={form.processing} className="font-semibold">
              Simpan & Pilih Soal
            </Button>
          </div>
        </form>
      </Modal>
    </TeacherLayout>
  )
}
