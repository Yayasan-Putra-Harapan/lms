import * as React from "react"
import { Head, usePage } from "@inertiajs/react"
import {
  User,
  Mail,
  IdCard,
  Building2,
  GraduationCap,
  ShieldCheck,
  ExternalLink,
  KeyRound,
  Calendar,
  UserCheck,
  Phone,
  MapPin,
} from "lucide-react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { SectionCard } from "@/components/SectionCard"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"
import { AcademicYearInfo, PageProps } from "@/types"

interface StudentProfileData {
  name: string
  nickname?: string | null
  username?: string | null
  email: string
  nisn?: string | null
  nis?: string | null
  gender?: string | null
  birth_place?: string | null
  birth_date?: string | null
  religion?: string | null
  phone?: string | null
  address?: string | null
  angkatan?: string | number | null
  status?: string | null
  foto_url?: string | null
  school_name?: string | null
  school_level?: string | null
  class_name?: string | null
  grade_level?: string | number | null
  homeroom_teacher?: string | null
}

interface StudentProfilePageProps extends PageProps {
  profile: StudentProfileData
  academicYear?: AcademicYearInfo | null
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export default function StudentProfileIndex({
  profile,
  academicYear,
}: StudentProfilePageProps) {
  const { props } = usePage<PageProps>()
  const ssoUrl = props.sso_url || "https://sso.putraharapan.my.id"
  const isActive = (profile.status || "aktif").toLowerCase() === "aktif"

  const birthInfo = [profile.birth_place, profile.birth_date].filter(Boolean).join(", ") || "-"

  const identityItems = [
    {
      label: "Nama Lengkap",
      value: profile.name || "-",
      icon: User,
    },
    {
      label: "NISN",
      value: profile.nisn || "-",
      icon: IdCard,
    },
    {
      label: "Jenis Kelamin",
      value: profile.gender || "-",
      icon: User,
    },
    {
      label: "Tempat, Tanggal Lahir",
      value: birthInfo,
      icon: Calendar,
    },
    {
      label: "Agama",
      value: profile.religion || "-",
      icon: User,
    },
    {
      label: "Angkatan",
      value: profile.angkatan ? String(profile.angkatan) : "-",
      icon: Calendar,
    },
  ]

  const contactItems = [
    {
      label: "Username Akun",
      value: profile.username || "-",
      icon: IdCard,
    },
    {
      label: "Email",
      value: profile.email || "-",
      icon: Mail,
    },
    {
      label: "No. HP",
      value: profile.phone || "-",
      icon: Phone,
    },
    {
      label: "Alamat",
      value: profile.address || "-",
      icon: MapPin,
      fullWidth: true,
    },
  ]

  const academicItems = [
    {
      label: "Unit Sekolah",
      value: profile.school_name
        ? profile.school_level
          ? `${profile.school_name} (${profile.school_level})`
          : profile.school_name
        : "-",
      icon: Building2,
    },
    {
      label: "Kelas / Rombel Aktif",
      value: profile.class_name || "Belum terdaftar di rombel aktif",
      icon: GraduationCap,
    },
    {
      label: "Wali Kelas",
      value: profile.homeroom_teacher || "-",
      icon: UserCheck,
    },
    {
      label: "Tahun Ajaran Aktif",
      value: academicYear ? `${academicYear.nama} • ${academicYear.semester}` : "-",
      icon: Calendar,
    },
  ]

  return (
    <StudentLayout
      title="Profil Siswa"
      subtitle="Informasi identitas akademik dan pengelolaan keamanan akun melalui Portal SSO."
    >
      <Head title="Profil Siswa" />

      <div className="space-y-6">
        {/* Profile Header Card */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {profile.foto_url ? (
                <img
                  src={profile.foto_url}
                  alt={profile.name}
                  className="size-16 rounded-2xl object-cover border border-border shrink-0"
                />
              ) : (
                <div className="size-16 rounded-2xl bg-muted border border-border text-foreground font-bold text-lg flex items-center justify-center shrink-0">
                  {getInitials(profile.name)}
                </div>
              )}

              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold text-foreground truncate">
                    {profile.name}
                  </h2>
                  <Badge variant={isActive ? "success" : "secondary"}>
                    {isActive ? "Siswa Aktif" : profile.status || "Nonaktif"}
                  </Badge>
                </div>

                <p className="text-xs sm:text-sm text-muted-foreground">
                  NISN: {profile.nisn || "-"}
                </p>

                <div className="flex items-center gap-2 flex-wrap pt-0.5 text-xs text-muted-foreground">
                  {profile.school_name && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 font-medium text-foreground/80">
                      <Building2 className="size-3.5 text-muted-foreground" />
                      {profile.school_name}
                    </span>
                  )}
                  {profile.class_name && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 font-medium text-foreground/80">
                      <GraduationCap className="size-3.5 text-muted-foreground" />
                      {profile.class_name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="shrink-0">
              <a href={ssoUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="gap-2 w-full sm:w-auto">
                  <KeyRound className="size-4" />
                  <span>Ganti Password di SSO</span>
                  <ExternalLink className="size-3.5 text-muted-foreground" />
                </Button>
              </a>
            </div>
          </div>
        </div>

        {/* Main 2-Column Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <SectionCard
              title="Identitas Siswa"
              subtitle="Data diri dan nomor induk yang tersinkronisasi dengan Master Data Yayasan."
              icon={<User className="size-4" />}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {identityItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.label}
                      className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-1"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                        <Icon className="size-3.5" />
                        <span>{item.label}</span>
                      </div>
                      <p className="text-sm font-semibold text-foreground break-words">
                        {item.value}
                      </p>
                    </div>
                  )
                })}
              </div>
            </SectionCard>

            <SectionCard
              title="Kontak & Akun"
              subtitle="Informasi akun dan kontak siswa yang terdaftar."
              icon={<Mail className="size-4" />}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {contactItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.label}
                      className={`rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-1 ${
                        item.fullWidth ? "sm:col-span-2" : ""
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                        <Icon className="size-3.5" />
                        <span>{item.label}</span>
                      </div>
                      <p className="text-sm font-semibold text-foreground break-words">
                        {item.value}
                      </p>
                    </div>
                  )
                })}
              </div>
            </SectionCard>

            <SectionCard
              title="Informasi Akademik"
              subtitle="Penempatan unit sekolah dan rombongan belajar pada semester aktif."
              icon={<GraduationCap className="size-4" />}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {academicItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.label}
                      className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-1"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                        <Icon className="size-3.5" />
                        <span>{item.label}</span>
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        {item.value}
                      </p>
                    </div>
                  )
                })}
              </div>
            </SectionCard>
          </div>

          {/* Security & SSO Card */}
          <div className="space-y-6">
            <SectionCard
              title="Keamanan Akun"
              subtitle="Pengelolaan kata sandi terpusat melalui SSO."
              icon={<ShieldCheck className="size-4" />}
            >
              <div className="space-y-4">
                <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-2 text-xs text-muted-foreground leading-relaxed">
                  <p className="font-semibold text-foreground text-sm">
                    Login Menggunakan Akun SSO
                  </p>
                  <p>
                    Kata sandi akun LMS dikelola secara terpusat melalui{" "}
                    <span className="font-medium text-foreground">Portal SSO Yayasan Putra Harapan</span>.
                  </p>
                  <p>
                    Bagi siswa baru atau di awal tahun pelajaran, silakan perbarui kata sandi bawaan Anda melalui Portal SSO agar akun tetap aman.
                  </p>
                </div>

                <a
                  href={ssoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button variant="default" className="w-full gap-2">
                    <KeyRound className="size-4" />
                    <span>Buka Portal SSO</span>
                    <ExternalLink className="size-3.5" />
                  </Button>
                </a>

                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Jika terdapat ketidaksesuaian data identitas (nama, NISN, atau kelas), silakan hubungi operator sekolah atau admin Master Data.
                </p>
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
