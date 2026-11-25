import * as React from "react"
import { Head, router } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
import { Calendar, ChevronLeft, ChevronRight, Clock, FileQuestion, KeyRound, PlayCircle, Search } from "lucide-react"

interface StudentExamItem {
  id: number
  title: string
  category: string
  subject_name: string
  teacher_name: string
  formatted_schedule: string
  duration_minutes: number
  questions_count: number
  require_token: boolean
  is_open: boolean
  is_upcoming: boolean
  attempt_status: "not_started" | "in_progress" | "needs_essay_grading" | "graded"
  final_score: number | null
  show_result_after_submit: boolean
}

const categoryLabels: Record<string, string> = {
  quiz: "Kuis",
  uts: "UTS",
  uas: "UAS",
  practice: "Latihan",
}

export default function StudentExamsIndex({ exams = [] }: { exams: StudentExamItem[] }) {
  const [search, setSearch] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all")
  const [page, setPage] = React.useState(1)
  const perPage = 8
  const [selectedExam, setSelectedExam] = React.useState<StudentExamItem | null>(null)
  const [tokenInput, setTokenInput] = React.useState("")
  const [starting, setStarting] = React.useState(false)

  const filteredExams = exams.filter((e) => {
    if (categoryFilter !== "all" && e.category !== categoryFilter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      return e.title.toLowerCase().includes(q) || e.subject_name.toLowerCase().includes(q)
    }
    return true
  })

  React.useEffect(() => {
    setPage(1)
  }, [search, categoryFilter])

  const totalPages = Math.max(1, Math.ceil(filteredExams.length / perPage))
  const paginatedExams = filteredExams.slice((page - 1) * perPage, page * perPage)

  const handleOpenStart = (exam: StudentExamItem) => {
    if (exam.attempt_status === "in_progress") {
      router.post(`/student/cbt/${exam.id}/start`)
      return
    }
    setSelectedExam(exam)
    setTokenInput("")
  }

  const handleConfirmStart = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedExam) return
    setStarting(true)
    router.post(
      `/student/cbt/${selectedExam.id}/start`,
      { token: tokenInput },
      {
        onFinish: () => setStarting(false),
      }
    )
  }

  return (
    <StudentLayout
      title="Ujian dan Latihan"
      subtitle="Daftar kuis, latihan, UTS, dan UAS yang dijadwalkan untuk kelas Anda."
    >
      <Head title="Ujian dan Latihan" />

      <div className="space-y-5">
        {exams.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Cari judul ujian atau mata pelajaran..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-input bg-card"
              />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { key: "all", label: "Semua" },
                { key: "quiz", label: "Kuis" },
                { key: "uts", label: "UTS" },
                { key: "uas", label: "UAS" },
                { key: "practice", label: "Latihan" },
              ].map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategoryFilter(cat.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    categoryFilter === cat.key
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        )}

      {paginatedExams.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <FileQuestion className="size-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-sm font-semibold text-foreground">Belum Ada Jadwal Ujian</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
            Saat ini belum ada kuis atau ujian yang sesuai dengan filter Anda.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paginatedExams.map((exam) => (
            <div
              key={exam.id}
              className="rounded-xl border border-border bg-card p-4 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    {categoryLabels[exam.category] || exam.category}
                  </Badge>
                  {exam.attempt_status === "graded" && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Selesai{exam.final_score !== null ? ` • Nilai: ${exam.final_score}` : ""}
                    </span>
                  )}
                  {exam.attempt_status === "needs_essay_grading" && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      Menunggu Koreksi Esai
                    </span>
                  )}
                  {exam.attempt_status === "in_progress" && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                      Sedang Berlangsung
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-foreground">{exam.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {exam.subject_name} • {exam.teacher_name}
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
                  <span className="inline-flex items-center gap-1">
                    <FileQuestion className="size-3" />
                    {exam.questions_count} Soal
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                {exam.require_token ? (
                  <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                    <KeyRound className="size-3" /> Memerlukan Token
                  </span>
                ) : (
                  <span className="text-[11px] text-muted-foreground">Akses Langsung</span>
                )}

                {exam.attempt_status === "not_started" && exam.is_open && (
                  <Button size="xs" onClick={() => handleOpenStart(exam)} className="gap-1.5 text-xs font-semibold">
                    <PlayCircle className="size-3.5" />
                    <span>Mulai Ujian</span>
                  </Button>
                )}
                {exam.attempt_status === "in_progress" && (
                  <Button size="xs" onClick={() => handleOpenStart(exam)} className="gap-1.5 text-xs font-semibold">
                    <PlayCircle className="size-3.5" />
                    <span>Lanjutkan Ujian</span>
                  </Button>
                )}
                {exam.attempt_status === "not_started" && exam.is_upcoming && (
                  <span className="text-xs text-muted-foreground italic">Belum Dibuka</span>
                )}
                {exam.attempt_status === "not_started" && !exam.is_open && !exam.is_upcoming && (
                  <span className="text-xs text-rose-600 font-medium">Waktu Berakhir</span>
                )}
              </div>
            </div>
          ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
              <span>
                Halaman <strong className="text-foreground">{page}</strong> dari {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
      </div>

      {/* Modal Konfirmasi & Token Masuk Ujian */}
      <Modal
        open={!!selectedExam}
        onClose={() => setSelectedExam(null)}
        maxWidth="md"
        title={`Mulai Ujian: ${selectedExam?.title}`}
        description="Pastikan koneksi internet stabil sebelum menekan tombol Mulai."
      >
        <form onSubmit={handleConfirmStart} className="space-y-4">
          <div className="p-3 rounded-lg bg-muted/40 border border-border text-xs space-y-1 text-muted-foreground">
            <div>
              • Durasi Pengerjaan: <strong className="text-foreground">{selectedExam?.duration_minutes} Menit</strong>
            </div>
            <div>
              • Jumlah Soal: <strong className="text-foreground">{selectedExam?.questions_count} Butir</strong>
            </div>
            <div>• Waktu berjalan otomatis sejak Anda menekan tombol Mulai.</div>
          </div>

          {selectedExam?.require_token && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Masukkan Token Ujian *</label>
              <input
                type="text"
                required
                placeholder="Contoh: A1B2C3"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                className="w-full text-sm font-mono tracking-widest uppercase px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setSelectedExam(null)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={starting} className="font-semibold">
              Mulai Mengerjakan
            </Button>
          </div>
        </form>
      </Modal>
    </StudentLayout>
  )
}
