import * as React from "react"
import { Head, Link, router } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { ArrowLeft, Save } from "lucide-react"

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
}

export default function EssayGradingShow({ exam, attempts = [] }: Props) {
  const [scoresMap, setScoresMap] = React.useState<Record<number, { score: number; feedback: string }>>(() => {
    const initial: Record<number, { score: number; feedback: string }> = {}
    attempts.forEach((a) => {
      a.essay_answers.forEach((ans) => {
        initial[ans.answer_id] = {
          score: ans.score_earned ?? 0,
          feedback: ans.teacher_feedback || "",
        }
      })
    })
    return initial
  })

  const [savingAttemptId, setSavingAttemptId] = React.useState<number | null>(null)

  const handleSaveAttempt = (attempt: AttemptItem) => {
    setSavingAttemptId(attempt.attempt_id)
    const scores = attempt.essay_answers.map((ans) => ({
      answer_id: ans.answer_id,
      score_earned: scoresMap[ans.answer_id]?.score ?? 0,
      teacher_feedback: scoresMap[ans.answer_id]?.feedback ?? "",
    }))

    router.post(
      `/teacher/essay-grading/attempts/${attempt.attempt_id}`,
      { scores },
      {
        preserveScroll: true,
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
        <div>
          <Link href="/teacher/essay-grading">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Kembali ke Daftar Koreksi</span>
            </Button>
          </Link>
        </div>

        {attempts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs text-muted-foreground">
            Belum ada siswa yang mengumpulkan jawaban pada ujian ini.
          </div>
        ) : (
          <div className="space-y-4">
            {attempts.map((attempt) => (
              <div key={attempt.attempt_id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="p-4 bg-muted/20 border-b border-border flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{attempt.student_name}</h3>
                    <p className="text-[11px] text-muted-foreground">
                      NISN: {attempt.student_nis} • Dikumpulkan: {attempt.submitted_at || "-"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    {attempt.final_score !== null ? (
                      <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                        Skor Akhir: {attempt.final_score}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                        Menunggu Koreksi Esai
                      </span>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-border/60">
                  {attempt.essay_answers.map((ans, idx) => (
                    <div key={ans.answer_id} className="p-4 space-y-3">
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold text-muted-foreground uppercase">
                          Soal Esai #{idx + 1} (Bobot Maks: {ans.max_weight})
                        </div>
                        <p className="text-xs text-foreground whitespace-pre-line">{ans.question_text}</p>
                        {ans.rubric && (
                          <p className="text-[11px] text-muted-foreground bg-muted/30 px-2.5 py-1.5 rounded-md border border-border">
                            <strong>Rubrik Guru:</strong> {ans.rubric}
                          </p>
                        )}
                      </div>

                      <div className="p-3 rounded-lg bg-muted/20 border border-border text-xs text-foreground whitespace-pre-line">
                        {ans.answer_text || <span className="italic text-muted-foreground">(Tidak dijawab)</span>}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-foreground">
                            Skor (0 - {ans.max_weight})
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={ans.max_weight}
                            step="0.5"
                            value={scoresMap[ans.answer_id]?.score ?? 0}
                            onChange={(e) =>
                              setScoresMap((prev) => ({
                                ...prev,
                                [ans.answer_id]: {
                                  score: Number(e.target.value),
                                  feedback: prev[ans.answer_id]?.feedback ?? "",
                                },
                              }))
                            }
                            className="w-full text-xs px-3 py-1.5 rounded-lg border border-input bg-background"
                          />
                        </div>
                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-[11px] font-medium text-foreground">Catatan / Feedback (Opsional)</label>
                          <input
                            type="text"
                            placeholder="Berikan catatan koreksi untuk siswa..."
                            value={scoresMap[ans.answer_id]?.feedback ?? ""}
                            onChange={(e) =>
                              setScoresMap((prev) => ({
                                ...prev,
                                [ans.answer_id]: {
                                  score: prev[ans.answer_id]?.score ?? 0,
                                  feedback: e.target.value,
                                },
                              }))
                            }
                            className="w-full text-xs px-3 py-1.5 rounded-lg border border-input bg-background"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="px-4 py-3 bg-muted/10 border-t border-border flex justify-end">
                  <Button
                    size="sm"
                    onClick={() => handleSaveAttempt(attempt)}
                    loading={savingAttemptId === attempt.attempt_id}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    <Save className="size-3.5" />
                    <span>Simpan Nilai Esai</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherLayout>
  )
}
