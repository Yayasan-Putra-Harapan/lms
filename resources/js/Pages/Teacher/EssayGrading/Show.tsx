import * as React from "react"
import { Head, Link, router } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, Save, UserCheck } from "lucide-react"

interface EssayAnswerItem {
  answer_id: number
  question_text: string
  rubric: string | null
  max_weight: number
  answer_text: string | null
  score_earned: number
  teacher_feedback: string | null
  is_graded: boolean
}

interface AttemptItem {
  attempt_id: number
  student_name: string
  student_nis: string
  status: string
  submitted_at: string | null
  auto_score: number | null
  essay_score: number | null
  final_score: number | null
  essay_answers: EssayAnswerItem[]
}

interface Props {
  exam: {
    id: number
    title: string
    class_name: string
    subject_name: string
  }
  attempts: AttemptItem[]
  initialAttemptId?: number | null
}

export default function EssayGradingShow({ exam, attempts = [], initialAttemptId = null }: Props) {
  const [currentIndex, setCurrentIndex] = React.useState<number>(() => {
    if (initialAttemptId) {
      const idx = attempts.findIndex((a) => a.attempt_id === initialAttemptId)
      if (idx >= 0) return idx
    }
    return 0
  })

  const [scoresMap, setScoresMap] = React.useState<Record<number, { score: string; feedback: string }>>(() => {
    const initial: Record<number, { score: string; feedback: string }> = {}
    attempts.forEach((a) => {
      a.essay_answers.forEach((ans) => {
        initial[ans.answer_id] = {
          score: ans.is_graded || ans.score_earned > 0 ? String(ans.score_earned) : "0",
          feedback: ans.teacher_feedback || "",
        }
      })
    })
    return initial
  })

  const [savingAttemptId, setSavingAttemptId] = React.useState<number | null>(null)
  const [validationErrors, setValidationErrors] = React.useState<string[]>([])

  const currentAttempt = attempts[currentIndex] ?? null

  const handleSaveAttempt = (attempt: AttemptItem) => {
    setSavingAttemptId(attempt.attempt_id)
    setValidationErrors([])
    const scores = attempt.essay_answers.map((ans) => {
      const raw = scoresMap[ans.answer_id]?.score ?? "0"
      const parsed = raw === "" ? 0 : Number(raw)
      return {
        answer_id: ans.answer_id,
        score_earned: Number.isNaN(parsed) ? 0 : parsed,
        teacher_feedback: scoresMap[ans.answer_id]?.feedback ?? "",
      }
    })

    router.post(
      `/teacher/essay-grading/attempts/${attempt.attempt_id}`,
      { scores },
      {
        preserveScroll: true,
        onError: (errors) => {
          setValidationErrors(Object.values(errors).filter(Boolean))
        },
        onSuccess: () => {
          setValidationErrors([])
        },
        onFinish: () => setSavingAttemptId(null),
      }
    )
  }

  return (
    <TeacherLayout
      title={`Koreksi Esai: ${exam.title}`}
      subtitle={`${exam.class_name} • ${exam.subject_name}`}
    >
      <Head title={`Koreksi Esai: ${exam.title}`} />

      <div className="space-y-5">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/teacher/exams/${exam.id}`}>
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Kembali ke Detail Ujian</span>
            </Button>
          </Link>

          {attempts.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                className="gap-1 text-xs bg-card"
              >
                <ChevronLeft className="size-3.5" />
                <span>Siswa Sebelumnya</span>
              </Button>

              <select
                value={currentIndex}
                onChange={(e) => setCurrentIndex(Number(e.target.value))}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground font-medium"
                aria-label="Pilih siswa"
              >
                {attempts.map((a, idx) => (
                  <option key={a.attempt_id} value={idx}>
                    {idx + 1}. {a.student_name} ({a.status === "graded" ? "Sudah Dinilai" : "Perlu Koreksi"})
                  </option>
                ))}
              </select>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setCurrentIndex((prev) => Math.min(attempts.length - 1, prev + 1))}
                disabled={currentIndex >= attempts.length - 1}
                className="gap-1 text-xs bg-card"
              >
                <span>Siswa Selanjutnya</span>
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          )}
        </div>

        {!currentAttempt ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs text-muted-foreground">
            Belum ada siswa yang mengumpulkan jawaban pada ujian ini.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Student Header Outside Question Cards */}
            <div className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <UserCheck className="size-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-foreground">{currentAttempt.student_name}</h2>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      ({currentIndex + 1} dari {attempts.length} siswa)
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    NISN: {currentAttempt.student_nis} • Dikumpulkan: {currentAttempt.submitted_at || "-"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-xs">
                {currentAttempt.final_score !== null ? (
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                    Skor Akhir: {currentAttempt.final_score}
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                    Menunggu Koreksi Esai
                  </span>
                )}
              </div>
            </div>

            {/* Validation Error Alert */}
            {validationErrors.length > 0 && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive flex items-start gap-2.5">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  {validationErrors.map((msg, i) => (
                    <p key={i} className="font-medium">
                      {msg}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Separate Card for Each Essay Question */}
            <div className="space-y-4">
              {currentAttempt.essay_answers.map((ans, idx) => (
                <div key={ans.answer_id} className="rounded-xl border border-border bg-card p-5 space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                        Soal Esai #{idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        Bobot Maks: {ans.max_weight}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground whitespace-pre-line leading-relaxed">
                      {ans.question_text}
                    </p>
                    {ans.rubric && (
                      <p className="text-xs text-muted-foreground bg-muted/30 px-3 py-2 rounded-lg border border-border">
                        <strong>Rubrik Guru:</strong> {ans.rubric}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Jawaban Siswa
                    </p>
                    <div className="p-3.5 rounded-lg bg-primary/5 border border-primary/20 text-sm text-foreground whitespace-pre-line leading-relaxed">
                      {ans.answer_text || <span className="italic text-muted-foreground">(Tidak dijawab)</span>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start pt-1">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Skor (0 - {ans.max_weight})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={ans.max_weight}
                        step="0.5"
                        value={scoresMap[ans.answer_id]?.score ?? "0"}
                        onFocus={(e) => {
                          if (e.target.value === "0") {
                            e.target.select()
                          }
                        }}
                        onChange={(e) => {
                          const cleaned = e.target.value.replace(/^0+(?=\d)/, "")
                          setScoresMap((prev) => ({
                            ...prev,
                            [ans.answer_id]: {
                              score: cleaned,
                              feedback: prev[ans.answer_id]?.feedback ?? "",
                            },
                          }))
                        }}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-xs font-medium text-foreground">Catatan / Feedback (Opsional)</label>
                      <input
                        type="text"
                        placeholder="Berikan catatan koreksi untuk siswa..."
                        value={scoresMap[ans.answer_id]?.feedback ?? ""}
                        onChange={(e) =>
                          setScoresMap((prev) => ({
                            ...prev,
                            [ans.answer_id]: {
                              score: prev[ans.answer_id]?.score ?? "0",
                              feedback: e.target.value,
                            },
                          }))
                        }
                        className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Save & Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="gap-1 text-xs bg-card"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Siswa Sebelumnya</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCurrentIndex((prev) => Math.min(attempts.length - 1, prev + 1))}
                  disabled={currentIndex >= attempts.length - 1}
                  className="gap-1 text-xs bg-card"
                >
                  <span>Siswa Selanjutnya</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>

              <Button
                size="sm"
                onClick={() => handleSaveAttempt(currentAttempt)}
                loading={savingAttemptId === currentAttempt.attempt_id}
                className="gap-1.5 text-xs font-semibold"
              >
                <Save className="size-3.5" />
                <span>Simpan Nilai Esai</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  )
}
