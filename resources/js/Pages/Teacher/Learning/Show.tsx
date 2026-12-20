import * as React from "react"
import { Head, Link, router, useForm } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Users,
  Plus,
  FileText,
  Video,
  Link as LinkIcon,
  Trash2,
  Edit2,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
  Layers,
  Sparkles,
  MoreVertical,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Alert } from "@/components/Alert"
import { Modal } from "@/components/Modal"
import { ConfirmModal } from "@/components/ConfirmModal"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import { formatLocalDate, formatLocalDateTime } from "@/lib/date"

interface MaterialItem {
  id: number
  title: string
  type: "file" | "link"
  file_path?: string | null
  file_name?: string | null
  file_size?: number | null
  link_url?: string | null
  content?: string | null
}

interface AssignmentItem {
  id: number
  course_topic_id?: number
  title: string
  instructions?: string | null
  due_date: string
  formatted_due_date: string
  max_score: number
  file_path?: string | null
  file_name?: string | null
  allow_late_submission: boolean
  submissions_count: number
  total_students: number
}

interface TopicItem {
  id: number
  title: string
  order: number
  date?: string | null
  formatted_date?: string | null
  description?: string | null
  is_published: boolean
  materials: MaterialItem[]
  assignments: AssignmentItem[]
}

interface StudentItem {
  id: number
  name: string
  identifier?: string | null
  email: string
}

interface TeacherLearningShowProps {
  course: {
    id: number
    class_name: string
    class_level: string
    school_name: string
    subject_name: string
    subject_code: string
    total_students: number
  }
  topics: TopicItem[]
  students: StudentItem[]
}

