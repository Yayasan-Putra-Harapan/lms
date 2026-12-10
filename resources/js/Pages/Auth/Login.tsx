import * as React from "react"
import { Head, usePage } from "@inertiajs/react"
import { ShieldCheck } from "lucide-react"
import { Alert } from "@/components/Alert"
import { BrandLogo } from "@/components/BrandLogo"
import { PageProps } from "@/types"

interface LoginProps {
  status?: string
}

export default function Login({ status }: LoginProps) {
  const { props } = usePage<PageProps>()
  const flash = props.flash

  return (
    <div className="min-h-screen bg-background text-foreground grid lg:grid-cols-12">
      <Head title="Masuk - LMS Yayasan Putra Harapan" />

      {/* Sisi Kiri: Identitas Yayasan & Ringkasan Deskriptif LMS */}
      <aside className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-gradient-to-br from-[#0095da] via-[#0073b1] to-[#0f2d4a] text-white p-12 xl:p-16 flex-col justify-between">
        {/* Ornamen Geometri Bintang Segi-8 (Terinspirasi dari Bingkai Logo Yayasan) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-3xl rotate-12 border border-white/15 bg-white/[0.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-3xl rotate-[57deg] border border-white/10 bg-white/[0.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 size-80 rounded-full bg-sky-300/15 blur-3xl"
        />

        {/* Header Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <BrandLogo size="sm" />
          <div className="leading-tight">
            <span className="text-xs font-semibold uppercase tracking-widest text-sky-100/90 block">
              Lembaga Pengembangan Anak
            </span>
            <span className="text-sm font-bold tracking-tight text-white">
              Yayasan Putra Harapan
            </span>
          </div>
        </div>

        {/* Konten Utama Sisi Kiri: Ilustrasi & Ringkasan Singkat */}
        <div className="relative z-10 max-w-lg space-y-6 my-auto py-8">
          <div className="flex justify-center">
            <img
              src="/images/logini-illustration.png"
              alt="Ilustrasi Pembelajaran Interaktif LMS Yayasan Putra Harapan"
              className="w-full h-auto max-h-72 object-contain drop-shadow-xl"
            />
          </div>

          <div className="space-y-2.5">
            <h1 className="text-2xl xl:text-3xl font-bold tracking-tight leading-tight text-white">
              Portal Pembelajaran Digital Yayasan Putra Harapan
            </h1>

            <p className="text-sm text-sky-50/90 leading-relaxed">
              Pusat pembelajaran digital terpadu untuk pengelolaan kelas, materi ajar, tugas, presensi, dan ujian CBT bagi siswa, guru, dan pengelola sekolah.
            </p>
          </div>
        </div>

        {/* Footer Panel Kiri */}
        <div className="relative z-10 flex items-center justify-between text-xs text-sky-100/80 border-t border-white/15 pt-6">
          <span>Yayasan Putra Harapan Purwokerto</span>
        </div>
      </aside>

      {/* Sisi Kanan: Form Login (Tanpa Card Tambahan) */}
      <main className="lg:col-span-6 bg-card flex flex-col justify-center items-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="w-full max-w-md space-y-8">
          {/* Header Logo untuk Layar Mobile / Tablet */}
          <div className="flex flex-col items-center text-center space-y-3 lg:hidden">
            <BrandLogo size="lg" />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                LMS Yayasan Putra Harapan
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Portal Pembelajaran Digital &amp; Ujian Terpadu
              </p>
            </div>
          </div>

          {/* Form Login Langsung di Permukaan Panel Kanan */}
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Masuk ke Akun Anda
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Gunakan akun terpadu Yayasan Putra Harapan melalui portal Single Sign-On (SSO) untuk mengakses LMS.
              </p>
            </div>

            {(status || flash?.info) && (
              <Alert
                type="info"
                title="Informasi"
                description={status || flash?.info || ""}
              />
            )}

            {flash?.warning && (
              <Alert
                type="warning"
                title="Perhatian"
                description={flash.warning}
              />
            )}

            {flash?.error && (
              <Alert
                type="destructive"
                title="Gagal Masuk"
                description={flash.error}
              />
            )}

            <div className="pt-2">
              <a
                href="/auth/redirect"
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:bg-primary/90 transition-colors"
              >
                <ShieldCheck className="size-4" />
                <span>Login menggunakan SSO</span>
              </a>
            </div>
          </div>

          {/* Footer Formal */}
          <p className="text-center text-xs text-muted-foreground pt-2">
            &copy; {new Date().getFullYear()} Yayasan Putra Harapan. Hak Cipta Dilindungi.
          </p>
        </div>
      </main>
    </div>
  )
}
