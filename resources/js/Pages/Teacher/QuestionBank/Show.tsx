import * as React from "react"
import { Head, Link, router } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
import { ConfirmModal } from "@/components/ConfirmModal"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import { MathSymbolToolbar } from "@/components/MathSymbolToolbar"
import {
  ArrowLeft,
  Plus,
  Upload,
  Download,
  Edit2,
  Trash2,
  CheckCircle2,
  FileQuestion,
  Eye,
} from "lucide-react"

interface OptionItem {
  id?: number
  option_text: string
  is_correct: boolean
}

interface QuestionItem {
  id: number
  type: "multiple_choice" | "true_false" | "short_answer" | "essay"
  difficulty: "easy" | "medium" | "hard"
  question_text: string
  media_url: string | null
  default_weight: number
  accepted_answers: string[]
  case_sensitive: boolean
  rubric: string | null
  explanation: string | null
  options: OptionItem[]
}

interface BankData {
  id: number
  title: string
  description: string | null
  level: string
  subject_name: string
  subject_code: string
  school_name: string
}

interface Props {
  bank: BankData
  questions: QuestionItem[]
}

const typeLabels: Record<QuestionItem["type"], string> = {
  multiple_choice: "Pilihan Ganda",
  true_false: "Benar / Salah",
  short_answer: "Isian Singkat",
  essay: "Esai / Uraian",
}

