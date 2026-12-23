import * as React from "react"
import { Head, router } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { CourseCard, CoursePreviewData, CoursePreviewDialog, CourseScheduleSlot } from "@/components/CourseCard"
import { EmptyState } from "@/components/EmptyState"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/Select"
import { BookOpen, Calendar, ChevronLeft, ChevronRight, Search } from "lucide-react"

interface CourseItem {
  id: number
  subject_name: string
  subject_code: string
  teacher_name: string
  class_name: string
  academic_year?: string | null
  is_archived?: boolean
  published_topics_count: number
  pending_assignments_count: number
  schedules?: CourseScheduleSlot[]
}

interface AcademicYearOption {
  id: number
  nama: string
  semester: string
  is_aktif: boolean
}

interface Props {
  courses: CourseItem[]
  academicYears?: AcademicYearOption[]
  selectedAcademicYearId?: string
}

export default function StudentCoursesIndex({
  courses = [],
  academicYears = [],
  selectedAcademicYearId = "all",
}: Props) {
  const [search, setSearch] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [previewCourse, setPreviewCourse] = React.useState<CoursePreviewData | null>(null)
  const perPage = 9

  const handleAcademicYearChange = (value: string | null) => {
    if (!value || value === selectedAcademicYearId) return
    setPage(1)
    router.get(
      "/student/courses",
      { academic_year_id: value },
      { preserveState: true, preserveScroll: true }
    )
  }

  const formatAcademicYearLabel = (year: AcademicYearOption) => {
    const base = year.nama.toLowerCase().includes("semester")
      ? year.nama.replace(/^Tahun Ajaran\s+/i, "")
      : `${year.nama} (${year.semester})`
    return year.is_aktif ? `${base} • Aktif` : `${base} • Arsip`
  }

  const formatAcademicYearBase = (year: AcademicYearOption) => {
    return year.nama.toLowerCase().includes("semester")
      ? year.nama.replace(/^Tahun Ajaran\s+/i, "")
      : `${year.nama} (${year.semester})`
  }

  const selectedYearLabel = React.useMemo(() => {
    if (selectedAcademicYearId === "all") {
      return "Semua Tahun Ajaran"
    }
    const found = academicYears.find((y) => String(y.id) === selectedAcademicYearId)
    return found ? formatAcademicYearLabel(found) : "Pilih Tahun Ajaran"
  }, [academicYears, selectedAcademicYearId])

  const filteredCourses = courses.filter((c) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      c.subject_name.toLowerCase().includes(q) ||
      c.subject_code.toLowerCase().includes(q) ||
      c.teacher_name.toLowerCase().includes(q)
    )
  })

  React.useEffect(() => {
    setPage(1)
  }, [search, selectedAcademicYearId])

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / perPage))
  const paginatedCourses = filteredCourses.slice((page - 1) * perPage, page * perPage)

  const selectedYear = academicYears.find((y) => String(y.id) === selectedAcademicYearId)
  const isViewingArchive = selectedYear ? !selectedYear.is_aktif : false

  return (
    <StudentLayout
      title="Mata Pelajaran"
      subtitle="Pilih mata pelajaran untuk mengakses materi pembelajaran, tugas, dan kuis, termasuk arsip tahun ajaran sebelumnya."
    >
      <Head title="Mata Pelajaran" />

      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Cari mata pelajaran, kode, atau guru..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-input bg-card"
            />
          </div>

          {academicYears.length > 0 && (
            <div className="self-start sm:self-center">
              <Select
                value={selectedAcademicYearId}
                onValueChange={handleAcademicYearChange}
              >
                <SelectTrigger
                  aria-label="Filter Tahun Ajaran"
                  className="h-[34px] min-w-[230px] gap-2 rounded-lg border-input bg-card px-3 text-xs font-medium text-foreground shadow-2xs hover:bg-muted/50 focus-visible:border-primary focus-visible:ring-primary/20"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Calendar className="size-3.5 shrink-0 text-primary" />
                    <SelectValue className="truncate text-xs">
                      {() => selectedYearLabel}
                    </SelectValue>
                  </div>
                </SelectTrigger>
                <SelectContent
                  align="end"
                  sideOffset={6}
                  alignItemWithTrigger={false}
                  className="w-auto min-w-(--anchor-width) max-w-[min(90vw,400px)] rounded-xl border border-border bg-card p-1.5 shadow-lg ring-0"
                >
                  {academicYears.map((year) => (
                    <SelectItem
                      key={year.id}
                      value={String(year.id)}
                      className="cursor-pointer rounded-lg py-2 pr-8 pl-2.5 text-xs font-medium text-foreground data-[highlighted]:bg-muted data-[highlighted]:text-foreground"
                    >
                      <span className="flex items-center gap-2">
                        <span className="truncate">{formatAcademicYearBase(year)}</span>
                        <span
                          className={
                            year.is_aktif
                              ? "inline-flex items-center rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary"
                              : "inline-flex items-center rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                          }
                        >
                          {year.is_aktif ? "Aktif" : "Arsip"}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                  <SelectSeparator className="my-1 bg-border" />
                  <SelectItem
                    value="all"
                    className="cursor-pointer rounded-lg py-2 pr-8 pl-2.5 text-xs font-medium text-foreground data-[highlighted]:bg-muted data-[highlighted]:text-foreground"
                  >
                    Semua Tahun Ajaran
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {paginatedCourses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="size-6" />}
            title={
              isViewingArchive
                ? "Tidak Ada Arsip Mata Pelajaran"
                : "Belum Ada Mata Pelajaran"
            }
            description={
              search
                ? "Tidak ada mata pelajaran yang cocok dengan pencarian Anda."
                : isViewingArchive
                  ? "Tidak ditemukan riwayat mata pelajaran Anda pada tahun ajaran yang dipilih."
                  : "Anda belum terdaftar di rombongan belajar dengan mata pelajaran aktif."
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedCourses.map((course) => {
                const baseMeta =
                  course.pending_assignments_count > 0
                    ? `${course.published_topics_count} Pertemuan • ${course.pending_assignments_count} Tugas`
                    : `${course.published_topics_count} Pertemuan`

                return (
                  <CourseCard
                    key={course.id}
                    href={`/student/courses/${course.id}`}
                    code={course.subject_code}
                    title={course.subject_name}
                    teacherName={course.teacher_name}
                    schedules={course.schedules}
                    onPreview={() =>
                      setPreviewCourse({
                        id: course.id,
                        href: `/student/courses/${course.id}`,
                        code: course.subject_code,
                        title: course.subject_name,
                        teacherName: course.teacher_name,
                        className: course.class_name,
                        publishedTopicsCount: course.published_topics_count,
                        pendingAssignmentsCount: course.pending_assignments_count,
                        schedules: course.schedules,
                      })
                    }
                    meta={course.is_archived ? `${baseMeta} • Arsip` : baseMeta}
                  />
                )
              })}
            </div>

            <CoursePreviewDialog
              course={previewCourse}
              onClose={() => setPreviewCourse(null)}
            />

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
                <span>
                  Halaman <strong className="text-foreground">{page}</strong> dari {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="size-3.5" />
                    <span>Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </StudentLayout>
  )
}
