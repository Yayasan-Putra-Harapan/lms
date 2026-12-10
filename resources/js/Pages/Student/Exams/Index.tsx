import * as React from "react"
import { Head, router } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import { Calendar, Clock, FileQuestion, KeyRound, PlayCircle } from "lucide-react"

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
  const [statusFilter, setStatusFilter] = React.useState<string>("all")
  const [selectedExam, setSelectedExam] = React.useState<StudentExamItem | null>(null)
  const [tokenInput, setTokenInput] = React.useState("")
  const [starting, setStarting] = React.useState(false)

  const filteredExams = React.useMemo(() => {
    return exams.filter((e) => {
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false
      if (statusFilter !== "all" && e.attempt_status !== statusFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return (
          e.title.toLowerCase().includes(q) ||
          e.subject_name.toLowerCase().includes(q) ||
          e.teacher_name.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [exams, search, categoryFilter, statusFilter])

  const examPagination = useTablePagination(filteredExams, 10, [
    search,
    categoryFilter,
    statusFilter,
  ])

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
          <TableToolbar
            align="right"
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Cari judul ujian, mata pelajaran, atau guru..."
            filters={[
              {
                key: "category",
                label: "Kategori",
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
                label: "Status Pengerjaan",
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { value: "all", label: "Semua Status" },
                  { value: "not_started", label: "Belum Dikerjakan" },
                  { value: "in_progress", label: "Sedang Dikerjakan" },
                  { value: "needs_essay_grading", label: "Menunggu Koreksi" },
                  { value: "graded", label: "Sudah Dinilai" },
                ],
              },
            ]}
            onResetFilters={() => {
              setCategoryFilter("all")
              setStatusFilter("all")
            }}
          />
        )}

      {examPagination.paginatedItems.length === 0 ? (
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
            {examPagination.paginatedItems.map((exam) => (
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
