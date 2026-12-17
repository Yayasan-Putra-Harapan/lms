import * as React from "react"
import { Head } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { CourseCard, CoursePreviewData, CoursePreviewDialog, CourseScheduleSlot } from "@/components/CourseCard"
import { EmptyState } from "@/components/EmptyState"
import { BookOpen, Search, ChevronLeft, ChevronRight } from "lucide-react"

interface CourseItem {
  id: number
  subject_name: string
  subject_code: string
  teacher_name: string
  class_name: string
  published_topics_count: number
  pending_assignments_count: number
  schedules?: CourseScheduleSlot[]
}

export default function StudentCoursesIndex({ courses = [] }: { courses: CourseItem[] }) {
  const [search, setSearch] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [previewCourse, setPreviewCourse] = React.useState<CoursePreviewData | null>(null)
  const perPage = 9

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
  }, [search])

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / perPage))
  const paginatedCourses = filteredCourses.slice((page - 1) * perPage, page * perPage)

  return (
    <StudentLayout
      title="Mata Pelajaran"
      subtitle="Pilih mata pelajaran untuk mengakses materi pembelajaran, tugas, dan kuis."
    >
      <Head title="Mata Pelajaran" />

      <div className="space-y-5">
        {courses.length > 0 && (
          <div className="relative max-w-sm">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Cari mata pelajaran, kode, atau guru..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-input bg-card"
            />
          </div>
        )}

      {paginatedCourses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title="Belum Ada Mata Pelajaran"
          description={
            search
              ? "Tidak ada mata pelajaran yang cocok dengan pencarian Anda."
              : "Anda belum terdaftar di rombongan belajar dengan mata pelajaran aktif."
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedCourses.map((course) => (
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
                meta={
                  course.pending_assignments_count > 0
                    ? `${course.published_topics_count} Pertemuan • ${course.pending_assignments_count} Tugas`
                    : `${course.published_topics_count} Pertemuan`
                }
              />
            ))}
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
