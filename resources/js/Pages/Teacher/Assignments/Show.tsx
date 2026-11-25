import * as React from "react"
import { Head, Link, router, useForm } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"
import {
  ArrowLeft,
  Calendar,
  Clock,
  FileText,
  Download,
  CheckCircle2,
  Clock3,
  AlertCircle,
  UserCheck,
  Search,
  Edit3,
  ExternalLink,
  Paperclip,
} from "lucide-react"

interface AssignmentData {
  id: number
  title: string
  instructions: string | null
  due_date: string | null
  max_score: number
  file_path: string | null
  allow_late_submission: boolean
  course: {
    id: number
    class_name: string
    subject_name: string
    academic_year: string
  }
  topic: {
    id: number
    title: string
    order?: number
  }
}

interface StatsData {
  total_students: number
  submitted_count: number
  graded_count: number
  pending_grading_count: number
}

interface TopicNav {
  id: number
  title: string
  order: number
  assignments?: {
    id: number
    title: string
  }[]
}

interface SubmissionItem {
  id: number | null
  student_id: number
  student_name: string
  student_nis: string
  submitted_at: string | null
  is_late: boolean
  status: "graded" | "submitted" | "not_submitted"
  score: number | null
  feedback: string | null
  graded_at: string | null
  file_path: string | null
  text_content: string | null
}

interface Props {
  assignment: AssignmentData
  stats: StatsData
  submissions: SubmissionItem[]
  topics?: TopicNav[]
}

