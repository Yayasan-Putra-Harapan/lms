import * as React from "react"
import { Head, Link } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { Badge } from "@/components/Badge"
import { BookOpen, ArrowRight, UserCheck, Layers, ClipboardList, Search, ChevronLeft, ChevronRight } from "lucide-react"

interface CourseItem {
  id: number
  subject_name: string
  subject_code: string
  teacher_name: string
  class_name: string
  published_topics_count: number
  pending_assignments_count: number
}

export default function StudentCoursesIndex({ courses = [] }: { courses: CourseItem[] }) {
  const [search, setSearch] = React.useState("")
  const [page, setPage] = React.useState(1)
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
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <BookOpen className="size-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-sm font-semibold text-foreground">Belum Ada Mata Pelajaran</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
            {search ? "Tidak ada mata pelajaran yang cocok dengan pencarian Anda." : "Anda belum terdaftar di rombongan belajar dengan mata pelajaran aktif."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedCourses.map((course) => (
            <Link
              key={course.id}
              href={`/student/courses/${course.id}`}
              className="rounded-xl border border-border bg-card p-5 shadow-2xs hover:border-primary/40 hover:shadow-xs transition-all flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="text-[11px] font-mono">
                    {course.subject_code}
                  </Badge>
                  <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                </div>

                <div>
                  <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                    {course.subject_name}
                  </h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                    <UserCheck className="size-3.5" />
                    <span>{course.teacher_name}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Layers className="size-3.5" />
                  <strong className="text-foreground">{course.published_topics_count}</strong> Pertemuan
                </span>
                {course.pending_assignments_count > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    <ClipboardList className="size-3" />
                    {course.pending_assignments_count} Tugas Belum Kumpul
                  </span>
                ) : (
                  <span className="text-[11px] text-emerald-600 font-medium">Semua Tugas Selesai</span>
                )}
              </div>
            </Link>
          ))}
          </div>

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
