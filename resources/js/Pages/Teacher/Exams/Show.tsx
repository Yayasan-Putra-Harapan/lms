import * as React from "react"
import { Head, Link, router, useForm } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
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
  ArrowLeft,
  Plus,
  Shuffle,
  Trash2,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  FileQuestion,
  PenLine,
} from "lucide-react"

interface ExamQuestionItem {
  id: number
  source_question_id: number | null
  type: "multiple_choice" | "true_false" | "short_answer" | "essay"
  question_text: string
  weight: number
  order: number
}

interface BankQuestionItem {
  id: number
  type: string
  difficulty: "easy" | "medium" | "hard"
  question_text: string
  default_weight: number
}

interface BankItem {
  id: number
  title: string
  subject_name: string
  level: string
  questions: BankQuestionItem[]
}

interface StudentResult {
  student_id: number
  student_name: string
  student_nis: string
  attempt_id: number | null
  status: string
  started_at: string | null
  submitted_at: string | null
  auto_score: number | null
  essay_score: number | null
  final_score: number | null
}

interface Props {
  exam: {
    id: number
    title: string
    category: "quiz" | "uts" | "uas" | "practice"
    instructions: string | null
    start_at: string
    end_at: string
    formatted_schedule: string
    duration_minutes: number
    require_token: boolean
    token: string | null
    shuffle_questions: boolean
    shuffle_options: boolean
    show_result_after_submit: boolean
    status: "draft" | "published" | "closed"
    course_topic_id: number | null
    class_name: string
    subject_name: string
  }
  examQuestions: ExamQuestionItem[]
  banks: BankItem[]
  studentResults: StudentResult[]
  topics: { id: number; title: string }[]
}

const typeLabels: Record<string, string> = {
  multiple_choice: "Pilihan Ganda",
  true_false: "Benar / Salah",
  short_answer: "Isian Singkat",
  essay: "Esai",
}