export default function AssignmentShow({ assignment, stats, submissions, topics = [] }: Props) {
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | "submitted" | "graded" | "not_submitted">("all")

  // Grading Modal State
  const [selectedSubmission, setSelectedSubmission] = React.useState<SubmissionItem | null>(null)
  const [isGradeModalOpen, setIsGradeModalOpen] = React.useState(false)

  const { data, setData, post, processing, reset, errors } = useForm({
    score: "" as string | number,
    feedback: "",
  })

  const openGradeModal = (submission: SubmissionItem) => {
    setSelectedSubmission(submission)
    setData({
      score: submission.score !== null ? submission.score : "",
      feedback: submission.feedback || "",
    })
    setIsGradeModalOpen(true)
  }

  const handleGradeSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSubmission || !selectedSubmission.id) return

    post(`/teacher/submissions/${selectedSubmission.id}/grade`, {
      preserveScroll: true,
      onSuccess: () => {
        setIsGradeModalOpen(false)
        reset()
        setSelectedSubmission(null)
      },
    })
  }

  // Filter submissions
  const filteredSubmissions = (submissions || []).filter((item) => {
    const studentName = (item.student_name || "").toLowerCase()
    const studentNis = (item.student_nis || "").toLowerCase()
    const query = (search || "").toLowerCase()

    const matchesSearch = studentName.includes(query) || studentNis.includes(query)

    if (!matchesSearch) return false

    if (statusFilter === "all") return true
    if (statusFilter === "submitted") return item.status === "submitted"
    if (statusFilter === "graded") return item.status === "graded"
    if (statusFilter === "not_submitted") return item.status === "not_submitted"

    return true
  })

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "-"
    return new Date(dateStr).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <TeacherLayout
      title={`Penugasan: ${assignment.title}`}
      subtitle={`${assignment.course.class_name} • ${assignment.course.subject_name} • ${assignment.topic.title}`}
    >
      <Head title={`Penugasan: ${assignment.title}`} />

      <div className="space-y-5">
        {/* Minimalist Navigation Bar: Back Button + Quick Switcher */}
        <div className="flex items-center justify-between gap-3">
          <Link href={`/teacher/learning/${assignment.course.id}#topic-${assignment.topic.id}`}>
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Kembali ke Pertemuan</span>
            </Button>
          </Link>

          {topics && topics.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground hidden sm:inline">Pindah ke:</span>
              <select
                aria-label="Pilih pertemuan atau tugas lain"
                value={`asg-${assignment.id}`}
                onChange={(e) => {
                  const val = e.target.value
                  if (val.startsWith("asg-")) {
                    const asgId = val.replace("asg-", "")
                    router.visit(`/teacher/assignments/${asgId}`)
                  } else if (val.startsWith("topic-")) {
                    const topId = val.replace("topic-", "")
                    router.visit(`/teacher/learning/${assignment.course.id}#topic-${topId}`)
                  }
                }}
                className="h-8 text-xs rounded-lg border border-input bg-card px-2.5 py-1 text-foreground focus:ring-1 focus:ring-primary focus:outline-hidden cursor-pointer max-w-[200px] sm:max-w-[260px] truncate"
              >
                <optgroup label="Tugas / Soal di Kelas Ini">
                  {topics.flatMap((t) => t.assignments || []).map((asg) => (
                    <option key={`asg-${asg.id}`} value={`asg-${asg.id}`}>
                      {asg.title} {asg.id === assignment.id ? "(Aktif)" : ""}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Sesi Pertemuan">
                  {topics.map((t) => (
                    <option key={`top-${t.id}`} value={`topic-${t.id}`}>
                      {t.title}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          )}
        </div>
        {/* Assignment Details Overview Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-2xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs pb-4 border-b border-border/60">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-muted-foreground font-medium">Tenggat Waktu</p>
                <p className="font-semibold text-foreground mt-0.5">
                  {formatDate(assignment.due_date)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-muted-foreground font-medium">Nilai Maksimal</p>
                <p className="font-semibold text-foreground mt-0.5">{assignment.max_score} Poin</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600">
                <Clock3 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-muted-foreground font-medium">Keterlambatan</p>
                <p className="font-semibold text-foreground mt-0.5">
                  {assignment.allow_late_submission ? "Diizinkan" : "Tolak Setelah Deadline"}
                </p>
              </div>
            </div>
            {assignment.file_path && (
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600">
                  <Paperclip className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Lampiran Soal</p>
                  <a
                    href={`/storage/${assignment.file_path}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary hover:underline inline-flex items-center gap-1 mt-0.5"
                  >
                    Unduh Soal <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {assignment.instructions && (
            <div className="mt-4 pt-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Instruksi / Petunjuk Pengerjaan:
              </p>
              <div className="text-xs text-foreground bg-muted/40 p-3 rounded-lg border border-border whitespace-pre-line leading-relaxed">
                {assignment.instructions}
              </div>
            </div>
          )}
        </div>

        {/* Submissions Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-border bg-card p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Siswa</p>
              <p className="text-2xl font-bold text-foreground mt-1">{stats.total_students}</p>
            </div>
            <div className="p-3 bg-muted rounded-xl text-muted-foreground">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-sky-600">Sudah Mengumpulkan</p>
              <p className="text-2xl font-bold text-foreground mt-1">{stats.submitted_count}</p>
            </div>
            <div className="p-3 bg-sky-500/10 rounded-xl text-sky-600">
              <FileText className="w-5 h-5" />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-amber-600">Perlu Dinilai</p>
              <p className="text-2xl font-bold text-foreground mt-1">{stats.pending_grading_count}</p>
            </div>
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-600">
              <Clock3 className="w-5 h-5" />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-600">Sudah Dinilai</p>
              <p className="text-2xl font-bold text-foreground mt-1">{stats.graded_count}</p>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Submissions Table & Filter Controls */}
        <div className="rounded-xl border border-border bg-card shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Daftar Pengumpulan Tugas Siswa
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Periksa lembar jawaban, berikan umpan balik, dan masukkan nilai siswa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Cari nama atau NIS..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-muted/40 border border-border rounded-lg focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={`text-xs px-2.5 py-1 rounded-md transition-colors ${
                    statusFilter === "all" ? "bg-card text-foreground font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Semua ({submissions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("submitted")}
                  className={`text-xs px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                    statusFilter === "submitted" ? "bg-card text-amber-700 font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Perlu Dinilai ({submissions.filter(s => s.status === 'submitted').length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("graded")}
                  className={`text-xs px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                    statusFilter === "graded" ? "bg-card text-emerald-700 font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Sudah Dinilai ({submissions.filter(s => s.status === 'graded').length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("not_submitted")}
                  className={`text-xs px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                    statusFilter === "not_submitted" ? "bg-card text-slate-700 font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  Belum Mengumpulkan ({submissions.filter(s => s.status === 'not_submitted').length})
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Nama Siswa</TableHead>
                  <TableHead>Waktu Dikumpulkan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Berkas / Catatan</TableHead>
                  <TableHead className="text-center">Nilai</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSubmissions.length > 0 ? (
                  filteredSubmissions.map((sub, idx) => (
                    <TableRow key={sub.student_id}>
                      <TableCell className="text-center text-muted-foreground font-medium">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-foreground">{sub.student_name}</p>
                        <p className="text-muted-foreground font-mono text-[11px]">{sub.student_nis}</p>
                      </TableCell>
                      <TableCell>
                        {sub.submitted_at ? (
                          <div>
                            <p className="text-foreground font-medium text-xs">
                              {formatDate(sub.submitted_at)}
                            </p>
                            {sub.is_late && (
                              <span className="inline-flex items-center text-[10px] font-semibold text-amber-600 mt-0.5">
                                <Clock3 className="w-3 h-3 mr-0.5" /> Terlambat
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic text-xs">Belum mengumpulkan</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {sub.status === "graded" && (
                          <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Sudah Dinilai
                          </span>
                        )}
                        {sub.status === "submitted" && (
                          <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-300">
                            Perlu Dinilai
                          </span>
                        )}
                        {sub.status === "not_submitted" && (
                          <span className="inline-block px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200">
                            Belum Mengumpulkan
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1 max-w-xs">
                          {sub.file_path && (
                            <a
                              href={`/storage/${sub.file_path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center text-xs text-primary hover:underline font-medium"
                            >
                              <Download className="w-3.5 h-3.5 mr-1" /> Unduh Berkas
                            </a>
                          )}
                          {sub.text_content && (
                            <p className="text-muted-foreground text-[11px] truncate" title={sub.text_content}>
                              {sub.text_content}
                            </p>
                          )}
                          {!sub.file_path && !sub.text_content && (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {sub.score !== null ? (
                          <span className="inline-block px-2.5 py-1 rounded-md bg-primary/10 text-primary font-bold text-xs">
                            {sub.score} / {assignment.max_score}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/60 font-bold">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {sub.id ? (
                          <Button
                            size="xs"
                            variant={sub.status === "graded" ? "outline" : "default"}
                            className="gap-1 text-xs"
                            onClick={() => openGradeModal(sub)}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{sub.status === "graded" ? "Ubah Nilai" : "Beri Nilai"}</span>
                          </Button>
                        ) : (
                          <span className="text-muted-foreground/40 text-xs">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground text-xs">
                      Tidak ada data siswa atau pengumpulan tugas yang sesuai.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Modal Beri Nilai / Grading */}
      <Modal
        open={isGradeModalOpen}
        onClose={() => setIsGradeModalOpen(false)}
        maxWidth="lg"
        title="Penilaian Tugas Siswa"
      >
        {selectedSubmission && (
          <form onSubmit={handleGradeSubmit} className="space-y-4 pt-1">
            <div className="bg-muted/40 p-3 rounded-lg border border-border space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Siswa:</span>
                <span className="font-semibold text-foreground">
                  {selectedSubmission.student_name} ({selectedSubmission.student_nis})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Waktu Dikumpulkan:</span>
                <span className="font-medium text-foreground">
                  {formatDate(selectedSubmission.submitted_at)}
                </span>
              </div>
            </div>

            {/* Highlighted Jawaban Siswa */}
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-3">
              <p className="text-xs font-bold text-primary uppercase tracking-wider">
                Jawaban Siswa
              </p>

              {selectedSubmission.file_path && (
                <a
                  href={`/teacher/assignments/${assignment.id}/submissions/${selectedSubmission.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-primary/20 bg-card hover:border-primary/50 transition-colors group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <FileText className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                        Berkas Jawaban Siswa
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Klik untuk membuka atau mengunduh berkas yang dikumpulkan
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="size-4 text-primary shrink-0" />
                </a>
              )}

              {selectedSubmission.text_content && (
                <div className="bg-card p-3.5 rounded-lg border border-border text-sm text-foreground whitespace-pre-line leading-relaxed">
                  {selectedSubmission.text_content}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Nilai Siswa (Maks. {assignment.max_score}) *
              </label>
              <input
                type="number"
                min="0"
                max={assignment.max_score}
                step="0.5"
                placeholder={`0 - ${assignment.max_score}`}
                value={data.score}
                onChange={(e) => setData("score", e.target.value)}
                required
                className="w-full text-sm font-semibold rounded-lg border border-border bg-card px-3 py-2 text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
              {errors.score && <p className="text-xs text-destructive mt-1">{errors.score}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Catatan / Umpan Balik Guru (Opsional)
              </label>
              <textarea
                placeholder="Tuliskan catatan apresiasi, koreksi pengerjaan, atau masukan untuk siswa..."
                rows={3}
                value={data.feedback}
                onChange={(e) => setData("feedback", e.target.value)}
                className="w-full text-xs rounded-lg border border-border bg-card px-3 py-2 text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary resize-none"
              />
              {errors.feedback && <p className="text-xs text-destructive mt-1">{errors.feedback}</p>}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsGradeModalOpen(false)}
                disabled={processing}
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={processing}
                className="font-semibold"
              >
                Simpan Nilai
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </TeacherLayout>
  )
}
