import * as React from "react"
import { Head, Link, usePage } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import {
  BookOpen,
  Users,
  CalendarCheck,
  Library,
  Activity,
  Award,
  Calendar,
  ArrowRight,
  ChevronRight,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import { StatCard } from "@/components/StatCard"
import { SectionCard } from "@/components/SectionCard"
import { EmptyState } from "@/components/EmptyState"
import { PageProps } from "@/types"

interface TeachingAssignment {
  course_id?: number
  class_id: number
  class_name: string
  class_level: string
  subject_id: number
  subject_name: string
  subject_code: string
}

interface TeacherDashboardProps {
  homeroomClass?: {
    id: number
    name: string
    level: string
    students_count: number
  } | null
  teachingAssignments: TeachingAssignment[]
  stats: {
    total_classes: number
    total_subjects: number
    total_students: number
  }
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
}

export default function TeacherDashboard({
  homeroomClass,
  teachingAssignments,
  stats,
  activeAcademicYear,
}: TeacherDashboardProps) {
  const { props } = usePage<PageProps>()
  const user = props.auth.user

  return (
    <TeacherLayout
      title={`Selamat Datang, ${user.name}`}
      subtitle={`${user.school_name || "Unit Sekolah Putra Harapan"} • NIP: ${user.identifier || "-"}`}
      actions={
        activeAcademicYear && (
          <Badge variant="outline" className="gap-1.5 py-1.5 px-3 rounded-lg">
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
      <Head title="Portal Guru" />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Rombel / Kelas Diampu"
          value={`${stats.total_classes} Kelas`}
          subtext="Semester aktif"
          icon={<Users className="size-5" />}
          tone="blue"
          href="/teacher/learning"
        />

        <StatCard
          label="Mata Pelajaran Diampu"
          value={`${stats.total_subjects} Mapel`}
          subtext="Kurikulum sekolah"
          icon={<BookOpen className="size-5" />}
          tone="purple"
          href="/teacher/learning"
        />

        <StatCard
          label="Total Siswa Terbina"
          value={`${stats.total_students} Siswa`}
          subtext="Di kelas yang diajar"
          icon={<Award className="size-5" />}
          tone="emerald"
        />
      </div>

      {/* Teaching Assignments & Quick Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Teaching Assignments */}
        <div className="lg:col-span-8">
          <SectionCard
            title="Jadwal & Penugasan Mengajar"
            subtitle="Alokasi rombel dan mata pelajaran yang Anda ampu"
            badge={
              <Badge variant="outline" className="text-xs">
                {teachingAssignments.length} Alokasi
              </Badge>
            }
          >
            {teachingAssignments.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="size-5" />}
                title="Belum Ada Alokasi Mengajar"
                description="Anda belum memiliki penugasan kelas pada semester aktif ini."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {teachingAssignments.map((assignment, index) => {
                  const targetHref = assignment.course_id
                    ? `/teacher/learning/${assignment.course_id}`
                    : "/teacher/learning"

                  return (
                    <Link
                      key={`${assignment.class_id}-${assignment.subject_id}-${index}`}
                      href={targetHref}
                      className="group p-4 rounded-xl border border-border/80 bg-card hover:border-primary/45 hover:shadow-xs transition-all flex flex-col justify-between space-y-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="info" className="text-[11px]">
                          {assignment.class_name}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
                          <span>Buka Kelas</span>
                          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                          {assignment.subject_name}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Kode: {assignment.subject_code} &bull; Tingkat {assignment.class_level}
                        </p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="lg:col-span-4">
          <SectionCard
            title="Modul Fungsional Guru"
            subtitle="Akses cepat fitur akademik"
          >
            <div className="space-y-2.5">
              <Link
                href="/teacher/attendance"
                className="group p-3.5 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/40 hover:border-primary/40 transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <CalendarCheck className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-foreground block truncate">
                      Presensi Harian
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      Pencatatan kehadiran kelas
                    </span>
                  </div>
                </div>
                <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
              </Link>

              <Link
                href="/teacher/question-bank"
                className="group p-3.5 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/40 hover:border-primary/40 transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-xl bg-sky-50 text-[#0095da] dark:bg-sky-950/60 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Library className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-foreground block truncate">
                      Bank Soal Induk
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      Kelola butir soal ujian
                    </span>
                  </div>
                </div>
                <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
              </Link>

              <Link
                href="/teacher/cbt-monitoring"
                className="group p-3.5 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/40 hover:border-primary/40 transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Activity className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-foreground block truncate">
                      Monitoring CBT Live
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      Pantau integritas ujian
                    </span>
                  </div>
                </div>
                <Badge variant="info" className="text-[10px] shrink-0">
                  Live
                </Badge>
              </Link>
            </div>
          </SectionCard>
        </div>
      </div>
    </TeacherLayout>
  )
}
