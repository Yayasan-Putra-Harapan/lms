import * as React from "react"
import { Head, Link, router } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { EmptyState } from "@/components/EmptyState"
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Link2,
  BookOpen,
} from "lucide-react"

interface MaterialItem {
  id: number
  title: string
  type: "file" | "link" | "text"
  file_name: string | null
  file_size: number | null
  file_url: string | null
  link_url: string | null
  content: string | null
  is_completed: boolean
}

interface ModuleItem {
  id: number
  title: string
  description: string | null
  order: number
  materials: MaterialItem[]
}

interface Props {
  training: {
    id: number
    title: string
    description: string | null
    category: string
    category_label: string
    status: "published" | "closed"
    status_label: string
    owner_label: string
    formatted_schedule: string
    total_materials: number
    completed_materials: number
    progress_percent: number
    completed_at: string | null
  }
  modules: ModuleItem[]
}

function formatFileSize(bytes: number | null) {
  if (!bytes) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function TeacherTrainingShow({ training, modules = [] }: Props) {
  const [togglingId, setTogglingId] = React.useState<number | null>(null)
  const isClosed = training.status === "closed"

  const handleToggleComplete = (materialId: number) => {
    setTogglingId(materialId)
    router.post(
      `/teacher/trainings/materials/${materialId}/toggle-complete`,
      {},
      {
        preserveScroll: true,
        onFinish: () => setTogglingId(null),
      }
    )
  }

  return (
    <TeacherLayout
      title={training.title}
      subtitle={`${training.owner_label} • ${training.formatted_schedule}`}
    >
      <Head title={`${training.title} - Pelatihan Guru`} />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/teacher/trainings">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card">
              <ArrowLeft className="size-3.5" />
              <span>Kembali ke Daftar Pelatihan</span>
            </Button>
          </Link>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {training.category_label}
            </Badge>
            {training.completed_at ? (
              <Badge variant="default" className="gap-1 text-xs">
                <CheckCircle2 className="size-3.5" />
                <span>Selesai {training.completed_at}</span>
              </Badge>
            ) : isClosed ? (
              <Badge variant="secondary" className="text-xs">
                Pelatihan Ditutup
              </Badge>
            ) : null}
          </div>
        </div>

        {/* Summary Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="size-3.5" />
                  {training.owner_label}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5" />
                  {training.formatted_schedule}
                </span>
              </div>
              {training.description && (
                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed pt-1 whitespace-pre-line">
                  {training.description}
                </p>
              )}
            </div>

            <div className="sm:w-56 shrink-0 space-y-1.5 rounded-lg border border-border/80 bg-muted/20 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Progres Anda</span>
                <strong className="text-foreground">{training.progress_percent}%</strong>
              </div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${training.progress_percent}%` }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                {training.completed_materials} dari {training.total_materials} materi selesai
              </p>
            </div>
          </div>
        </div>

        {/* Modules & Materials */}
        {modules.length === 0 ? (
          <EmptyState
            icon={<Layers className="size-6" />}
            title="Belum Ada Modul Dipublikasikan"
            description="Penyelenggara belum memublikasikan modul materi untuk pelatihan ini."
          />
        ) : (
          <div className="space-y-4">
            {modules.map((mod) => (
              <div
                key={mod.id}
                className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs"
              >
                <div className="px-5 py-3.5 border-b border-border/80 bg-muted/20">
                  <h3 className="text-sm font-bold text-foreground">{mod.title}</h3>
                  {mod.description && (
                    <p className="text-xs text-muted-foreground mt-0.5">{mod.description}</p>
                  )}
                </div>

                <div className="divide-y divide-border/60">
                  {mod.materials.length === 0 ? (
                    <p className="px-5 py-4 text-xs text-muted-foreground italic">
                      Belum ada materi di modul ini.
                    </p>
                  ) : (
                    mod.materials.map((mat) => (
                      <div key={mat.id} className="p-5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`size-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                                mat.is_completed
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-primary/10 text-primary"
                              }`}
                            >
                              {mat.type === "file" ? (
                                <FileText className="size-4" />
                              ) : mat.type === "link" ? (
                                <Link2 className="size-4" />
                              ) : (
                                <BookOpen className="size-4" />
                              )}
                            </div>

                            <div className="min-w-0 space-y-1">
                              <h4 className="text-sm font-semibold text-foreground">{mat.title}</h4>
                              {mat.type === "file" && mat.file_name && (
                                <p className="text-xs text-muted-foreground">
                                  {mat.file_name}
                                  {mat.file_size ? ` • ${formatFileSize(mat.file_size)}` : ""}
                                </p>
                              )}
                              {mat.type === "link" && mat.link_url && (
                                <p className="text-xs text-muted-foreground break-all">
                                  {mat.link_url}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            {mat.type === "file" && mat.file_url && (
                              <a href={mat.file_url}>
                                <Button size="xs" variant="outline" className="gap-1.5 text-xs">
                                  <Download className="size-3.5" />
                                  <span>Unduh File</span>
                                </Button>
                              </a>
                            )}
                            {mat.type === "link" && mat.link_url && (
                              <a href={mat.link_url} target="_blank" rel="noopener noreferrer">
                                <Button size="xs" variant="outline" className="gap-1.5 text-xs">
                                  <ExternalLink className="size-3.5" />
                                  <span>Buka Tautan</span>
                                </Button>
                              </a>
                            )}
                            <Button
                              size="xs"
                              variant={mat.is_completed ? "outline" : "default"}
                              disabled={isClosed || togglingId === mat.id}
                              onClick={() => handleToggleComplete(mat.id)}
                              className="gap-1.5 text-xs font-medium"
                            >
                              {mat.is_completed ? (
                                <>
                                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                                  <span>Selesai</span>
                                </>
                              ) : (
                                <>
                                  <Circle className="size-3.5" />
                                  <span>Tandai Selesai</span>
                                </>
                              )}
                            </Button>
                          </div>
                        </div>

                        {mat.content && (
                          <div className="rounded-lg border border-border/70 bg-muted/20 p-3.5 text-xs text-foreground/90 whitespace-pre-line leading-relaxed sm:ml-11">
                            {mat.content}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherLayout>
  )
}
