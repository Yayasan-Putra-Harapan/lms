import * as React from "react"
import { Head, Link } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { ArrowLeft, ChevronLeft, ChevronRight, Eye, EyeOff, CheckCircle2 } from "lucide-react"

interface OptionItem {
  id: number
  option_text: string
  is_correct: boolean
}

interface Props {
  bank: {
    id: number
    title: string
    subject_name: string
    level: string
  }
  question: {
    id: number
    number: number
    total: number
    type: "multiple_choice" | "true_false" | "short_answer" | "essay"
    difficulty: "easy" | "medium" | "hard"
    question_text: string
    media_url: string | null
    default_weight: number
    accepted_answers: string[]
    case_sensitive: boolean
    rubric: string | null
    options: OptionItem[]
  }
  prevQuestionId: number | null
  nextQuestionId: number | null
}

export default function QuestionPreview({ bank, question, prevQuestionId, nextQuestionId }: Props) {
  const [selectedOptionId, setSelectedOptionId] = React.useState<number | null>(null)
  const [textAnswer, setTextAnswer] = React.useState("")
  const [showKey, setShowKey] = React.useState(false)

  React.useEffect(() => {
    setSelectedOptionId(null)
    setTextAnswer("")
  }, [question.id])

  return (
    <TeacherLayout
      title={`Pratinjau Soal #${question.number}`}
      subtitle={`${bank.title} • ${bank.subject_name} (Tingkat ${bank.level})`}
    >
      <Head title={`Pratinjau Soal #${question.number} - ${bank.title}`} />

      <div className="max-w-3xl mx-auto space-y-5">
        {/* Top Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/teacher/question-bank/${bank.id}`}>
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Kembali ke Bank Soal</span>
            </Button>
          </Link>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowKey((v) => !v)}
            className="gap-1.5 text-xs bg-card"
          >
            {showKey ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            <span>{showKey ? "Sembunyikan Kunci" : "Lihat Kunci Jawaban"}</span>
          </Button>
        </div>

        {/* Student-View Question Card */}
        <div className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <span className="text-xs font-semibold text-foreground">
              Soal No. {question.number} dari {question.total}
            </span>
            <Badge variant="secondary" className="text-[10px]">
              Bobot {question.default_weight}
            </Badge>
          </div>

          <div className="text-sm text-foreground whitespace-pre-line leading-relaxed">
            {question.question_text}
          </div>

          {question.media_url && (
            <img
              src={question.media_url}
              alt="Media soal"
              className="max-h-72 rounded-lg border border-border object-contain"
            />
          )}

          {(question.type === "multiple_choice" || question.type === "true_false") && (
            <div className="space-y-2.5">
              {question.options.map((opt, idx) => {
                const selected = selectedOptionId === opt.id
                const highlightKey = showKey && opt.is_correct
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedOptionId(opt.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-xs flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      highlightKey
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold"
                        : selected
                        ? "border-primary bg-primary/5 text-foreground font-semibold ring-1 ring-primary"
                        : "border-border bg-background hover:bg-muted/30 text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`size-6 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${
                          highlightKey
                            ? "bg-emerald-600 text-white"
                            : selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt.option_text}</span>
                    </div>
                    {highlightKey && <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />}
                  </button>
                )
              })}
            </div>
          )}

          {question.type === "short_answer" && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">Jawaban Singkat Anda</label>
              <input
                type="text"
                placeholder="Simulasi ketik jawaban singkat..."
                value={textAnswer}
                onChange={(e) => setTextAnswer(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-lg border border-input bg-background"
              />
              {showKey && (
                <div className="text-xs bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-emerald-800">
                  <strong>Kunci Jawaban:</strong> {question.accepted_answers.join(" | ")}
                </div>
              )}
            </div>
          )}

          {question.type === "essay" && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">Jawaban Esai / Uraian Anda</label>
              <textarea
                rows={5}
                placeholder="Simulasi ketik jawaban esai..."
                value={textAnswer}
                onChange={(e) => setTextAnswer(e.target.value)}
                className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
              />
              {showKey && question.rubric && (
                <div className="text-xs bg-muted/40 border border-border rounded-lg px-3 py-2 text-muted-foreground">
                  <strong className="text-foreground">Pedoman Penskoran / Rubrik:</strong> {question.rubric}
                </div>
              )}
            </div>
          )}

          {/* Prev / Next Question */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            {prevQuestionId ? (
              <Link href={`/teacher/question-bank/questions/${prevQuestionId}/preview`}>
                <Button type="button" size="sm" variant="outline" className="gap-1 text-xs">
                  <ChevronLeft className="size-3.5" />
                  <span>Soal Sebelumnya</span>
                </Button>
              </Link>
            ) : (
              <Button type="button" size="sm" variant="outline" disabled className="gap-1 text-xs">
                <ChevronLeft className="size-3.5" />
                <span>Soal Sebelumnya</span>
              </Button>
            )}

            {nextQuestionId ? (
              <Link href={`/teacher/question-bank/questions/${nextQuestionId}/preview`}>
                <Button type="button" size="sm" variant="outline" className="gap-1 text-xs">
                  <span>Soal Berikutnya</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </Link>
            ) : (
              <Button type="button" size="sm" variant="outline" disabled className="gap-1 text-xs">
                <span>Soal Berikutnya</span>
                <ChevronRight className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </TeacherLayout>
  )
}
