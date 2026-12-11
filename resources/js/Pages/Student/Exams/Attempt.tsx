import * as React from "react"
import { Head, router } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { ConfirmModal } from "@/components/ConfirmModal"
import { Clock, ChevronLeft, ChevronRight, Send } from "lucide-react"

interface OptionItem {
  id: number
  option_text: string
}

interface QuestionItem {
  id: number
  type: "multiple_choice" | "true_false" | "short_answer" | "essay"
  question_text: string
  media_url: string | null
  weight: number
  options: OptionItem[]
  saved_selected_option_ids: number[]
  saved_answer_text: string
}

interface Props {
  exam: {
    id: number
    title: string
    category: string
    instructions: string | null
    subject_name: string
    duration_minutes: number
  }
  attempt: {
    id: number
    expires_at: string
    remaining_seconds: number
  }
  questions: QuestionItem[]
}

export default function StudentExamAttempt({ exam, attempt, questions = [] }: Props) {
  const [currentIndex, setCurrentIndex] = React.useState(0)
  const [remainingSeconds, setRemainingSeconds] = React.useState(attempt.remaining_seconds)
  const [confirmSubmitOpen, setConfirmSubmitOpen] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [isAutoSubmitting, setIsAutoSubmitting] = React.useState(false)

  const [answers, setAnswers] = React.useState<
    Record<number, { selected_option_ids?: number[]; answer_text?: string }>
  >(() => {
    const initial: Record<number, { selected_option_ids?: number[]; answer_text?: string }> = {}
    questions.forEach((q) => {
      initial[q.id] = {
        selected_option_ids: q.saved_selected_option_ids || [],
        answer_text: q.saved_answer_text || "",
      }
    })
    return initial
  })

  const answersRef = React.useRef(answers)
  React.useEffect(() => {
    answersRef.current = answers
  }, [answers])

  const submitExam = React.useCallback(() => {
    setSubmitting(true)
    router.post(
      `/student/cbt/${exam.id}/submit`,
      { answers: answersRef.current },
      {
        onFinish: () => {
          setSubmitting(false)
          setIsAutoSubmitting(false)
          setConfirmSubmitOpen(false)
        },
      }
    )
  }, [exam.id])

  // Countdown timer synced with server remaining_seconds + random jitter (1-5s) on auto-submit
  React.useEffect(() => {
    let jitterTimeout: ReturnType<typeof setTimeout> | null = null

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setIsAutoSubmitting(true)
          const jitterMs = 1000 + Math.floor(Math.random() * 4000)
          jitterTimeout = setTimeout(() => {
            submitExam()
          }, jitterMs)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      clearInterval(timer)
      if (jitterTimeout) {
        clearTimeout(jitterTimeout)
      }
    }
  }, [submitExam])

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    const pad = (n: number) => String(n).padStart(2, "0")
    return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
  }

  const persistAnswer = (questionId: number, payload: { selected_option_ids?: number[]; answer_text?: string }) => {
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || ""
    fetch(`/student/cbt/${exam.id}/answer`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-TOKEN": csrf,
        Accept: "application/json",
      },
      body: JSON.stringify({
        exam_question_id: questionId,
        ...payload,
      }),
    }).catch(() => {})
  }

  const currentQuestion = questions[currentIndex]
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined

  const isAnswered = (q: QuestionItem) => {
    const ans = answers[q.id]
    if (!ans) return false
    if (q.type === "multiple_choice" || q.type === "true_false") {
      return (ans.selected_option_ids?.length ?? 0) > 0
    }
    return (ans.answer_text ?? "").trim() !== ""
  }

  return (
    <StudentLayout
      title={exam.title}
      subtitle={`${exam.subject_name} • ${questions.length} Soal`}
      actions={
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border text-xs font-mono font-semibold text-foreground">
            <Clock className="size-3.5 text-primary" />
            <span>{formatTimer(remainingSeconds)}</span>
          </div>
          <Button size="sm" onClick={() => setConfirmSubmitOpen(true)} className="gap-1.5 text-xs font-semibold">
            <Send className="size-3.5" />
            <span>Kumpulkan</span>
          </Button>
        </div>
      }
    >
      <Head title={`Ujian: ${exam.title}`} />

      {isAutoSubmitting && (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          Waktu ujian telah habis. Mengirimkan seluruh jawaban Anda secara otomatis...
        </div>
      )}

      {currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Question Card */}
          <div className="lg:col-span-3 rounded-xl border border-border bg-card p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-xs font-semibold text-foreground">
                Soal No. {currentIndex + 1} dari {questions.length}
              </span>
              <Badge variant="secondary" className="text-[10px]">
                Bobot {currentQuestion.weight}
              </Badge>
            </div>

            <div className="text-sm text-foreground whitespace-pre-line leading-relaxed">
              {currentQuestion.question_text}
            </div>

            {currentQuestion.media_url && (
              <img
                src={currentQuestion.media_url}
                alt="Media soal"
                className="max-h-64 rounded-lg border border-border object-contain"
              />
            )}

            {/* Answer Inputs */}
            {(currentQuestion.type === "multiple_choice" || currentQuestion.type === "true_false") && (
              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const selected = currentAnswer?.selected_option_ids?.includes(opt.id) ?? false
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const payload = { selected_option_ids: [opt.id] }
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: payload }))
                        persistAnswer(currentQuestion.id, payload)
                      }}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-xs flex items-center gap-3 transition-all cursor-pointer ${
                        selected
                          ? "border-primary bg-primary/5 text-foreground font-semibold ring-1 ring-primary"
                          : "border-border bg-background hover:bg-muted/30 text-foreground"
                      }`}
                    >
                      <span
                        className={`size-6 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${
                          selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt.option_text}</span>
                    </button>
                  )
                })}
              </div>
            )}

            {currentQuestion.type === "short_answer" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Jawaban Singkat Anda</label>
                <input
                  type="text"
                  placeholder="Ketik jawaban singkat Anda..."
                  value={currentAnswer?.answer_text ?? ""}
                  onChange={(e) => {
                    const payload = { answer_text: e.target.value }
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: payload }))
                  }}
                  onBlur={(e) => persistAnswer(currentQuestion.id, { answer_text: e.target.value })}
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-input bg-background"
                />
              </div>
            )}

            {currentQuestion.type === "essay" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Jawaban Esai / Uraian Anda</label>
                <textarea
                  rows={6}
                  placeholder="Tuliskan jawaban uraian Anda secara lengkap..."
                  value={currentAnswer?.answer_text ?? ""}
                  onChange={(e) => {
                    const payload = { answer_text: e.target.value }
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: payload }))
                  }}
                  onBlur={(e) => persistAnswer(currentQuestion.id, { answer_text: e.target.value })}
                  className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y min-h-[140px]"
                />
              </div>
            )}

            {/* Prev / Next */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="gap-1 text-xs"
              >
                <ChevronLeft className="size-3.5" />
                <span>Sebelumnya</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={currentIndex === questions.length - 1}
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="gap-1 text-xs"
              >
                <span>Berikutnya</span>
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3 h-fit">
            <h3 className="text-xs font-semibold text-foreground">Navigasi Nomor Soal</h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = isAnswered(q)
                const isActive = idx === currentIndex
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : answered
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {idx + 1}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        onConfirm={submitExam}
        title="Kumpulkan Jawaban Ujian"
        message={`Anda telah menjawab ${questions.filter(isAnswered).length} dari ${questions.length} soal. Setelah dikumpulkan, jawaban tidak dapat diubah lagi.`}
        confirmText="Ya, Kumpulkan Sekarang"
        cancelText="Periksa Kembali"
        variant="info"
        loading={submitting}
      />
    </StudentLayout>
  )
}