export default function TeacherExamShow({
  exam,
  examQuestions = [],
  banks = [],
  studentResults = [],
  topics = [],
}: Props) {
  const [activeTab, setActiveTab] = React.useState<"questions" | "results" | "settings">("questions")
  const [resultSearch, setResultSearch] = React.useState("")
  const [resultStatusFilter, setResultStatusFilter] = React.useState("all")

  const questionPagination = useTablePagination(examQuestions, 10)

  const filteredResults = React.useMemo(() => {
    const q = resultSearch.trim().toLowerCase()
    return studentResults.filter((res) => {
      if (resultStatusFilter !== "all" && res.status !== resultStatusFilter) return false
      if (!q) return true
      return (
        res.student_name.toLowerCase().includes(q) ||
        res.student_nis.toLowerCase().includes(q)
      )
    })
  }, [studentResults, resultSearch, resultStatusFilter])

  const resultPagination = useTablePagination(filteredResults, 10, [
    resultSearch,
    resultStatusFilter,
  ])

  // Manual Picker Modal
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [selectedBankId, setSelectedBankId] = React.useState<string>(banks[0]?.id ? String(banks[0].id) : "")
  const [selectedQuestionIds, setSelectedQuestionIds] = React.useState<number[]>([])
  const [attaching, setAttaching] = React.useState(false)

  // Random Draw Modal
  const [randomOpen, setRandomOpen] = React.useState(false)
  const randomForm = useForm({
    question_bank_id: banks[0]?.id ? String(banks[0].id) : "",
    easy_count: 5,
    medium_count: 5,
    hard_count: 0,
  })

  // Settings Form
  const settingsForm = useForm({
    course_topic_id: exam.course_topic_id ? String(exam.course_topic_id) : "",
    title: exam.title,
    category: exam.category,
    instructions: exam.instructions || "",
    start_at: exam.start_at,
    end_at: exam.end_at,
    duration_minutes: exam.duration_minutes,
    require_token: exam.require_token,
    shuffle_questions: exam.shuffle_questions,
    shuffle_options: exam.shuffle_options,
    show_result_after_submit: exam.show_result_after_submit,
    status: exam.status,
  })

  const [confirmDeleteExam, setConfirmDeleteExam] = React.useState(false)

  const selectedBank = banks.find((b) => String(b.id) === selectedBankId)
  const attachedSourceIds = new Set(examQuestions.map((eq) => eq.source_question_id).filter(Boolean))

  const handleAttachManual = (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedQuestionIds.length === 0) return
    setAttaching(true)
    router.post(
      `/teacher/exams/${exam.id}/questions/attach`,
      { question_ids: selectedQuestionIds },
      {
        preserveScroll: true,
        onFinish: () => setAttaching(false),
        onSuccess: () => {
          setPickerOpen(false)
          setSelectedQuestionIds([])
        },
      }
    )
  }

  const handleDrawRandom = (e: React.FormEvent) => {
    e.preventDefault()
    randomForm.post(`/teacher/exams/${exam.id}/questions/random`, {
      preserveScroll: true,
      onSuccess: () => setRandomOpen(false),
    })
  }

  const handleDetachQuestion = (eqId: number) => {
    router.delete(`/teacher/exams/questions/${eqId}`, { preserveScroll: true })
  }

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault()
    settingsForm.put(`/teacher/exams/${exam.id}`, { preserveScroll: true })
  }

  const handlePublishQuick = () => {
    router.put(
      `/teacher/exams/${exam.id}`,
      { ...settingsForm.data, status: exam.status === "published" ? "closed" : "published" },
      { preserveScroll: true }
    )
  }

  return (
    <TeacherLayout
      title={exam.title}
      subtitle={`${exam.class_name} • ${exam.subject_name} • ${exam.formatted_schedule}`}
    >
      <Head title={`Ujian: ${exam.title}`} />

      <div className="space-y-5">
        {/* Minimalist Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/teacher/exams">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Semua Sesi Ujian</span>
            </Button>
          </Link>

          <div className="flex items-center gap-2 flex-wrap">
            {exam.require_token && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-border text-xs">
                <KeyRound className="size-3.5 text-primary" />
                <span className="text-muted-foreground">Token:</span>
                <strong className="font-mono text-foreground">{exam.token}</strong>
                <button
                  type="button"
                  onClick={() => router.post(`/teacher/exams/${exam.id}/token`)}
                  className="text-muted-foreground hover:text-foreground ml-1 cursor-pointer"
                  title="Buat ulang token"
                >
                  <RefreshCw className="size-3" />
                </button>
              </div>
            )}

            <Button
              size="sm"
              variant={exam.status === "published" ? "outline" : "default"}
              onClick={handlePublishQuick}
              className="gap-1.5 text-xs font-semibold"
            >
              <CheckCircle2 className="size-3.5" />
              <span>
                {exam.status === "published" ? "Tutup Ujian" : "Publikasikan Ujian"}
              </span>
            </Button>
          </div>
        </div>

        {/* Underline Tabs */}
        <div className="flex items-center gap-6 border-b border-border">
          <button
            type="button"
            onClick={() => setActiveTab("questions")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
              activeTab === "questions"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Daftar Soal ({examQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("results")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
              activeTab === "results"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Hasil & Nilai Siswa ({studentResults.filter((s) => s.attempt_id).length}/{studentResults.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
              activeTab === "settings"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Pengaturan Ujian
          </button>
        </div>

        {/* Tab 1: Daftar Soal */}
        {activeTab === "questions" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Soal yang ditambahkan di sini adalah <strong>snapshot</strong> dari Bank Soal sehingga nilai ujian tetap aman jika Bank Soal diubah.
              </p>
              <div className="flex items-center gap-2">
                <Button size="xs" variant="outline" onClick={() => setRandomOpen(true)} className="gap-1.5 text-xs bg-card">
                  <Shuffle className="size-3.5" />
                  <span>Tarik Acak</span>
                </Button>
                <Button size="xs" onClick={() => setPickerOpen(true)} className="gap-1.5 text-xs font-semibold">
                  <Plus className="size-3.5" />
                  <span>Pilih dari Bank Soal</span>
                </Button>
              </div>
            </div>

            {examQuestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
                <FileQuestion className="size-10 mx-auto text-muted-foreground/50 mb-3" />
                <h3 className="text-sm font-semibold text-foreground">Belum Ada Soal di Ujian Ini</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4">
                  Pilih soal secara manual atau tarik acak dari Bank Soal Anda sebelum mempublikasikan ujian.
                </p>
                <div className="flex justify-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setRandomOpen(true)} className="gap-1.5 text-xs">
                    <Shuffle className="size-3.5" />
                    <span>Tarik Acak</span>
                  </Button>
                  <Button size="sm" onClick={() => setPickerOpen(true)} className="gap-1.5 text-xs font-semibold">
                    <Plus className="size-3.5" />
                    <span>Pilih Soal</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="divide-y divide-border/60">
                  {questionPagination.paginatedItems.map((eq, idx) => (
                    <div key={eq.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-muted-foreground">
                            #{questionPagination.startItem + idx}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {typeLabels[eq.type] || eq.type}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px]">
                            Bobot: {eq.weight}
                          </Badge>
                        </div>
                        <p className="text-xs text-foreground whitespace-pre-line leading-relaxed">
                          {eq.question_text}
                        </p>
                      </div>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => handleDetachQuestion(eq.id)}
                        className="size-7 p-0 text-muted-foreground hover:text-destructive shrink-0"
                        title="Keluarkan dari ujian"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
                <TablePagination
                  page={questionPagination.page}
                  totalPages={questionPagination.totalPages}
                  totalItems={questionPagination.totalItems}
                  perPage={questionPagination.perPage}
                  startItem={questionPagination.startItem}
                  endItem={questionPagination.endItem}
                  onPageChange={questionPagination.setPage}
                  onPerPageChange={questionPagination.setPerPage}
                />
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Hasil Siswa */}
        {activeTab === "results" && (
          <div className="rounded-xl border border-border bg-card">
            <div className="px-4 py-3 border-b border-border bg-muted/10 rounded-t-xl">
              <TableToolbar
                searchValue={resultSearch}
                onSearchChange={setResultSearch}
                searchPlaceholder="Cari nama atau NISN siswa..."
                filters={[
                  {
                    key: "status",
                    label: "Status Pengerjaan",
                    value: resultStatusFilter,
                    onChange: setResultStatusFilter,
                    options: [
                      { value: "all", label: "Semua Status" },
                      { value: "graded", label: "Selesai Dinilai" },
                      { value: "needs_essay_grading", label: "Menunggu Koreksi Esai" },
                      { value: "in_progress", label: "Sedang Mengerjakan" },
                      { value: "not_started", label: "Belum Mengerjakan" },
                    ],
                  },
                ]}
                onResetFilters={() => setResultStatusFilter("all")}
              />
            </div>
            <div className="overflow-x-auto">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Nama Siswa</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Waktu Kumpul</TableHead>
                  <TableHead className="text-center">Nilai Akhir</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resultPagination.paginatedItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                      Tidak ada peserta ujian yang cocok dengan pencarian atau filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  resultPagination.paginatedItems.map((res, idx) => (
                  <TableRow key={res.student_id}>
                    <TableCell className="text-center text-xs text-muted-foreground font-mono">
                      {resultPagination.startItem + idx}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-semibold text-foreground">{res.student_name}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">NISN: {res.student_nis}</div>
                    </TableCell>
                    <TableCell>
                      {res.status === "graded" && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Selesai Dinilai
                        </span>
                      )}
                      {res.status === "needs_essay_grading" && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          Menunggu Koreksi Esai
                        </span>
                      )}
                      {res.status === "in_progress" && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                          Sedang Mengerjakan
                        </span>
                      )}
                      {res.status === "not_started" && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                          Belum Mengerjakan
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {res.submitted_at || "-"}
                    </TableCell>
                    <TableCell className="text-center">
                      {res.final_score !== null ? (
                        <span className="inline-block px-2.5 py-1 rounded-md bg-primary/10 text-primary font-bold text-xs">
                          {res.final_score}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {examQuestions.some((q) => q.type === "essay") &&
                      res.attempt_id &&
                      (res.status === "needs_essay_grading" || res.status === "graded") ? (
                        <Link href={`/teacher/essay-grading/${exam.id}?attempt_id=${res.attempt_id}`}>
                          <Button
                            size="xs"
                            variant={res.status === "needs_essay_grading" ? "default" : "outline"}
                            className="gap-1.5 text-xs"
                          >
                            <PenLine className="size-3" />
                            <span>
                              {res.status === "needs_essay_grading" ? "Koreksi Esai" : "Lihat Koreksi"}
                            </span>
                          </Button>
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                  ))
                )}
              </TableBody>
              </Table>
            </div>
            <TablePagination
              page={resultPagination.page}
              totalPages={resultPagination.totalPages}
              totalItems={resultPagination.totalItems}
              perPage={resultPagination.perPage}
              startItem={resultPagination.startItem}
              endItem={resultPagination.endItem}
              onPageChange={resultPagination.setPage}
              onPerPageChange={resultPagination.setPerPage}
            />
          </div>
        )}

        {/* Tab 3: Pengaturan Ujian */}
        {activeTab === "settings" && (
          <form onSubmit={handleSaveSettings} className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Judul Ujian *</label>
                <input
                  type="text"
                  required
                  value={settingsForm.data.title}
                  onChange={(e) => settingsForm.setData("title", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Status Publikasi</label>
                <select
                  value={settingsForm.data.status}
                  onChange={(e) => settingsForm.setData("status", e.target.value as any)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                >
                  <option value="draft">Draf (Belum tampil di siswa)</option>
                  <option value="published">Dipublikasikan (Aktif sesuai jadwal)</option>
                  <option value="closed">Ditutup</option>
                </select>
              </div>
            </div>

            {topics.length > 0 && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Pertemuan Terkait (Opsional)</label>
                <select
                  value={settingsForm.data.course_topic_id}
                  onChange={(e) => settingsForm.setData("course_topic_id", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                >
                  <option value="">Tidak ditautkan</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Waktu Mulai</label>
                <input
                  type="datetime-local"
                  required
                  value={settingsForm.data.start_at}
                  onChange={(e) => settingsForm.setData("start_at", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Waktu Selesai</label>
                <input
                  type="datetime-local"
                  required
                  value={settingsForm.data.end_at}
                  onChange={(e) => settingsForm.setData("end_at", e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Durasi (Menit)</label>
                <input
                  type="number"
                  min={5}
                  max={360}
                  required
                  value={settingsForm.data.duration_minutes}
                  onChange={(e) => settingsForm.setData("duration_minutes", Number(e.target.value))}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.data.require_token}
                  onChange={(e) => settingsForm.setData("require_token", e.target.checked)}
                />
                <span>Wajibkan Token Ujian</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.data.shuffle_questions}
                  onChange={(e) => settingsForm.setData("shuffle_questions", e.target.checked)}
                />
                <span>Acak Urutan Soal</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.data.shuffle_options}
                  onChange={(e) => settingsForm.setData("shuffle_options", e.target.checked)}
                />
                <span>Acak Opsi Pilihan Ganda</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.data.show_result_after_submit}
                  onChange={(e) => settingsForm.setData("show_result_after_submit", e.target.checked)}
                />
                <span>Tampilkan Nilai ke Siswa Setelah Selesai</span>
              </label>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border">
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => setConfirmDeleteExam(true)}
              >
                Hapus Sesi Ujian
              </Button>
              <Button type="submit" size="sm" loading={settingsForm.processing} className="font-semibold">
                Simpan Pengaturan
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Modal Pilih Soal Manual */}
      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        maxWidth="3xl"
        title="Pilih Soal dari Bank Soal"
        description="Centang butir soal yang ingin dimasukkan ke sesi ujian ini."
      >
        <form onSubmit={handleAttachManual} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Sumber Paket Bank Soal</label>
            <select
              value={selectedBankId}
              onChange={(e) => {
                setSelectedBankId(e.target.value)
                setSelectedQuestionIds([])
              }}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.subject_name} • {b.questions.length} Soal)
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-72 overflow-y-auto border border-border rounded-lg divide-y divide-border/60">
            {!selectedBank || selectedBank.questions.length === 0 ? (
              <p className="p-4 text-xs text-muted-foreground text-center">
                Belum ada soal di Bank Soal ini.
              </p>
            ) : (
              selectedBank.questions.map((q) => {
                const alreadyAdded = attachedSourceIds.has(q.id)
                const checked = selectedQuestionIds.includes(q.id)
                return (
                  <label
                    key={q.id}
                    className={`flex items-start gap-3 p-3 text-xs cursor-pointer hover:bg-muted/30 ${
                      alreadyAdded ? "opacity-50 cursor-not-allowed" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={alreadyAdded}
                      checked={alreadyAdded || checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedQuestionIds([...selectedQuestionIds, q.id])
                        } else {
                          setSelectedQuestionIds(selectedQuestionIds.filter((id) => id !== q.id))
                        }
                      }}
                      className="mt-0.5"
                    />
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">
                          {typeLabels[q.type] || q.type}
                        </Badge>
                        {alreadyAdded && (
                          <span className="text-[10px] text-emerald-600 font-medium">Sudah ditambahkan</span>
                        )}
                      </div>
                      <p className="text-foreground line-clamp-2">{q.question_text}</p>
                    </div>
                  </label>
                )
              })
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={attaching}
              disabled={selectedQuestionIds.length === 0}
              className="font-semibold"
            >
              Tambahkan ({selectedQuestionIds.length}) Soal
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Tarik Acak Soal */}
      <Modal
        open={randomOpen}
        onClose={() => setRandomOpen(false)}
        maxWidth="lg"
        title="Tarik Soal Secara Acak"
        description="Tentukan jumlah soal per tingkat kesulitan yang ingin ditarik otomatis dari Bank Soal."
      >
        <form onSubmit={handleDrawRandom} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Sumber Bank Soal *</label>
            <select
              required
              value={randomForm.data.question_bank_id}
              onChange={(e) => randomForm.setData("question_bank_id", e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.questions.length} Soal)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Soal Mudah</label>
              <input
                type="number"
                min={0}
                value={randomForm.data.easy_count}
                onChange={(e) => randomForm.setData("easy_count", Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Soal Sedang</label>
              <input
                type="number"
                min={0}
                value={randomForm.data.medium_count}
                onChange={(e) => randomForm.setData("medium_count", Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Soal Sulit</label>
              <input
                type="number"
                min={0}
                value={randomForm.data.hard_count}
                onChange={(e) => randomForm.setData("hard_count", Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setRandomOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={randomForm.processing} className="font-semibold">
              Tarik Soal Sekarang
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={confirmDeleteExam}
        onClose={() => setConfirmDeleteExam(false)}
        onConfirm={() => router.delete(`/teacher/exams/${exam.id}`)}
        title="Hapus Sesi Ujian"
        message={`Apakah Anda yakin ingin menghapus ujian "${exam.title}"? Seluruh data pengerjaan dan nilai siswa di ujian ini akan terhapus.`}
        confirmText="Hapus Ujian"
        variant="danger"
      />
    </TeacherLayout>
  )
}
