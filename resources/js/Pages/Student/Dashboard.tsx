import * as React from "react"
import { Head, Link, usePage } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  GraduationCap,
  UserCheck,
  CheckCircle2,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"
import { CourseCard, CoursePreviewData, CoursePreviewDialog, CourseScheduleSlot } from "@/components/CourseCard"
import { SectionCard } from "@/components/SectionCard"
import { EmptyState } from "@/components/EmptyState"
import { PageProps } from "@/types"

interface ClassSubject {
  course_id: number
  subject_id: number
  subject_name: string
  subject_code: string
  teacher_name: string
  class_name?: string
  published_topics_count?: number
  schedules?: CourseScheduleSlot[]
}

interface AttendanceSummary {
  total_sessions: number
  present_count: number
  sick_count: number
  permit_count: number
  absent_count: number
  percentage: number
}

interface StudentDashboardProps {
  studentClass?: {
    id: number
    name: string
    level: string
    homeroom_teacher?: string | null
    school_name?: string | null
    jenjang?: string | null
  } | null
  recentCourses?: ClassSubject[]
  attendanceSummary?: AttendanceSummary
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
}

export default function StudentDashboard({
  studentClass,
  recentCourses = [],
  attendanceSummary = {
    total_sessions: 0,
    present_count: 0,
    sick_count: 0,
    permit_count: 0,
    absent_count: 0,
    percentage: 0,
  },
  activeAcademicYear,
}: StudentDashboardProps) {
  const { props } = usePage<PageProps>()
  const user = props.auth.user
  const [previewCourse, setPreviewCourse] = React.useState<CoursePreviewData | null>(null)

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase()
  }

  return (
    <StudentLayout title="Beranda">
      <Head title="Dashboard Siswa" />

      <div className="space-y-8">
        {/* Top Profile & 4 Inline Metrics Card (LearnSphere-inspired) */}
        <section className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/70">
            <div className="flex items-center gap-4">
              {user.foto_url ? (
                <img
                  src={user.foto_url}
                  alt={user.name}
                  className="size-14 rounded-2xl object-cover border border-border shrink-0"
                />
              ) : (
                <div className="size-14 rounded-2xl bg-brand-soft text-brand-deep dark:text-primary font-bold text-lg flex items-center justify-center shrink-0 ring-1 ring-primary/15">
                  {getInitials(user.name)}
                </div>
              )}
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs text-muted-foreground block truncate">
                  NISN: {user.identifier || "-"}
                </span>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
                  {user.name}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {studentClass
                    ? studentClass.school_name &&
                      !studentClass.name.toLowerCase().includes(studentClass.school_name.toLowerCase())
                      ? `${studentClass.name} • ${studentClass.school_name}`
                      : studentClass.name
                    : "Portal Siswa"}
                  {activeAcademicYear
                    ? activeAcademicYear.nama.toLowerCase().includes("semester")
                      ? ` • ${activeAcademicYear.nama}`
                      : ` • Semester ${activeAcademicYear.semester} (${activeAcademicYear.nama})`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
              <Link href="/student/schedule">
                <Button size="sm" variant="soft" className="gap-1.5 text-xs">
                  <CalendarDays className="size-3.5" />
                  <span>Lihat Jadwal</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* 4 Inline Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarCheck className="size-3.5 text-primary" />
                <span>Tingkat Kehadiran</span>
              </div>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {attendanceSummary.percentage}%
              </div>
              <p className="text-[11px] text-muted-foreground">
                Dari {attendanceSummary.total_sessions} pertemuan
              </p>
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <BookOpen className="size-3.5 text-emerald-600" />
                <span>Mata Pelajaran</span>
              </div>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {recentCourses.length}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Terdaftar semester ini
              </p>
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-indigo-600" />
                <span>Total Hadir</span>
              </div>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {attendanceSummary.present_count}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Sesi kehadiran tercatat
              </p>
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <GraduationCap className="size-3.5 text-amber-600" />
                <span>Wali Kelas</span>
              </div>
              <div className="text-base sm:text-lg font-bold tracking-tight text-foreground truncate pt-0.5">
                {studentClass?.homeroom_teacher || "-"}
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {studentClass ? `Kelas ${studentClass.name}` : "Pembimbing akademik"}
              </p>
            </div>
          </div>
        </section>

        {/* Mata Pelajaran Pastel Cards (LearnSphere-inspired) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Mata Pelajaran Saya
              </h2>
              <p className="text-xs text-muted-foreground">
                Akses materi pembelajaran, tugas, dan informasi pertemuan terbaru
              </p>
            </div>
            <Link
              href="/student/courses"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline shrink-0"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {recentCourses.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="size-6" />}
              title="Belum Ada Mata Pelajaran"
              description="Belum ada mata pelajaran yang terdaftar di kelas Anda pada semester ini."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentCourses.map((subject) => (
                <CourseCard
                  key={subject.course_id}
                  href={`/student/courses/${subject.course_id}`}
                  code={subject.subject_code}
                  title={subject.subject_name}
                  teacherName={subject.teacher_name}
                  schedules={subject.schedules}
                  meta={
                    subject.published_topics_count !== undefined
                      ? `${subject.published_topics_count} Pertemuan`
                      : undefined
                  }
                  onPreview={() =>
                    setPreviewCourse({
                      id: subject.course_id,
                      href: `/student/courses/${subject.course_id}`,
                      code: subject.subject_code,
                      title: subject.subject_name,
                      teacherName: subject.teacher_name,
                      className: subject.class_name ?? studentClass?.name,
                      publishedTopicsCount: subject.published_topics_count,
                      schedules: subject.schedules,
                    })
                  }
                />
              ))}
            </div>
          )}

          <CoursePreviewDialog
            course={previewCourse}
            onClose={() => setPreviewCourse(null)}
          />
        </section>

        {/* Ringkasan Presensi */}
        <SectionCard
          title="Ringkasan Presensi"
          subtitle={`Rekap kehadiran dari total ${attendanceSummary.total_sessions} pertemuan tercatat`}
          icon={<CalendarCheck className="size-4" />}
          actions={
            <Link href="/student/attendance">
              <Button size="xs" variant="outline" className="gap-1 text-xs">
                <span>Detail Presensi</span>
                <ArrowRight className="size-3" />
              </Button>
            </Link>
          }
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="size-12 rounded-2xl bg-brand-soft text-primary flex items-center justify-center shrink-0">
                <UserCheck className="size-5" />
              </div>
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-foreground tabular-nums">
                    {attendanceSummary.percentage}%
                  </span>
                  <span className="text-xs text-muted-foreground">Tingkat Kehadiran</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pertahankan kehadiran di atas 85% setiap semester
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="success" className="px-3 py-1 text-xs">
                Hadir: <strong className="ml-1">{attendanceSummary.present_count}</strong>
              </Badge>
              <Badge variant="warning" className="px-3 py-1 text-xs">
                Sakit: <strong className="ml-1">{attendanceSummary.sick_count}</strong>
              </Badge>
              <Badge variant="info" className="px-3 py-1 text-xs">
                Izin: <strong className="ml-1">{attendanceSummary.permit_count}</strong>
              </Badge>
              <Badge variant="destructive" className="px-3 py-1 text-xs">
                Alpha: <strong className="ml-1">{attendanceSummary.absent_count}</strong>
              </Badge>
            </div>
          </div>
        </SectionCard>
      </div>
    </StudentLayout>
  )
}
