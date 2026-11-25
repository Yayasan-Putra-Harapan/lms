import * as React from "react"
import { Head, Link, router } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Link as LinkIcon,
  MonitorPlay,
} from "lucide-react"

interface MaterialItem {
  id: number
  title: string
  type: "file" | "link"
  file_path: string | null
  file_name: string | null
  link_url: string | null
}

interface AssignmentItem {
  id: number
  title: string
  instructions: string | null
  formatted_due_date: string
  is_overdue: boolean
  status: "not_submitted" | "submitted" | "late" | "graded"
  score: number | null
  max_score: number
  is_submitted: boolean
  is_done: boolean
}

interface TopicExamItem {
  id: number
  title: string
  category: string
  duration_minutes: number
  attempt_status: string
  final_score: number | null
}

interface TopicItem {
  id: number
  title: string
  order: number
  formatted_date: string | null
  description: string | null
  materials: MaterialItem[]
  assignments: AssignmentItem[]
  exams: TopicExamItem[]
}

interface Props {
  course: {
    id: number
    subject_name: string
    subject_code: string
    teacher_name: string
    class_name: string
  }
  topics: TopicItem[]
}

export default function StudentCourseShow({ course, topics = [] }: Props) {
  const [collapsedTopics, setCollapsedTopics] = React.useState<Record<number, boolean>>({})

  const toggleTopic = (id: number) => {
    setCollapsedTopics((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <StudentLayout
      title={course.subject_name}
      subtitle={`${course.class_name} • Pengampu: ${course.teacher_name}`}
    >
      <Head title={course.subject_name} />

      <div className="space-y-5">
        <div>
          <Link href="/student/courses">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Semua Mata Pelajaran</span>
            </Button>
          </Link>
        </div>

        {topics.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <Layers className="size-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-sm font-semibold text-foreground">Belum Ada Materi Pertemuan</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
              Guru pengampu belum mempublikasikan sesi pertemuan untuk mata pelajaran ini.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {topics.map((topic) => {
              const isCollapsed = !!collapsedTopics[topic.id]
              const totalItems = topic.materials.length + topic.assignments.length + topic.exams.length

              return (
                <div
                  key={topic.id}
                  className="rounded-xl border border-border bg-card overflow-hidden transition-all"
                >
                  <button
                    type="button"
                    onClick={() => toggleTopic(topic.id)}
                    className="w-full px-4 py-3.5 flex items-start justify-between gap-3 text-left cursor-pointer hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="mt-0.5 text-muted-foreground shrink-0">
                        {isCollapsed ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-foreground">{topic.title}</h3>
                          {topic.formatted_date && (
                            <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                              <Calendar className="size-3" />
                              {topic.formatted_date}
                            </span>
                          )}
                        </div>
                        {!isCollapsed && topic.description && (
                          <p className="text-xs text-muted-foreground leading-relaxed">{topic.description}</p>
                        )}
                      </div>
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="border-t border-border/60 p-4 space-y-4">
                      {totalItems === 0 ? (
                        <p className="text-xs text-muted-foreground">Belum ada materi atau tugas pada pertemuan ini.</p>
                      ) : (
                        <>
                          {/* Materials */}
                          {topic.materials.length > 0 && (
                            <div className="space-y-2">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                Materi & Sumber Belajar ({topic.materials.length})
                              </span>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {topic.materials.map((mat) => (
                                  <div
                                    key={mat.id}
                                    className="p-3 rounded-lg border border-border bg-card shadow-2xs flex items-center justify-between gap-2.5"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                        {mat.type === "file" ? (
                                          <FileText className="size-4" />
                                        ) : (
                                          <LinkIcon className="size-4" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <span className="text-xs font-semibold text-foreground block truncate">
                                          {mat.title}
                                        </span>
                                      </div>
                                    </div>
                                    {mat.type === "file" && mat.file_path && (
                                      <a
                                        href={mat.file_path}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[11px] text-primary hover:underline inline-flex items-center gap-1 font-medium shrink-0"
                                      >
                                        <Download className="size-3" />
                                        <span>Unduh</span>
                                      </a>
                                    )}
                                    {mat.type === "link" && mat.link_url && (
                                      <a
                                        href={mat.link_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[11px] text-primary hover:underline inline-flex items-center gap-1 font-medium shrink-0"
                                      >
                                        <ExternalLink className="size-3" />
                                        <span>Buka</span>
                                      </a>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Assignments */}
                          {topic.assignments.length > 0 && (
                            <div className={`space-y-2 ${topic.materials.length > 0 ? "pt-2 border-t border-border/50" : ""}`}>
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                Tugas & Penugasan ({topic.assignments.length})
                              </span>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {topic.assignments.map((assign) => (
                                  <div
                                    key={assign.id}
                                    className="p-3.5 rounded-lg border border-border bg-card shadow-2xs space-y-2.5 flex flex-col justify-between"
                                  >
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <Badge variant="outline" className="text-[10px] gap-1">
                                          <Clock className="size-2.5" />
                                          <span>Batas: {assign.formatted_due_date}</span>
                                        </Badge>
                                        {assign.status === "graded" && (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            Nilai: {assign.score}/{assign.max_score}
                                          </span>
                                        )}
                                        {(assign.status === "submitted" || assign.status === "late") && (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                            Terkumpul
                                          </span>
                                        )}
                                        {assign.status === "not_submitted" && (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                                            Belum Kumpul
                                          </span>
                                        )}
                                      </div>

                                      <h4 className="text-xs font-semibold text-foreground">{assign.title}</h4>
                                      {assign.instructions && (
                                        <p className="text-[11px] text-muted-foreground whitespace-pre-line line-clamp-2 leading-relaxed">
                                          {assign.instructions}
                                        </p>
                                      )}
                                    </div>

                                    <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                                      {assign.is_submitted ? (
                                        <span
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
                                          title="Otomatis selesai karena tugas sudah dikumpulkan"
                                        >
                                          <CheckCircle2 className="size-3.5" />
                                          <span>Selesai</span>
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            router.post(
                                              `/student/assignments/${assign.id}/toggle-complete`,
                                              {},
                                              { preserveScroll: true }
                                            )
                                          }
                                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                            assign.is_done
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                              : "bg-background text-muted-foreground border-border hover:text-foreground hover:border-primary/40"
                                          }`}
                                        >
                                          {assign.is_done ? (
                                            <CheckCircle2 className="size-3.5" />
                                          ) : (
                                            <Circle className="size-3.5" />
                                          )}
                                          <span>{assign.is_done ? "Selesai" : "Tandai Selesai"}</span>
                                        </button>
                                      )}

                                      <Link href={`/student/assignments/${assign.id}`}>
                                        <Button size="xs" variant="outline" className="text-xs font-semibold gap-1">
                                          <span>{assign.status === "not_submitted" ? "Kerjakan / Kumpul" : "Lihat Detail"}</span>
                                          <ArrowRight className="size-3" />
                                        </Button>
                                      </Link>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Linked Exams / Quizzes */}
                          {topic.exams.length > 0 && (
                            <div
                              className={`space-y-2 ${
                                topic.materials.length > 0 || topic.assignments.length > 0 ? "pt-2 border-t border-border/50" : ""
                              }`}
                            >
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                Kuis & Latihan Pertemuan ({topic.exams.length})
                              </span>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {topic.exams.map((ex) => (
                                  <div
                                    key={ex.id}
                                    className="p-3.5 rounded-lg border border-border bg-card shadow-2xs flex items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                        <MonitorPlay className="size-4" />
                                      </div>
                                      <div className="min-w-0">
                                        <h4 className="text-xs font-semibold text-foreground truncate">{ex.title}</h4>
                                        <p className="text-[11px] text-muted-foreground">
                                          Durasi {ex.duration_minutes} Menit
                                          {ex.final_score !== null ? ` • Nilai: ${ex.final_score}` : ""}
                                        </p>
                                      </div>
                                    </div>
                                    <Link href="/student/cbt">
                                      <Button size="xs" variant="outline" className="text-xs gap-1 shrink-0">
                                        <span>Buka Ujian</span>
                                        <ArrowRight className="size-3" />
                                      </Button>
                                    </Link>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </StudentLayout>
  )
}
