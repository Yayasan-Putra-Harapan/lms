import * as React from "react"
import { Head } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  Building2,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Sparkles,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"

interface SchoolData {
  id: number
  kode_unit?: string
  nama_unit: string
  jenjang: string
  kepala_sekolah?: string | null
  is_aktif: boolean
  total_siswa: number
  total_karyawan: number
  total_classes: number
}

interface ClassData {
  id: number
  name: string
  level: string
  school_name?: string
  homeroom_teacher: string
  students_count: number
}

interface AdminDashboardProps {
  stats: {
    total_schools: number
    total_teachers: number
    total_students: number
    total_classes: number
    total_subjects: number
  }
  schools: SchoolData[]
  recentClasses: ClassData[]
  activeAcademicYear?: {
    nama: string
    semester: string
    kode?: string
  } | null
  isYayasanAdmin: boolean
}

export default function AdminDashboard({
  stats,
  schools,
  recentClasses,
  activeAcademicYear,
  isYayasanAdmin,
}: AdminDashboardProps) {
  return (
    <AdminLayout
      title={isYayasanAdmin ? "Dashboard Administrator Yayasan" : "Dashboard Administrator Unit Sekolah"}
      subtitle={
        isYayasanAdmin
          ? "Monitoring terpadu seluruh sekolah di bawah naungan Yayasan Putra Harapan"
          : "Pengelolaan data akademik dan operasional unit sekolah"
      }
      actions={
        activeAcademicYear && (
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5">
            <Calendar className="size-3.5 text-primary" />
            <span>
              Tahun Ajaran {activeAcademicYear.nama} ({activeAcademicYear.semester})
            </span>
          </Badge>
        )
      }
    >
      <Head title="Dashboard Admin" />

      {/* Hero Welcome Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
            <Sparkles className="size-3.5" />
            {isYayasanAdmin ? "Akses Multi-Tenancy Yayasan" : "Akses Administrator Sekolah"}
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {isYayasanAdmin ? "Pusat Data Akademik Yayasan" : "Pusat Data Unit Sekolah"}
          </h2>
          <p className="text-sm text-muted-foreground max-w-2xl">
            {isYayasanAdmin
              ? "Informasi disinkronkan dengan Master Data Management (MDM). Seluruh modul (Presensi, Bank Soal, CBT, dan Nilai) beroperasi secara terisolasi per sekolah."
              : "Kelola data operasional sekolah Anda, rekap presensi harian, dan pantau sesi ujian CBT siswa."}
          </p>
        </div>
      </div>

      {/* KPI Stats Cards - Menggunakan sistem token shadcn */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Sekolah */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              {isYayasanAdmin ? "Unit Sekolah Aktif" : "Status Unit"}
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_schools} Unit
            </div>
            <p className="text-xs text-muted-foreground">
              SMP & SMA Putra Harapan
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
            <Building2 className="size-5" />
          </div>
        </div>

        {/* Guru */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Tenaga Pendidik / Guru
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_teachers} Orang
            </div>
            <p className="text-xs text-muted-foreground">
              Terdaftar di basis data
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
            <Users className="size-5" />
          </div>
        </div>

        {/* Siswa */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Total Siswa Terdaftar
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_students} Siswa
            </div>
            <p className="text-xs text-muted-foreground">
              Terdistribusi di {stats.total_classes} rombel
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
            <GraduationCap className="size-5" />
          </div>
        </div>

        {/* Mata Pelajaran */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Mata Pelajaran
            </span>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {stats.total_subjects} Mapel
            </div>
            <p className="text-xs text-muted-foreground">
              Kurikulum aktif
            </p>
          </div>
          <div className="size-10 rounded-lg bg-muted text-primary flex items-center justify-center">
            <BookOpen className="size-5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Data Tabel Unit Sekolah & Rombel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Unit Sekolah Table */}
        <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Daftar Unit Sekolah
              </h3>
              <p className="text-xs text-muted-foreground">
                Unit sekolah di bawah Yayasan Putra Harapan
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {schools.length} Unit
            </Badge>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Sekolah</TableHead>
                  <TableHead>Jenjang</TableHead>
                  <TableHead>Kepala Sekolah</TableHead>
                  <TableHead className="text-center">Siswa</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schools.map((school) => (
                  <TableRow key={school.id}>
                    <TableCell className="font-semibold text-foreground">
                      {school.nama_unit}
                      {school.kode_unit && (
                        <span className="block text-[11px] text-muted-foreground font-normal">
                          {school.kode_unit}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[11px]">
                        {school.jenjang}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {school.kepala_sekolah || "-"}
                    </TableCell>
                    <TableCell className="text-center font-medium">
                      {school.total_siswa}
                    </TableCell>
                    <TableCell className="text-right">
                      {school.is_aktif ? (
                        <Badge variant="default" className="text-[11px] gap-1">
                          <CheckCircle className="size-3" />
                          Aktif
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[11px]">
                          Non-Aktif
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Classes & Homeroom Teachers */}
        <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Rombel & Wali Kelas
              </h3>
              <p className="text-xs text-muted-foreground">
                Alokasi kelas pada semester ini
              </p>
            </div>
            <Badge variant="secondary" className="text-xs">
              {recentClasses.length} Kelas
            </Badge>
          </div>

          <div className="space-y-2">
            {recentClasses.map((cls) => (
              <div
                key={cls.id}
                className="p-3 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition-colors flex items-center justify-between"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">
                      {cls.name}
                    </span>
                    {cls.school_name && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {cls.school_name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Wali: <span className="text-foreground">{cls.homeroom_teacher}</span>
                  </p>
                </div>
                <Badge variant="outline" className="text-xs">
                  {cls.students_count} Siswa
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