export default function TeacherLearningShow({
  course,
  topics = [],
  students = [],
}: TeacherLearningShowProps) {
  const [activeTab, setActiveTab] = React.useState<"topics" | "assignments" | "students">("topics")
  const [collapsedTopics, setCollapsedTopics] = React.useState<Record<number, boolean>>({})
  const [openAddMenuId, setOpenAddMenuId] = React.useState<number | null>(null)
  const [openActionMenuId, setOpenActionMenuId] = React.useState<number | null>(null)

  const toggleTopic = (topicId: number) => {
    setCollapsedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }))
  }

  // Modals state
  const [topicModalOpen, setTopicModalOpen] = React.useState(false)
  const [editingTopic, setEditingTopic] = React.useState<TopicItem | null>(null)

  const [materialModalOpen, setMaterialModalOpen] = React.useState(false)
  const [selectedTopicForMaterial, setSelectedTopicForMaterial] = React.useState<TopicItem | null>(null)
  const [editingMaterial, setEditingMaterial] = React.useState<MaterialItem | null>(null)

  const [assignmentModalOpen, setAssignmentModalOpen] = React.useState(false)
  const [selectedTopicForAssignment, setSelectedTopicForAssignment] = React.useState<TopicItem | null>(null)
  const [editingAssignment, setEditingAssignment] = React.useState<AssignmentItem | null>(null)

  // Confirmation & Action Validation Modal State
  const [confirmModal, setConfirmModal] = React.useState<{
    open: boolean
    title: string
    message: string
    confirmText?: string
    variant?: "danger" | "warning" | "info" | "success"
    loading?: boolean
    onConfirm?: () => void
  }>({
    open: false,
    title: "",
    message: "",
  })

  // Forms
  const topicForm = useForm({
    title: "",
    order: topics.length + 1,
    date: formatLocalDate(),
    description: "",
    is_published: true,
  })

  const materialForm = useForm({
    title: "",
    type: "file" as "file" | "link",
    file: null as File | null,
    link_url: "",
    content: "",
  })

  const assignmentForm = useForm({
    title: "",
    instructions: "",
    due_date: "",
    max_score: 100,
    file: null as File | null,
    allow_late_submission: true,
  })

  // Open Topic Modal for Create/Edit
  const handleOpenTopicModal = (topic?: TopicItem) => {
    if (topic) {
      setEditingTopic(topic)
      topicForm.setData({
        title: topic.title,
        order: topic.order,
        date: topic.date || "",
        description: topic.description || "",
        is_published: topic.is_published,
      })
    } else {
      setEditingTopic(null)
      topicForm.setData({
        title: `Pertemuan ${topics.length + 1}`,
        order: topics.length + 1,
        date: formatLocalDate(),
        description: "",
        is_published: true,
      })
    }
    setTopicModalOpen(true)
  }

  const handleTopicSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingTopic) {
      topicForm.put(`/teacher/learning/topics/${editingTopic.id}`, {
        onSuccess: () => {
          setTopicModalOpen(false)
          topicForm.reset()
        },
      })
    } else {
      topicForm.post(`/teacher/learning/${course.id}/topics`, {
        onSuccess: () => {
          setTopicModalOpen(false)
          topicForm.reset()
        },
      })
    }
  }

  const handleDeleteTopic = (topic: TopicItem) => {
    setConfirmModal({
      open: true,
      title: "Hapus Pertemuan",
      message: `Apakah Anda yakin ingin menghapus "${topic.title}" beserta seluruh materi dan tugas di dalamnya? Seluruh data yang terkait akan terhapus secara permanen.`,
      confirmText: "Hapus Pertemuan",
      variant: "danger",
      onConfirm: () => {
        setConfirmModal((prev) => ({ ...prev, loading: true }))
        router.delete(`/teacher/learning/topics/${topic.id}`, {
          onFinish: () => {
            setConfirmModal((prev) => ({ ...prev, open: false, loading: false }))
          },
        })
      },
    })
  }

  // Material Modal Handlers
  const handleOpenMaterialModal = (topic: TopicItem, material?: MaterialItem) => {
    setSelectedTopicForMaterial(topic)
    if (material) {
      setEditingMaterial(material)
      materialForm.setData({
        title: material.title,
        type: material.type,
        file: null,
        link_url: material.link_url || "",
        content: material.content || "",
      })
    } else {
      setEditingMaterial(null)
      materialForm.reset()
      materialForm.setData({
        title: "",
        type: "file",
        file: null,
        link_url: "",
        content: "",
      })
    }
    setMaterialModalOpen(true)
  }

  const handleMaterialSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTopicForMaterial) return

    if (editingMaterial) {
      // In Inertia/Laravel, multipart PUT is submitted to endpoint via router.post with _method=PUT
      router.post(
        `/teacher/learning/materials/${editingMaterial.id}`,
        {
          _method: "PUT",
          title: materialForm.data.title,
          type: materialForm.data.type,
          file: materialForm.data.file,
          link_url: materialForm.data.link_url,
          content: materialForm.data.content,
        },
        {
          forceFormData: true,
          preserveScroll: true,
          onSuccess: () => {
            setMaterialModalOpen(false)
            setEditingMaterial(null)
            materialForm.reset()
          },
        }
      )
    } else {
      materialForm.post(`/teacher/learning/topics/${selectedTopicForMaterial.id}/materials`, {
        forceFormData: true,
        preserveScroll: true,
        onSuccess: () => {
          setMaterialModalOpen(false)
          setEditingMaterial(null)
          materialForm.reset()
        },
      })
    }
  }

  const handleDeleteMaterial = (material: MaterialItem) => {
    setConfirmModal({
      open: true,
      title: "Hapus Materi Pembelajaran",
      message: `Apakah Anda yakin ingin menghapus materi "${material.title}"? Berkas atau tautan terkait tidak akan dapat diakses lagi oleh siswa.`,
      confirmText: "Hapus Materi",
      variant: "danger",
      onConfirm: () => {
        setConfirmModal((prev) => ({ ...prev, loading: true }))
        router.delete(`/teacher/learning/materials/${material.id}`, {
          onFinish: () => {
            setConfirmModal((prev) => ({ ...prev, open: false, loading: false }))
          },
        })
      },
    })
  }

  // Assignment Modal Handlers
  const handleOpenAssignmentModal = (topic: TopicItem, assignment?: AssignmentItem) => {
    setSelectedTopicForAssignment(topic)
    if (assignment) {
      setEditingAssignment(assignment)
      const formattedDeadline = assignment.due_date ? assignment.due_date.slice(0, 16) : ""
      assignmentForm.setData({
        title: assignment.title,
        instructions: assignment.instructions || "",
        due_date: formattedDeadline,
        max_score: assignment.max_score,
        file: null,
        allow_late_submission: assignment.allow_late_submission,
      })
    } else {
      setEditingAssignment(null)
      assignmentForm.reset()
      const nextWeek = new Date()
      nextWeek.setDate(nextWeek.getDate() + 7)
      nextWeek.setHours(23, 59, 0, 0)
      const formattedDeadline = formatLocalDateTime(nextWeek)

      assignmentForm.setData({
        title: "",
        instructions: "",
        due_date: formattedDeadline,
        max_score: 100,
        file: null,
        allow_late_submission: true,
      })
    }
    setAssignmentModalOpen(true)
  }

  const handleAssignmentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTopicForAssignment) return

    if (editingAssignment) {
      router.post(
        `/teacher/learning/assignments/${editingAssignment.id}`,
        {
          _method: "PUT",
          title: assignmentForm.data.title,
          instructions: assignmentForm.data.instructions,
          due_date: assignmentForm.data.due_date,
          max_score: assignmentForm.data.max_score,
          file: assignmentForm.data.file,
          allow_late_submission: assignmentForm.data.allow_late_submission,
        },
        {
          forceFormData: true,
          preserveScroll: true,
          onSuccess: () => {
            setAssignmentModalOpen(false)
            setEditingAssignment(null)
            assignmentForm.reset()
          },
        }
      )
    } else {
      assignmentForm.post(`/teacher/learning/topics/${selectedTopicForAssignment.id}/assignments`, {
        forceFormData: true,
        preserveScroll: true,
        onSuccess: () => {
          setAssignmentModalOpen(false)
          setEditingAssignment(null)
          assignmentForm.reset()
        },
      })
    }
  }

  const handleDeleteAssignment = (assignment: AssignmentItem) => {
    setConfirmModal({
      open: true,
      title: "Hapus Tugas",
      message: `Apakah Anda yakin ingin menghapus tugas "${assignment.title}"? Seluruh pengumpulan dan penilaian siswa pada tugas ini juga akan terhapus secara permanen.`,
      confirmText: "Hapus Tugas",
      variant: "danger",
      onConfirm: () => {
        setConfirmModal((prev) => ({ ...prev, loading: true }))
        router.delete(`/teacher/learning/assignments/${assignment.id}`, {
          onFinish: () => {
            setConfirmModal((prev) => ({ ...prev, open: false, loading: false }))
          },
        })
      },
    })
  }

  // Gather all assignments across topics for the Assignments tab
  const allAssignments = topics.flatMap((t) =>
    t.assignments.map((a) => ({ ...a, topic_title: t.title, topic: t }))
  )

  const [studentSearch, setStudentSearch] = React.useState("")
  const filteredStudents = React.useMemo(() => {
    const q = studentSearch.trim().toLowerCase()
    if (!q) return students
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.identifier || "").toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    )
  }, [students, studentSearch])

  const assignmentPagination = useTablePagination(allAssignments, 10)
  const studentPagination = useTablePagination(filteredStudents, 10, [studentSearch])

  // Palette warna berulang untuk badge pertemuan (soft modern pastel-vibrant)
  const topicColorStyles = [
    "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60",
    "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
    "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
    "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
    "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
    "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60",
    "bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60",
    "bg-orange-50 text-orange-700 border-orange-200/80 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/60",
  ]

  const getTopicColor = (order: number) => {
    const idx = (Math.max(1, order) - 1) % topicColorStyles.length
    return topicColorStyles[idx]
  }

  return (
    <TeacherLayout
      title={`${course.subject_name} • ${course.class_name}`}
      subtitle={`${course.school_name} • Kode Mapel: ${course.subject_code} • ${course.total_students} Siswa`}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/teacher/learning">
            <Button size="xs" variant="outline" className="gap-1.5 text-xs">
              <ArrowLeft className="size-3.5" />
              <span>Semua Kelas</span>
            </Button>
          </Link>
          <Button
            size="xs"
            onClick={() => handleOpenTopicModal()}
            className="gap-1.5 text-xs font-semibold shadow-2xs"
          >
            <Plus className="size-3.5" />
            <span>Tambah Pertemuan</span>
          </Button>
        </div>
      }
    >
      <Head title={`${course.subject_name} - ${course.class_name}`} />

      <div className="space-y-6">
        {/* Minimalist Underline Navigation Tabs */}
        <div className="flex items-center gap-6 border-b border-border">
          <button
            type="button"
            onClick={() => setActiveTab("topics")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
              activeTab === "topics"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Alur Pertemuan ({topics.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("assignments")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
              activeTab === "assignments"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Rekap Penugasan ({allAssignments.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("students")}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
              activeTab === "students"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Daftar Siswa ({students.length})
          </button>
        </div>

        {/* Tab 1: Alur Pertemuan */}
        {activeTab === "topics" && (
          <div className="space-y-4">
            {topics.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-12 text-center bg-card">
                <Layers className="size-10 mx-auto text-muted-foreground/50 mb-3" />
                <h3 className="font-semibold text-md text-foreground">
                  Belum Ada Sesi Pertemuan
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4">
                  Mulailah dengan membuat sesi pertemuan pertama untuk kelas ini.
                </p>
                <Button size="sm" onClick={() => handleOpenTopicModal()} className="gap-1.5 text-xs font-semibold">
                  <Plus className="size-3.5" />
                  <span>Tambah Pertemuan</span>
                </Button>
              </div>
            ) : (
              topics.map((topic) => {
                const isCollapsed = !!collapsedTopics[topic.id]
                const totalItems = topic.materials.length + topic.assignments.length

                return (
                  <div
                    key={topic.id}
                    id={`topic-${topic.id}`}
                    className="rounded-xl border border-border bg-card overflow-visible transition-all scroll-mt-20"
                  >
                    {/* Minimalist Topic Header */}
                    <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTopic(topic.id)}
                        className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <span className="mt-1 text-muted-foreground group-hover:text-foreground transition-colors shrink-0">
                          {isCollapsed ? (
                            <ChevronDown className="size-4" />
                          ) : (
                            <ChevronUp className="size-4" />
                          )}
                        </span>
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-md font-semibold text-foreground truncate">
                              {topic.title}
                            </h3>
                            {topic.formatted_date && (
                              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                <Calendar className="size-3" />
                                {topic.formatted_date}
                              </span>
                            )}
                            {!topic.is_published && (
                              <Badge variant="secondary" className="text-[10px]">
                                Draf
                              </Badge>
                            )}
                          </div>
                          {!isCollapsed && topic.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2 max-w-3xl">
                              {topic.description}
                            </p>
                          )}
                        </div>
                      </button>

                      {/* Compact Actions: + Tambah Dropdown & More Menu */}
                      <div className="flex items-center gap-1.5 shrink-0 relative">
                        <div className="relative">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              setOpenAddMenuId(openAddMenuId === topic.id ? null : topic.id)
                              setOpenActionMenuId(null)
                            }}
                            className="text-xs gap-1"
                          >
                            <Plus className="size-3.5" />
                            <span>Tambah</span>
                            <ChevronDown className="size-3 text-muted-foreground" />
                          </Button>

                          {openAddMenuId === topic.id && (
                            <>
                              <div
                                className="fixed inset-0 z-10"
                                onClick={() => setOpenAddMenuId(null)}
                              />
                              <div className="absolute right-0 mt-1.5 w-44 rounded-lg border border-border bg-card shadow-md py-1 z-20 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenAddMenuId(null)
                                    handleOpenMaterialModal(topic)
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-muted/60 flex items-center gap-2 text-foreground cursor-pointer"
                                >
                                  <FileText className="size-3.5 text-primary" />
                                  <span>Tambah Materi</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenAddMenuId(null)
                                    handleOpenAssignmentModal(topic)
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-muted/60 flex items-center gap-2 text-foreground cursor-pointer"
                                >
                                  <Layers className="size-3.5 text-amber-600" />
                                  <span>Tambah Tugas</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>

                        <div className="relative">
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              setOpenActionMenuId(openActionMenuId === topic.id ? null : topic.id)
                              setOpenAddMenuId(null)
                            }}
                            className="size-7 p-0 text-muted-foreground hover:text-foreground"
                            title="Opsi Pertemuan"
                          >
                            <MoreVertical className="size-4" />
                          </Button>

                          {openActionMenuId === topic.id && (
                            <>
                              <div
                                className="fixed inset-0 z-10"
                                onClick={() => setOpenActionMenuId(null)}
                              />
                              <div className="absolute right-0 mt-1.5 w-40 rounded-lg border border-border bg-card shadow-md py-1 z-20 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenActionMenuId(null)
                                    handleOpenTopicModal(topic)
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-muted/60 flex items-center gap-2 text-foreground cursor-pointer"
                                >
                                  <Edit2 className="size-3.5 text-muted-foreground" />
                                  <span>Edit Pertemuan</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenActionMenuId(null)
                                    handleDeleteTopic(topic)
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-destructive/10 flex items-center gap-2 text-destructive cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" />
                                  <span>Hapus Pertemuan</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Topic Contents (Materials & Assignments - 2 Column Card Grid) */}
                    {!isCollapsed && (
                      <div className="border-t border-border/60 p-4 space-y-4">
                        {totalItems === 0 ? (
                          <p className="text-xs text-muted-foreground">
                            Belum ada materi atau tugas. Klik <span className="font-medium text-foreground">+ Tambah</span> untuk mengisi pertemuan ini.
                          </p>
                        ) : (
                          <>
                            {/* Sub-section: Materi Pembelajaran */}
                            {topic.materials.length > 0 && (
                              <div className="space-y-2">
                                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                  Materi & Sumber Belajar ({topic.materials.length})
                                </span>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                  {topic.materials.map((mat) => (
                                    <div
                                      key={mat.id}
                                      className="p-3 rounded-lg border border-border bg-card shadow-2xs hover:border-border/80 transition-all flex items-center justify-between gap-2.5 group"
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                          {mat.type === "file" ? (
                                            <FileText className="size-4" />
                                          ) : mat.type === "link" ? (
                                            <LinkIcon className="size-4" />
                                          ) : (
                                            <BookOpen className="size-4" />
                                          )}
                                        </div>
                                        <div className="space-y-1 min-w-0">
                                          <span className="text-xs font-semibold text-foreground block truncate" title={mat.title}>
                                            {mat.title}
                                          </span>

                                          {mat.type === "file" && mat.file_path && (
                                            <a
                                              href={mat.file_path}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="text-[11px] text-primary hover:underline inline-flex items-center gap-1 font-medium"
                                            >
                                              <Download className="size-3 shrink-0" />
                                              <span className="truncate max-w-[180px]">Unduh {mat.file_name}</span>
                                            </a>
                                          )}
                                          {mat.type === "link" && mat.link_url && (
                                            <a
                                              href={mat.link_url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="text-[11px] text-primary hover:underline inline-flex items-center gap-1 font-medium truncate max-w-[200px]"
                                            >
                                              <ExternalLink className="size-3 shrink-0" />
                                              <span className="truncate">{mat.link_url}</span>
                                            </a>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button
                                          size="xs"
                                          variant="ghost"
                                          onClick={() => handleOpenMaterialModal(topic, mat)}
                                          className="size-6 p-0 text-muted-foreground hover:text-foreground"
                                          title="Edit Materi"
                                        >
                                          <Edit2 className="size-3" />
                                        </Button>
                                        <Button
                                          size="xs"
                                          variant="ghost"
                                          onClick={() => handleDeleteMaterial(mat)}
                                          className="size-6 p-0 text-muted-foreground hover:text-destructive"
                                          title="Hapus Materi"
                                        >
                                          <Trash2 className="size-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Sub-section: Penugasan Siswa */}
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
                                        <div className="flex items-center justify-between">
                                          <Badge variant="outline" className="text-[10px] gap-1">
                                            <Clock className="size-2.5" />
                                            <span>Batas: {assign.formatted_due_date}</span>
                                          </Badge>
                                          <div className="flex items-center gap-1">
                                            <Button
                                              size="xs"
                                              variant="ghost"
                                              onClick={() => handleOpenAssignmentModal(topic, assign)}
                                              className="size-6 p-0 text-muted-foreground hover:text-foreground"
                                              title="Edit Tugas / Instruksi"
                                            >
                                              <Edit2 className="size-3" />
                                            </Button>
                                            <Button
                                              size="xs"
                                              variant="ghost"
                                              onClick={() => handleDeleteAssignment(assign)}
                                              className="size-6 p-0 text-muted-foreground hover:text-destructive"
                                              title="Hapus Tugas"
                                            >
                                              <Trash2 className="size-3" />
                                            </Button>
                                          </div>
                                        </div>

                                        <h4 className="text-xs font-semibold text-foreground truncate" title={assign.title}>
                                          {assign.title}
                                        </h4>

                                        {assign.instructions && (
                                          <p className="text-[11px] text-muted-foreground whitespace-pre-line line-clamp-3 leading-relaxed">
                                            {assign.instructions}
                                          </p>
                                        )}
                                      </div>

                                      <div className="pt-2 border-t border-border flex items-center justify-between">
                                        <div className="text-[11px] text-muted-foreground">
                                          Pengumpulan:{" "}
                                          <strong className="text-foreground font-semibold">
                                            {assign.submissions_count} / {assign.total_students}
                                          </strong>
                                        </div>

                                        <Link href={`/teacher/assignments/${assign.id}`}>
                                          <Button size="xs" variant="outline" className="text-xs font-semibold gap-1">
                                            <span>Periksa & Nilai</span>
                                            <ArrowRight className="size-3" />
                                          </Button>
                                        </Link>
                                      </div>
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
              })
            )}
          </div>
        )}

        {/* Tab 2: Rekap Seluruh Penugasan */}
        {activeTab === "assignments" && (
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="p-4 border-b border-border">
              <h3 className="text-md font-semibold tracking-tight text-foreground">
                Rekap Seluruh Penugasan Kelas {course.class_name}
              </h3>
              <p className="text-xs text-muted-foreground">
                Daftar semua penugasan dari pertemuan 1 hingga akhir beserta status pengumpulannya
              </p>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tugas</TableHead>
                    <TableHead>Pertemuan</TableHead>
                    <TableHead>Batas Waktu</TableHead>
                    <TableHead className="text-center">Skor Maks</TableHead>
                    <TableHead className="text-center">Terkumpul</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignmentPagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                        Belum ada penugasan yang dibuat pada kelas ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    assignmentPagination.paginatedItems.map((assign) => (
                      <TableRow key={assign.id}>
                        <TableCell className="font-semibold text-xs text-foreground">
                          {assign.title}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {assign.topic_title}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {assign.formatted_due_date}
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs">
                          {assign.max_score}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-xs">
                            {assign.submissions_count} / {assign.total_students}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => handleOpenAssignmentModal(assign.topic, assign)}
                              className="size-7 p-0 text-muted-foreground hover:text-foreground"
                              title="Edit Tugas"
                            >
                              <Edit2 className="size-3.5" />
                            </Button>
                            <Link href={`/teacher/assignments/${assign.id}`}>
                              <Button size="xs" variant="outline" className="text-xs gap-1 font-semibold">
                                <span>Periksa</span>
                                <ArrowRight className="size-3" />
                              </Button>
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <TablePagination
              page={assignmentPagination.page}
              totalPages={assignmentPagination.totalPages}
              totalItems={assignmentPagination.totalItems}
              perPage={assignmentPagination.perPage}
              startItem={assignmentPagination.startItem}
              endItem={assignmentPagination.endItem}
              onPageChange={assignmentPagination.setPage}
              onPerPageChange={assignmentPagination.setPerPage}
            />
          </div>
        )}

        {/* Tab 3: Daftar Siswa Kelas */}
        {activeTab === "students" && (
          <div className="rounded-xl border border-border bg-card shadow-xs">
            <div className="p-4 border-b border-border rounded-t-xl">
              <h3 className="text-md font-semibold tracking-tight text-foreground">
                Daftar Siswa Terdaftar ({students.length} Siswa)
              </h3>
              <p className="text-xs text-muted-foreground">
                Peserta didik yang mengikuti mata pelajaran {course.subject_name} di {course.class_name}
              </p>
            </div>

            <div className="px-4 py-3 border-b border-border bg-muted/10">
              <TableToolbar
                searchValue={studentSearch}
                onSearchChange={setStudentSearch}
                searchPlaceholder="Cari nama, NISN, atau email siswa..."
              />
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">No</TableHead>
                    <TableHead>Nama Siswa</TableHead>
                    <TableHead>NISN</TableHead>
                    <TableHead>Email</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentPagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-xs text-muted-foreground">
                        Tidak ditemukan siswa yang cocok dengan pencarian.
                      </TableCell>
                    </TableRow>
                  ) : (
                    studentPagination.paginatedItems.map((student, index) => (
                      <TableRow key={student.id}>
                        <TableCell className="text-center font-mono text-xs text-muted-foreground">
                          {studentPagination.startItem + index}
                        </TableCell>
                        <TableCell className="font-semibold text-xs text-foreground">
                          {student.name}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {student.identifier || "-"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {student.email}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <TablePagination
              page={studentPagination.page}
              totalPages={studentPagination.totalPages}
              totalItems={studentPagination.totalItems}
              perPage={studentPagination.perPage}
              startItem={studentPagination.startItem}
              endItem={studentPagination.endItem}
              onPageChange={studentPagination.setPage}
              onPerPageChange={studentPagination.setPerPage}
            />
          </div>
        )}
      </div>

      {/* Modal 1: Tambah / Edit Sesi Pertemuan */}
      <Modal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        maxWidth="2xl"
        title={editingTopic ? "Edit Sesi Pertemuan" : "Tambah Pertemuan Baru"}
        description="Atur urutan, tanggal pembelajaran, dan ringkasan capaian materi."
      >
        <form onSubmit={handleTopicSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-1 space-y-1">
              <label htmlFor="order" className="text-xs font-medium text-foreground">
                Pertemuan ke-
              </label>
              <input
                id="order"
                type="number"
                min="1"
                required
                value={topicForm.data.order}
                onChange={(e) => topicForm.setData("order", Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>

            <div className="sm:col-span-3 space-y-1">
              <label htmlFor="title" className="text-xs font-medium text-foreground">
                Judul Pertemuan / Topik
              </label>
              <input
                id="title"
                type="text"
                required
                placeholder="Contoh: Pertemuan 1: Bilangan Bulat"
                value={topicForm.data.title}
                onChange={(e) => topicForm.setData("title", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="date" className="text-xs font-medium text-foreground">
              Tanggal Pelaksanaan (Opsional)
            </label>
            <input
              id="date"
              type="date"
              value={topicForm.data.date}
              onChange={(e) => topicForm.setData("date", e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="description" className="text-xs font-medium text-foreground">
              Deskripsi / Capaian Pembelajaran (Opsional)
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder="Jelaskan ringkasan materi atau tujuan pembelajaran pada sesi ini..."
              value={topicForm.data.description}
              onChange={(e) => topicForm.setData("description", e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setTopicModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={topicForm.processing} className="font-semibold">
              {editingTopic ? "Simpan Perubahan" : "Buat Pertemuan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Tambah / Edit Materi Pembelajaran */}
      <Modal
        open={materialModalOpen}
        onClose={() => {
          setMaterialModalOpen(false)
          setEditingMaterial(null)
        }}
        maxWidth="2xl"
        title={
          editingMaterial
            ? `Edit Materi: ${editingMaterial.title}`
            : `Tambah Materi (${selectedTopicForMaterial?.title})`
        }
        description={
          editingMaterial
            ? "Perbarui judul, file dokumen atau tautan luar, beserta arahan untuk siswa."
            : "Unggah dokumen PDF/Doc/PPT atau bagikan link video/web, disertai arahan instruksi."
        }
      >
        <form onSubmit={handleMaterialSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="mat-title" className="text-xs font-medium text-foreground">
              Judul Materi *
            </label>
            <input
              id="mat-title"
              type="text"
              required
              placeholder="Contoh: Modul Ajar Bab 1: Bilangan Bulat"
              value={materialForm.data.title}
              onChange={(e) => materialForm.setData("title", e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="mat-type" className="text-xs font-medium text-foreground">
              Tipe Materi *
            </label>
            <select
              id="mat-type"
              value={materialForm.data.type}
              onChange={(e) => materialForm.setData("type", e.target.value as "file" | "link")}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background cursor-pointer"
            >
              <option value="file">File Dokumen (PDF, Word, PPT, Excel, Max 20MB)</option>
              <option value="link">Tautan Luar (YouTube, Google Drive, Canva, Website)</option>
            </select>
          </div>

          {materialForm.data.type === "file" && (
            <div className="space-y-1">
              <label htmlFor="mat-file" className="text-xs font-medium text-foreground">
                Pilih File Dokumen {editingMaterial && "(Kosongkan jika tidak ingin mengganti file)"}
              </label>
              <input
                id="mat-file"
                type="file"
                required={!editingMaterial}
                onChange={(e) => materialForm.setData("file", e.target.files ? e.target.files[0] : null)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
              {editingMaterial && editingMaterial.file_name && (
                <p className="text-[11px] text-muted-foreground">
                  File saat ini: <span className="font-semibold text-foreground">{editingMaterial.file_name}</span>
                </p>
              )}
              <span className="text-[10px] text-muted-foreground">Maksimal 20 MB.</span>
            </div>
          )}

          {materialForm.data.type === "link" && (
            <div className="space-y-1">
              <label htmlFor="mat-link" className="text-xs font-medium text-foreground">
                URL / Tautan Luar *
              </label>
              <input
                id="mat-link"
                type="url"
                required
                placeholder="https://www.youtube.com/... atau https://drive.google.com/..."
                value={materialForm.data.link_url}
                onChange={(e) => materialForm.setData("link_url", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setMaterialModalOpen(false)
                setEditingMaterial(null)
              }}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" loading={materialForm.processing} className="font-semibold">
              {editingMaterial ? "Simpan Perubahan" : "Simpan Materi"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Buat / Edit Penugasan */}
      <Modal
        open={assignmentModalOpen}
        onClose={() => {
          setAssignmentModalOpen(false)
          setEditingAssignment(null)
        }}
        maxWidth="2xl"
        title={
          editingAssignment
            ? `Edit Penugasan: ${editingAssignment.title}`
            : `Buat Penugasan Siswa (${selectedTopicForAssignment?.title})`
        }
        description={
          editingAssignment
            ? "Perbarui judul, tenggat waktu, instruksi pengerjaan, atau lampiran soal."
            : "Tentukan instruksi tugas, tenggat waktu pengumpulan, dan bobot nilai."
        }
      >
        <form onSubmit={handleAssignmentSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="assign-title" className="text-xs font-medium text-foreground">
              Judul Tugas / Latihan
            </label>
            <input
              id="assign-title"
              type="text"
              required
              placeholder="Contoh: Latihan 1: Soal Cerita Operasi Hitung"
              value={assignmentForm.data.title}
              onChange={(e) => assignmentForm.setData("title", e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="assign-due" className="text-xs font-medium text-foreground">
                Tenggat Waktu (Deadline)
              </label>
              <input
                id="assign-due"
                type="datetime-local"
                required
                value={assignmentForm.data.due_date}
                onChange={(e) => assignmentForm.setData("due_date", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="assign-score" className="text-xs font-medium text-foreground">
                Nilai Maksimal
              </label>
              <input
                id="assign-score"
                type="number"
                min="10"
                max="100"
                required
                value={assignmentForm.data.max_score}
                onChange={(e) => assignmentForm.setData("max_score", Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="assign-inst" className="text-xs font-medium text-foreground">
                Instruksi / Petunjuk Pengerjaan
              </label>
              <span className="text-[10px] text-muted-foreground">
                Mendukung paragraf &amp; daftar nomor (1., 2., dst.)
              </span>
            </div>
            <textarea
              id="assign-inst"
              rows={7}
              placeholder={"Silakan kerjakan tugas berikut dengan ketentuan:\n1. ...\n2. ...\n3. ..."}
              value={assignmentForm.data.instructions}
              onChange={(e) => assignmentForm.setData("instructions", e.target.value)}
              className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y min-h-[160px] leading-relaxed"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="assign-file" className="text-xs font-medium text-foreground">
              Lampiran Soal (Opsional)
            </label>
            <input
              id="assign-file"
              type="file"
              onChange={(e) => assignmentForm.setData("file", e.target.files ? e.target.files[0] : null)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
            {editingAssignment && editingAssignment.file_name && (
              <p className="text-[11px] text-muted-foreground mt-1">
                Lampiran saat ini: <span className="font-semibold text-foreground">{editingAssignment.file_name}</span>
              </p>
            )}
            <span className="text-[10px] text-muted-foreground">Maksimal 20 MB (PDF, Word, Excel, Gambar).</span>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              id="late-check"
              type="checkbox"
              checked={assignmentForm.data.allow_late_submission}
              onChange={(e) => assignmentForm.setData("allow_late_submission", e.target.checked)}
              className="rounded border-input text-primary focus:ring-primary"
            />
            <label htmlFor="late-check" className="text-xs text-foreground cursor-pointer">
              Perbolehkan siswa mengumpulkan setelah tenggat waktu (diberi tanda terlambat)
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setAssignmentModalOpen(false)
                setEditingAssignment(null)
              }}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" loading={assignmentForm.processing} className="font-semibold">
              {editingAssignment ? "Simpan Perubahan" : "Terbitkan Tugas"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Action Validation / Confirmation Modal */}
      <ConfirmModal
        open={confirmModal.open}
        onClose={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        variant={confirmModal.variant}
        loading={confirmModal.loading}
      />
    </TeacherLayout>
  )
}
