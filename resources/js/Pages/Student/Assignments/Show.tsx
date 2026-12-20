import * as React from "react"
import { Head, Link, useForm } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"
import { ArrowLeft, Calendar, CheckCircle2, Clock, Download, FileText, Upload } from "lucide-react"

interface Props {
  assignment: {
    id: number
    title: string
    instructions: string | null
    formatted_due_date: string
    is_past_due: boolean
    allow_late_submission: boolean
    max_score: number
    file_url: string | null
    file_name: string | null
    course_id: number
    subject_name: string
    teacher_name: string
    topic_title: string
  }
  submission: {
    id: number
    file_url: string | null
    file_name: string | null
    student_notes: string | null
    formatted_submitted_at: string | null
    status: "submitted" | "late" | "graded"
    score: number | null
    feedback: string | null
    formatted_graded_at: string | null
  } | null
  canSubmit: boolean
}

export default function StudentAssignmentShow({ assignment, submission, canSubmit }: Props) {
  const [submitMode, setSubmitMode] = React.useState<"text" | "file">(
    submission?.file_url && !submission?.student_notes ? "file" : "text"
  )

  const form = useForm({
    student_notes: submission?.student_notes || "",
    file: null as File | null,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    form.post(`/student/assignments/${assignment.id}/submit`, {
      forceFormData: true,
      preserveScroll: true,
    })
  }

  return (
    <StudentLayout
      title={assignment.title}
      subtitle={`${assignment.subject_name} • ${assignment.topic_title}`}
    >
      <Head title={`Tugas: ${assignment.title}`} />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/student/courses/${assignment.course_id}`}>
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Kembali ke Mata Pelajaran</span>
            </Button>
          </Link>

          {submission ? (
            <Badge
              variant={submission.status === "late" ? "warning" : "success"}
              className="gap-1.5 px-3 py-1 text-xs"
            >
              <CheckCircle2 className="size-3.5" />
              <span>
                {submission.status === "graded"
                  ? "Sudah Dinilai"
                  : submission.status === "late"
                    ? "Sudah Dikumpulkan (Terlambat)"
                    : "Sudah Dikumpulkan"}
              </span>
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs">
              <Clock className="size-3.5" />
              <span>Belum Dikumpulkan</span>
            </Badge>
          )}
        </div>

        {/* Assignment Details Card */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="size-3.5" />
              Tenggat: <strong className="text-foreground">{assignment.formatted_due_date}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-3.5" />
              Nilai Maksimal: <strong className="text-foreground">{assignment.max_score}</strong>
            </span>
          </div>

          {assignment.instructions && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Instruksi Pengerjaan
              </h3>
              <div className="text-xs text-foreground bg-muted/30 p-3.5 rounded-lg border border-border whitespace-pre-line leading-relaxed">
                {assignment.instructions}
              </div>
            </div>
          )}

          {assignment.file_url && (
            <div className="space-y-3">
              {/\.(jpe?g|png|gif|webp|svg)$/i.test(assignment.file_name || "") && (
                <div className="rounded-lg border border-border bg-muted/20 p-2 inline-block">
                  <img
                    src={assignment.file_url}
                    alt={assignment.file_name || "Lampiran Soal"}
                    className="max-h-96 w-auto rounded-md object-contain"
                  />
                </div>
              )}
              <div>
                <a
                  href={assignment.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <Download className="size-3.5" />
                  <span>Unduh Lampiran Soal ({assignment.file_name})</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Submission Form */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-foreground">Pengumpulan Tugas Anda</h3>
              {submission && (
                <Badge variant={submission.status === "late" ? "warning" : "success"} className="text-[11px]">
                  {submission.status === "graded"
                    ? "Dinilai"
                    : submission.status === "late"
                      ? "Terkumpul (Terlambat)"
                      : "Terkumpul"}
                </Badge>
              )}
            </div>
            {submission && (
              <span className="text-[11px] text-muted-foreground">
                Dikirim: {submission.formatted_submitted_at}
              </span>
            )}
          </div>

          {submission && (
            <div
              className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                submission.status === "late"
                  ? "border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/20 dark:text-amber-200"
                  : "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/20 dark:text-emerald-200"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    Tugas sudah dikumpulkan pada {submission.formatted_submitted_at}.
                  </p>
                  {canSubmit && (
                    <p className="text-[11px] opacity-85">
                      Anda masih dapat memperbarui jawaban atau berkas sebelum dinilai oleh guru.
                    </p>
                  )}
                </div>
              </div>

              {submission.file_url && (
                <a
                  href={submission.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-card/80 border border-border text-foreground hover:bg-card font-medium shrink-0 self-start sm:self-center"
                >
                  <FileText className="size-3.5 text-primary" />
                  <span className="max-w-[180px] truncate">{submission.file_name || "Berkas Jawaban"}</span>
                </a>
              )}
            </div>
          )}

          {canSubmit ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Toggle Metode Pengumpulan (Pilih Salah Satu) */}
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-muted/60 border border-border">
                <button
                  type="button"
                  onClick={() => setSubmitMode("text")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    submitMode === "text"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Ketik Jawaban Langsung
                </button>
                <button
                  type="button"
                  onClick={() => setSubmitMode("file")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    submitMode === "file"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Unggah Berkas / File
                </button>
              </div>

              {submitMode === "text" ? (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Jawaban Teks</label>
                  <textarea
                    rows={6}
                    placeholder="Ketik jawaban Anda langsung di sini..."
                    value={form.data.student_notes}
                    onChange={(e) => form.setData("student_notes", e.target.value)}
                    className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
                  />
                  {form.errors.student_notes && (
                    <p className="text-[11px] text-destructive">{form.errors.student_notes}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">
                    Unggah Berkas Tugas (PDF, Word, Gambar, Max 20MB)
                  </label>
                  <input
                    type="file"
                    onChange={(e) => form.setData("file", e.target.files ? e.target.files[0] : null)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                  />
                  {submission?.file_url && (
                    <p className="text-[11px] text-muted-foreground pt-1">
                      Berkas saat ini:{" "}
                      <a href={submission.file_url} target="_blank" rel="noreferrer" className="text-primary hover:underline font-medium">
                        {submission.file_name}
                      </a>
                    </p>
                  )}
                  {form.errors.student_notes && (
                    <p className="text-[11px] text-destructive">{form.errors.student_notes}</p>
                  )}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button type="submit" size="sm" loading={form.processing} className="gap-1.5 text-xs font-semibold">
                  <Upload className="size-3.5" />
                  <span>{submission ? "Perbarui Pengumpulan" : "Kumpulkan Tugas"}</span>
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-3 text-xs text-muted-foreground">
              {submission ? (
                <>
                  {submission.student_notes && (
                    <div className="p-3 rounded-lg bg-muted/30 border border-border text-foreground whitespace-pre-line">
                      {submission.student_notes}
                    </div>
                  )}
                  {submission.file_url && (
                    <a href={submission.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline font-medium">
                      <Download className="size-3.5" />
                      <span>Unduh Berkas Anda ({submission.file_name})</span>
                    </a>
                  )}
                </>
              ) : (
                <p className="text-rose-600 font-medium">
                  Batas waktu pengumpulan telah berakhir dan tugas ini tidak menerima pengumpulan terlambat.
                </p>
              )}
            </div>
          )}

          {submission && submission.status === "graded" && (
            <div className="pt-4 border-t border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  Tugas Sudah Dinilai ({submission.formatted_graded_at})
                </span>
                <span className="text-sm font-bold text-emerald-700">
                  {submission.score} / {assignment.max_score}
                </span>
              </div>
              {submission.feedback && (
                <div className="text-xs text-emerald-900 bg-emerald-50/70 p-3 rounded-lg border border-emerald-200">
                  <strong>Catatan Guru:</strong> {submission.feedback}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  )
}