const difficultyLabels: Record<QuestionItem["difficulty"], { label: string; className: string }> = {
  easy: { label: "Mudah", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  medium: { label: "Sedang", className: "bg-amber-50 text-amber-700 border-amber-200" },
  hard: { label: "Sulit", className: "bg-rose-50 text-rose-700 border-rose-200" },
}

export default function QuestionBankShow({ bank, questions = [] }: Props) {
  const [search, setSearch] = React.useState("")
  const [typeFilter, setTypeFilter] = React.useState<string>("all")
  const [difficultyFilter, setDifficultyFilter] = React.useState<string>("all")

  // Question Modal State
  const [questionModalOpen, setQuestionModalOpen] = React.useState(false)
  const [editingQuestion, setEditingQuestion] = React.useState<QuestionItem | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  // Question Form Fields
  const [qType, setQType] = React.useState<QuestionItem["type"]>("multiple_choice")
  const [difficulty, setDifficulty] = React.useState<QuestionItem["difficulty"]>("medium")
  const [questionText, setQuestionText] = React.useState("")
  const questionTextareaRef = React.useRef<HTMLTextAreaElement>(null)

  const handleInsertMathSymbol = (symbol: string) => {
    const textarea = questionTextareaRef.current
    if (!textarea) {
      setQuestionText((prev) => `${prev}${symbol}`)
      return
    }

    const start = textarea.selectionStart ?? questionText.length
    const end = textarea.selectionEnd ?? questionText.length
    const updated = `${questionText.slice(0, start)}${symbol}${questionText.slice(end)}`
    setQuestionText(updated)

    requestAnimationFrame(() => {
      textarea.focus()
      const cursorPos = start + symbol.length
      textarea.setSelectionRange(cursorPos, cursorPos)
    })
  }
  const [defaultWeight, setDefaultWeight] = React.useState(1)
  const [mediaFile, setMediaFile] = React.useState<File | null>(null)
  const [removeMedia, setRemoveMedia] = React.useState(false)
  const [options, setOptions] = React.useState<OptionItem[]>([
    { option_text: "", is_correct: true },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
  ])
  const [trueFalseAnswer, setTrueFalseAnswer] = React.useState<"true" | "false">("true")
  const [acceptedAnswersText, setAcceptedAnswersText] = React.useState("")
  const [caseSensitive, setCaseSensitive] = React.useState(false)
  const [rubric, setRubric] = React.useState("")
  const [explanation, setExplanation] = React.useState("")

  // Import Modal State
  const [importModalOpen, setImportModalOpen] = React.useState(false)
  const [importFile, setImportFile] = React.useState<File | null>(null)
  const [importing, setImporting] = React.useState(false)

  // Confirm Delete State
  const [confirmDelete, setConfirmDelete] = React.useState<{ open: boolean; question: QuestionItem | null; loading: boolean }>({
    open: false,
    question: null,
    loading: false,
  })

  const openCreateQuestion = () => {
    setEditingQuestion(null)
    setQType("multiple_choice")
    setDifficulty("medium")
    setQuestionText("")
    setDefaultWeight(1)
    setMediaFile(null)
    setRemoveMedia(false)
    setOptions([
      { option_text: "", is_correct: true },
      { option_text: "", is_correct: false },
      { option_text: "", is_correct: false },
      { option_text: "", is_correct: false },
    ])
    setTrueFalseAnswer("true")
    setAcceptedAnswersText("")
    setCaseSensitive(false)
    setRubric("")
    setExplanation("")
    setQuestionModalOpen(true)
  }

  const openEditQuestion = (q: QuestionItem) => {
    setEditingQuestion(q)
    setQType(q.type)
    setDifficulty(q.difficulty)
    setQuestionText(q.question_text)
    setDefaultWeight(q.default_weight)
    setMediaFile(null)
    setRemoveMedia(false)

    if (q.type === "multiple_choice") {
      setOptions(
        q.options.length > 0
          ? q.options.map((o) => ({ option_text: o.option_text, is_correct: o.is_correct }))
          : [
              { option_text: "", is_correct: true },
              { option_text: "", is_correct: false },
            ]
      )
    } else if (q.type === "true_false") {
      const trueOpt = q.options.find((o) => o.option_text.toLowerCase() === "benar")
      setTrueFalseAnswer(trueOpt?.is_correct ? "true" : "false")
    } else if (q.type === "short_answer") {
      setAcceptedAnswersText((q.accepted_answers || []).join(" | "))
      setCaseSensitive(q.case_sensitive)
    }

    setRubric(q.rubric || "")
    setExplanation(q.explanation || "")
    setQuestionModalOpen(true)
  }

  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    const payload: Record<string, any> = {
      type: qType,
      difficulty,
      question_text: questionText,
      default_weight: defaultWeight,
      explanation,
      remove_media: removeMedia ? 1 : 0,
    }

    if (mediaFile) {
      payload.media = mediaFile
    }

    if (qType === "multiple_choice") {
      payload.options = options.filter((o) => o.option_text.trim() !== "")
    } else if (qType === "true_false") {
      payload.true_false_answer = trueFalseAnswer
    } else if (qType === "short_answer") {
      payload.accepted_answers = acceptedAnswersText
        .split("|")
        .map((v) => v.trim())
        .filter((v) => v !== "")
      payload.case_sensitive = caseSensitive ? 1 : 0
    } else if (qType === "essay") {
      payload.rubric = rubric
    }

    if (editingQuestion) {
      router.post(
        `/teacher/question-bank/questions/${editingQuestion.id}`,
        { _method: "PUT", ...payload },
        {
          forceFormData: true,
          preserveScroll: true,
          onFinish: () => setSubmitting(false),
          onSuccess: () => setQuestionModalOpen(false),
        }
      )
    } else {
      router.post(`/teacher/question-bank/${bank.id}/questions`, payload, {
        forceFormData: true,
        preserveScroll: true,
        onFinish: () => setSubmitting(false),
        onSuccess: () => setQuestionModalOpen(false),
      })
    }
  }

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!importFile) return
    setImporting(true)
    router.post(
      `/teacher/question-bank/${bank.id}/import`,
      { file: importFile },
      {
        forceFormData: true,
        onFinish: () => setImporting(false),
        onSuccess: () => {
          setImportModalOpen(false)
          setImportFile(null)
        },
      }
    )
  }

  const handleDeleteQuestion = () => {
    if (!confirmDelete.question) return
    setConfirmDelete((prev) => ({ ...prev, loading: true }))
    router.delete(`/teacher/question-bank/questions/${confirmDelete.question.id}`, {
      preserveScroll: true,
      onFinish: () => setConfirmDelete({ open: false, question: null, loading: false }),
    })
  }

  const filteredQuestions = questions.filter((q) => {
    if (typeFilter !== "all" && q.type !== typeFilter) return false
    if (difficultyFilter !== "all" && q.difficulty !== difficultyFilter) return false
    if (search.trim() && !q.question_text.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const questionPagination = useTablePagination(filteredQuestions, 10, [
    search,
    typeFilter,
    difficultyFilter,
  ])

  return (
    <TeacherLayout
      title={bank.title}
      subtitle={`${bank.subject_name} • Tingkat ${bank.level} • ${questions.length} Butir Soal`}
    >
      <Head title={`Bank Soal: ${bank.title}`} />

      <div className="space-y-5">
        {/* Minimalist Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/teacher/question-bank">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Semua Bank Soal</span>
            </Button>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setImportModalOpen(true)}
              className="gap-1.5 text-xs bg-card"
            >
              <Upload className="size-3.5" />
              <span>Impor Excel</span>
            </Button>
            <Button size="sm" onClick={openCreateQuestion} className="gap-1.5 text-xs font-semibold">
              <Plus className="size-3.5" />
              <span>Tambah Soal</span>
            </Button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <TableToolbar
          align="right"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Cari teks pertanyaan..."
          filters={[
            {
              key: "type",
              label: "Tipe Soal",
              value: typeFilter,
              onChange: setTypeFilter,
              options: [
                { value: "all", label: `Semua Tipe (${questions.length})` },
                { value: "multiple_choice", label: "Pilihan Ganda" },
                { value: "true_false", label: "Benar / Salah" },
                { value: "short_answer", label: "Isian Singkat" },
                { value: "essay", label: "Esai / Uraian" },
              ],
            },
            {
              key: "difficulty",
              label: "Kesulitan",
              value: difficultyFilter,
              onChange: setDifficultyFilter,
              options: [
                { value: "all", label: "Semua Tingkat" },
                { value: "easy", label: "Mudah" },
                { value: "medium", label: "Sedang" },
                { value: "hard", label: "Sulit" },
              ],
            },
          ]}
          onResetFilters={() => {
            setTypeFilter("all")
            setDifficultyFilter("all")
          }}
        />

        {/* Question List */}
        {filteredQuestions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <FileQuestion className="size-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-sm font-semibold text-foreground">Belum Ada Butir Soal</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4">
              Tambahkan soal satu per satu melalui sistem atau gunakan fitur Impor CSV / Excel untuk memasukkan banyak soal sekaligus.
            </p>
            <div className="flex items-center justify-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setImportModalOpen(true)} className="gap-1.5 text-xs">
                <Upload className="size-3.5" />
                <span>Impor File</span>
              </Button>
              <Button size="sm" onClick={openCreateQuestion} className="gap-1.5 text-xs font-semibold">
                <Plus className="size-3.5" />
                <span>Tambah Soal</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {questionPagination.paginatedItems.map((q, index) => (
              <div
                key={q.id}
                className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-3 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-semibold text-muted-foreground">
                      #{questionPagination.startItem + index}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {typeLabels[q.type]}
                    </Badge>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${difficultyLabels[q.difficulty].className}`}
                    >
                      {difficultyLabels[q.difficulty].label}
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      Bobot: {q.default_weight}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Link href={`/teacher/question-bank/questions/${q.id}/preview`}>
                      <Button
                        size="xs"
                        variant="ghost"
                        className="size-7 p-0 text-muted-foreground hover:text-primary"
                        title="Pratinjau Soal (Tampilan Siswa)"
                      >
                        <Eye className="size-3.5" />
                      </Button>
                    </Link>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => openEditQuestion(q)}
                      className="size-7 p-0 text-muted-foreground hover:text-foreground"
                      title="Edit Soal"
                    >
                      <Edit2 className="size-3.5" />
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setConfirmDelete({ open: true, question: q, loading: false })}
                      className="size-7 p-0 text-muted-foreground hover:text-destructive"
                      title="Hapus Soal"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="text-xs text-foreground whitespace-pre-line leading-relaxed">
                  {q.question_text}
                </div>

                {q.media_url && (
                  <img
                    src={q.media_url}
                    alt="Lampiran soal"
                    className="max-h-48 rounded-lg border border-border object-contain"
                  />
                )}

                {/* Options / Answer Preview */}
                {(q.type === "multiple_choice" || q.type === "true_false") && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                    {q.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className={`text-xs px-2.5 py-1.5 rounded-lg border flex items-center gap-2 ${
                          opt.is_correct
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800 font-medium"
                            : "bg-muted/20 border-border text-muted-foreground"
                        }`}
                      >
                        <span className="font-mono font-semibold">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span className="flex-1">{opt.option_text}</span>
                        {opt.is_correct && <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />}
                      </div>
                    ))}
                  </div>
                )}

                {q.type === "short_answer" && (
                  <div className="text-xs bg-emerald-50/60 border border-emerald-200/80 rounded-lg px-3 py-2 text-emerald-800">
                    <span className="font-semibold">Kunci Jawaban:</span>{" "}
                    {q.accepted_answers.join(" | ")}
                  </div>
                )}

                {q.type === "essay" && q.rubric && (
                  <div className="text-xs bg-muted/40 border border-border rounded-lg px-3 py-2 text-muted-foreground">
                    <span className="font-semibold text-foreground">Pedoman Penskoran:</span> {q.rubric}
                  </div>
                )}
              </div>
            ))}
            <div className="rounded-xl border border-border bg-card overflow-hidden">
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
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Butir Soal */}
      <Modal
        open={questionModalOpen}
        onClose={() => setQuestionModalOpen(false)}
        maxWidth="2xl"
        title={editingQuestion ? "Edit Butir Soal" : "Tambah Butir Soal Baru"}
        description="Pilih tipe soal dan lengkapi kunci jawaban atau pedoman penskoran."
      >
        <form onSubmit={handleQuestionSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Tipe Soal *</label>
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value as QuestionItem["type"])}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              >
                <option value="multiple_choice">Pilihan Ganda</option>
                <option value="true_false">Benar / Salah</option>
                <option value="short_answer">Isian Singkat</option>
                <option value="essay">Esai / Uraian</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Tingkat Kesulitan *</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as QuestionItem["difficulty"])}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              >
                <option value="easy">Mudah</option>
                <option value="medium">Sedang</option>
                <option value="hard">Sulit</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Bobot Nilai *</label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={defaultWeight}
                onChange={(e) => setDefaultWeight(Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Pertanyaan / Soal *</label>
            <MathSymbolToolbar onInsert={handleInsertMathSymbol} />
            <textarea
              ref={questionTextareaRef}
              rows={4}
              required
              placeholder="Tuliskan teks pertanyaan dengan jelas (mendukung baris baru, list nomor, dan simbol matematika)..."
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y min-h-[100px]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Gambar Pendukung (Opsional, Max 5MB)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setMediaFile(e.target.files ? e.target.files[0] : null)}
              className="w-full text-xs px-3 py-1.5 rounded-lg border border-input bg-background"
            />
            {editingQuestion?.media_url && !removeMedia && (
              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                <span>Gambar saat ini terpasang.</span>
                <button
                  type="button"
                  onClick={() => setRemoveMedia(true)}
                  className="text-destructive hover:underline cursor-pointer"
                >
                  Hapus Gambar
                </button>
              </div>
            )}
          </div>

          {/* Type-specific inputs */}
          {qType === "multiple_choice" && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">
                  Opsi Jawaban (Pilih 1 jawaban benar)
                </label>
                {options.length < 5 && (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setOptions([...options, { option_text: "", is_correct: false }])}
                  >
                    + Tambah Opsi
                  </Button>
                )}
              </div>
              <div className="space-y-2">
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="mc_correct"
                      checked={opt.is_correct}
                      onChange={() =>
                        setOptions(options.map((o, i) => ({ ...o, is_correct: i === idx })))
                      }
                      className="size-4 text-primary"
                      title="Tandai sebagai jawaban benar"
                    />
                    <span className="text-xs font-mono font-semibold w-5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <input
                      type="text"
                      required
                      placeholder={`Teks opsi ${String.fromCharCode(65 + idx)}`}
                      value={opt.option_text}
                      onChange={(e) =>
                        setOptions(
                          options.map((o, i) =>
                            i === idx ? { ...o, option_text: e.target.value } : o
                          )
                        )
                      }
                      className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-input bg-background"
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = options.filter((_, i) => i !== idx)
                          if (!next.some((o) => o.is_correct) && next[0]) {
                            next[0].is_correct = true
                          }
                          setOptions(next)
                        }}
                        className="text-muted-foreground hover:text-destructive p-1 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {qType === "true_false" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Kunci Jawaban Benar / Salah *</label>
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="tf_answer"
                    checked={trueFalseAnswer === "true"}
                    onChange={() => setTrueFalseAnswer("true")}
                  />
                  <span>Benar</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="tf_answer"
                    checked={trueFalseAnswer === "false"}
                    onChange={() => setTrueFalseAnswer("false")}
                  />
                  <span>Salah</span>
                </label>
              </div>
            </div>
          )}

          {qType === "short_answer" && (
            <div className="space-y-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Variasi Kunci Jawaban Benar *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Pisahkan variasi jawaban dengan tanda | (contoh: Ir. Soekarno | Soekarno | Bung Karno)"
                  value={acceptedAnswersText}
                  onChange={(e) => setAcceptedAnswersText(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => setCaseSensitive(e.target.checked)}
                />
                <span>Cocokkan huruf besar/kecil secara persis (Case Sensitive)</span>
              </label>
            </div>
          )}

          {qType === "essay" && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Pedoman Penskoran / Rubrik Guru (Opsional)
              </label>
              <textarea
                rows={3}
                placeholder="Catatan kriteria nilai untuk membantu saat koreksi esai..."
                value={rubric}
                onChange={(e) => setRubric(e.target.value)}
                className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setQuestionModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={submitting} className="font-semibold">
              {editingQuestion ? "Simpan Perubahan" : "Simpan Soal"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Impor Soal Excel */}
      <Modal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        maxWidth="lg"
        title="Impor Soal Massal (Excel)"
        description="Unduh template Excel (.xlsx), isi daftar soal menggunakan format kolom bahasa Indonesia, lalu unggah kembali."
      >
        <form onSubmit={handleImportSubmit} className="space-y-4">
          <div className="p-3.5 rounded-lg bg-muted/40 border border-border space-y-2 text-xs">
            <p className="text-muted-foreground leading-relaxed">
              Template menggunakan kolom berbahasa Indonesia (<strong>Tipe Soal</strong>, <strong>Tingkat Kesulitan</strong>, <strong>Pertanyaan</strong>, <strong>Bobot Nilai</strong>, <strong>Opsi A–E</strong>, <strong>Kunci Jawaban</strong>, <strong>Pedoman Penskoran / Rubrik</strong>) dan sudah dilengkapi contoh pengisian.
            </p>
            <a
              href="/teacher/question-bank/template"
              className="inline-flex items-center gap-1.5 text-primary font-semibold hover:underline"
            >
              <Download className="size-3.5" />
              <span>Unduh Template Excel (.xlsx)</span>
            </a>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Pilih File Excel (.xlsx) *</label>
            <input
              type="file"
              accept=".xlsx,.csv,.txt"
              required
              onChange={(e) => setImportFile(e.target.files ? e.target.files[0] : null)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setImportModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={importing} className="font-semibold">
              Mulai Impor Soal
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, question: null, loading: false })}
        onConfirm={handleDeleteQuestion}
        title="Hapus Butir Soal"
        message="Apakah Anda yakin ingin menghapus butir soal ini dari Bank Soal?"
        confirmText="Hapus Soal"
        variant="danger"
        loading={confirmDelete.loading}
      />
    </TeacherLayout>
  )
}
