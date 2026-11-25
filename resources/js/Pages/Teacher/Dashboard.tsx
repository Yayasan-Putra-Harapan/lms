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
  Sparkles,
  ArrowRight,
  GraduationCap,
} from "lucide-react"
import { Badge } from "@/components/Badge"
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
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5">
            <Calendar className="size-3.5 text-primary" />
            <span>
              Semester {activeAcademicYear.semester} ({activeAcademicYear.nama})
            </span>
          </Badge>
        )
      }
    >
      <Head title="Portal Guru" />

      {/* Hero Welcome Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
              <Sparkles className="size-3.5" />
              Portal Guru & Pengawas CBT
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Manajemen Pengajaran & Ujian
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Akses pencatatan presensi kelas, pembuatan bank soal, pengawasan ujian CBT real-time, dan kalkulasi nilai akhir siswa.
            </p>
          </div>

          {homeroomClass && (
            <div className="p-3.5 rounded-xl border border-border bg-muted/30 text-left shrink-0">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Tugas Wali Kelas
              </span>
              <div className="text-base font-bold text-foreground">
                {homeroomClass.name}
              </div>
              <span className="text-xs text-muted-foreground">
                {homeroomClass.students_count} Siswa Terbina
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Rombel / Kelas Diampu
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_classes} Kelas
            </div>
            <p className="text-xs text-muted-foreground">
              Semester aktif
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
            <Users className="size-5" />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Mata Pelajaran Diampu
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_subjects} Mapel
            </div>
            <p className="text-xs text-muted-foreground">
              Kurikulum sekolah
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
            <BookOpen className="size-5" />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Total Siswa Terbina
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_students} Siswa
            </div>
            <p className="text-xs text-muted-foreground">
              Di kelas yang diajar
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
            <Award className="size-5" />
          </div>
        </div>
      </div>

      {/* Teaching Assignments & Quick Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Teaching Assignments */}
        <div className="lg:col-span-8 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Jadwal & Penugasan Mengajar
              </h3>
              <p className="text-xs text-muted-foreground">
                Alokasi rombel dan mata pelajaran yang Anda ampu
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {teachingAssignments.length} Alokasi
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {teachingAssignments.map((assignment, index) => {
              const targetHref = assignment.course_id
                ? `/teacher/learning/${assignment.course_id}`
                : "/teacher/learning";

              return (
                <Link
                  key={`${assignment.class_id}-${assignment.subject_id}-${index}`}
                  href={targetHref}
                  className="group p-4 rounded-xl border border-border bg-card hover:border-primary/50 hover:shadow-xs transition-all flex flex-col justify-between space-y-2 cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-[11px] font-normal">
                        {assignment.class_name}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary transition-colors">
                        <span>Buka Kelas</span>
                        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                        {assignment.subject_name}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Kode: {assignment.subject_code} • Tingkat {assignment.class_level}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="lg:col-span-4 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Modul Fungsional Guru
            </h3>
            <p className="text-xs text-muted-foreground">
              Akses cepat fitur akademik
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="p-3.5 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 transition-all flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-lg bg-muted text-primary flex items-center justify-center">
                  <CalendarCheck className="size-4.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Presensi Harian
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Pencatatan kehadiran kelas
                  </span>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px]">
                Fase 1
              </Badge>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 transition-all flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-lg bg-muted text-primary flex items-center justify-center">
                  <Library className="size-4.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Bank Soal Induk
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Kelola butir soal ujian
                  </span>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px]">
                Fase 1
              </Badge>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 transition-all flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-lg bg-muted text-primary flex items-center justify-center">
                  <Activity className="size-4.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Monitoring CBT Live
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Pantau integritas ujian
                  </span>
                </div>
              </div>
              <Badge variant="secondary" className="text-[10px]">
                CBT
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </TeacherLayout>
  )
}
