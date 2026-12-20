import * as React from "react"
import { Head, Link, usePage } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import {
  BookOpen,
  GraduationCap,
  Users,
  FileText,
  Calendar,
  Clock,
  Sparkles,
  ArrowRight,
  Plus,
  Layers,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"
import { EmptyState } from "@/components/EmptyState"
import { PageProps } from "@/types"

interface CourseItem {
  id: number
  class_id: number
  class_name: string
  class_level: string
  school_name: string
  subject_id: number
  subject_name: string
  subject_code: string
  students_count: number
  topics_count: number
  assignments_count: number
  schedules?: Array<{
    day: string
    time: string
    room: string
  }>
}

interface TeacherLearningIndexProps {
  courses: CourseItem[]
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
}

function formatClassBadgeName(className: string): string {
  return className
    .replace(/\s*\([^)]*(?:\d{4}|ganjil|genap)[^)]*\)\s*$/i, "")
    .trim()
}

export default function TeacherLearningIndex({
  courses = [],
  activeAcademicYear,
}: TeacherLearningIndexProps) {
  const { props } = usePage<PageProps>()
  const user = props.auth.user

  return (
    <TeacherLayout
      title="Manajemen Pembelajaran"
      subtitle="Ruang kelas mata pelajaran, pengelolaan pertemuan, materi ajar, dan penugasan siswa"
      actions={
        activeAcademicYear && (
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5">
            <Calendar className="size-3.5 text-primary" />
            <span>
              {activeAcademicYear.nama.toLowerCase().includes("semester")
                ? activeAcademicYear.nama
                : `Semester ${activeAcademicYear.semester} (${activeAcademicYear.nama})`}
            </span>
          </Badge>
        )
      }
    >
      <Head title="Manajemen Pembelajaran" />

      <div className="space-y-6">
        {/* Course Grid */}
        {courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="size-6" />}
            title="Belum Ada Alokasi Mengajar"
            description="Anda belum memiliki jadwal mengampu mata pelajaran di semester aktif ini. Silakan hubungi administrator sekolah untuk penugasan mengajar."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map((course) => (
              <Link
                key={course.id}
                href={`/teacher/learning/${course.id}`}
                className="group block rounded-xl border border-border bg-card p-5 shadow-xs hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary" className="text-xs font-normal truncate max-w-[68%]">
                      {formatClassBadgeName(course.class_name)}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary transition-colors">
                      <span>Masuk Kelas</span>
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                      {course.subject_name}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Kode: {course.subject_code} • Tingkat {course.class_level} • {course.school_name}
                    </p>
                  </div>

                  {course.schedules && course.schedules.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {course.schedules.slice(0, 2).map((sch, idx) => (
                        <span
                          key={`${sch.day}-${sch.time}-${idx}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted/60 text-[11px] text-muted-foreground"
                        >
                          <Clock className="size-3 text-primary/80 shrink-0" />
                          <span>
                            {sch.day}, {sch.time}
                          </span>
                        </span>
                      ))}
                      {course.schedules.length > 2 && (
                        <span className="text-[11px] text-muted-foreground">
                          +{course.schedules.length - 2} jadwal
                        </span>
                      )}
                    </div>
                  )}

                  {/* Course stats */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/50 text-center">
                    <div className="p-2 rounded-lg bg-muted/30">
                      <span className="text-[10px] text-muted-foreground uppercase block">Siswa</span>
                      <strong className="text-xs text-foreground font-semibold">{course.students_count}</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-muted/30">
                      <span className="text-[10px] text-muted-foreground uppercase block">Pertemuan</span>
                      <strong className="text-xs text-foreground font-semibold">{course.topics_count}</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-muted/30">
                      <span className="text-[10px] text-muted-foreground uppercase block">Tugas</span>
                      <strong className="text-xs text-foreground font-semibold">{course.assignments_count}</strong>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </TeacherLayout>
  )
}
