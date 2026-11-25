import * as React from "react"
import { Head, Link, usePage } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import {
  GraduationCap,
  BookOpen,
  Calendar,
  MonitorPlay,
  CalendarCheck,
  FileText,
  UserCheck,
  Sparkles,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import { PageProps } from "@/types"

interface ClassSubject {
  course_id: number
  subject_id: number
  subject_name: string
  subject_code: string
  teacher_name: string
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
  classSubjects: ClassSubject[]
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
}

export default function StudentDashboard({
  studentClass,
  classSubjects,
  activeAcademicYear,
}: StudentDashboardProps) {
  const { props } = usePage<PageProps>()
  const user = props.auth.user

  return (
    <StudentLayout
      title={`Selamat Datang, ${user.name}`}
      subtitle={`${studentClass?.school_name || "Sekolah Putra Harapan"} • NISN: ${user.identifier || "-"}`}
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
      <Head title="Portal Siswa" />

      {/* Hero Welcome Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
              <Sparkles className="size-3.5" />
              Portal Siswa Terpadu
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Ruang Belajar & Ujian Siswa
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Lihat jadwal mata pelajaran, ikuti ujian CBT berbasis browser, pantau rekap kehadiran kelas, dan lihat nilai akhir rapor.
            </p>
          </div>

          {studentClass && (
            <div className="p-3.5 rounded-xl border border-border bg-muted/30 text-left shrink-0">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Rombel Anda
              </span>
              <div className="text-base font-bold text-foreground">
                {studentClass.name}
              </div>
              <span className="text-xs text-muted-foreground">
                Wali: {studentClass.homeroom_teacher || "Belum ditentukan"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* CBT Exam Readiness Card */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center shrink-0">
            <MonitorPlay className="size-5" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold text-foreground">
              Modul Ujian Computer-Based Test (CBT)
            </h3>
            <p className="text-xs text-muted-foreground">
              Sistem ujian dilengkapi state recovery otomatis (jawaban tersimpan aman di peramban) dan mode fullscreen.
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="shrink-0 text-xs">
          CBT Siap Digunakan
        </Badge>
      </div>

      {/* Subject Courses Grid & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Class Subjects List */}
        <div className="lg:col-span-8 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Mata Pelajaran Semester Ini
              </h3>
              <p className="text-xs text-muted-foreground">
                Kurikulum terdaftar di {studentClass?.name || "kelas Anda"}
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {classSubjects.length} Mapel
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {classSubjects.map((subject) => (
              <Link
                key={subject.subject_id}
                href={`/student/courses/${subject.course_id}`}
                className="p-4 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 hover:border-primary/40 transition-colors space-y-1.5 block"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-[11px] font-mono">
                    {subject.subject_code}
                  </Badge>
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-foreground">
                    {subject.subject_name}
                  </h4>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <UserCheck className="size-3" />
                    <span>{subject.teacher_name}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Student Quick Navigation Cards */}
        <div className="lg:col-span-4 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Akses Cepat Siswa
            </h3>
            <p className="text-xs text-muted-foreground">
              Layanan akademik mandiri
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
                    Kehadiran Saya
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Rekap hadir, sakit, izin
                  </span>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px]">
                Presensi
              </Badge>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-muted/20 hover:border-primary/40 transition-all flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-lg bg-muted text-primary flex items-center justify-center">
                  <FileText className="size-4.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Nilai & Rapor
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Hasil ujian & evaluasi akhir
                  </span>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px]">
                Rapor
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
