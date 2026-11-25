import * as React from "react"
import { Head, Link, usePage } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import {
  BookOpen,
  GraduationCap,
  Users,
  FileText,
  Calendar,
  Sparkles,
  ArrowRight,
  Plus,
  Layers,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"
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
}

interface TeacherLearningIndexProps {
  courses: CourseItem[]
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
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
              Semester {activeAcademicYear.semester} ({activeAcademicYear.nama})
            </span>
          </Badge>
        )
      }
    >
      <Head title="Manajemen Pembelajaran" />

      <div className="space-y-6">
        {/* Hero Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Kelas & Mata Pelajaran yang Anda Ampu
              </h2>
              <p className="text-sm text-muted-foreground max-w-2xl">
                Pilih ruang kelas di bawah ini untuk mengatur alur pertemuan mingguan, mengunggah modul/materi belajar, dan memberikan penugasan bagi siswa.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-muted/30 text-left shrink-0">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Total Alokasi Mengajar
              </span>
              <div className="text-xl font-bold text-foreground">
                {courses.length} Ruang Kelas
              </div>
            </div>
          </div>
        </div>

        {/* Course Grid */}
        {courses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center bg-card">
            <BookOpen className="size-12 mx-auto text-muted-foreground/60 mb-3" />
            <h3 className="font-semibold text-base text-foreground">
              Belum Ada Alokasi Mengajar
            </h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
              Anda belum memiliki jadwal mengampu mata pelajaran di semester aktif ini. Silakan hubungi administrator sekolah untuk penugasan mengajar.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map((course) => (
              <Link
                key={course.id}
                href={`/teacher/learning/${course.id}`}
                className="group block rounded-xl border border-border bg-card p-5 shadow-xs hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-xs font-normal">
                      {course.class_name}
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
