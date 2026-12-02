import * as React from "react"
import { Head, useForm } from "@inertiajs/react"
import { Eye, EyeOff, LogIn } from "lucide-react"
import { Button } from "@/components/Button"
import { Input } from "@/components/Input"
import { Alert } from "@/components/Alert"
import { BrandLogo } from "@/components/BrandLogo"

interface LoginProps {
  status?: string
}

export default function Login({ status }: LoginProps) {
  const [showPassword, setShowPassword] = React.useState(false)

  const { data, setData, post, processing, errors, reset } = useForm({
    login: "",
    password: "",
    remember: false,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    post("/login", {
      onFinish: () => reset("password"),
    })
  }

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
                Masukkan email sekolah atau nomor identitas (NISN / NIP) untuk mengakses portal.
              </p>
            </div>

            {status && (
              <Alert
                type="info"
                title="Informasi"
                description={status}
              />
            )}

            {errors.login && (
              <Alert
                type="destructive"
                title="Gagal Masuk"
                description={errors.login}
              />
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Email / NISN / NIP"
                id="login"
                type="text"
                name="login"
                value={data.login}
                onChange={(e) => setData("login", e.target.value)}
                placeholder="contoh: budi.guru@putraharapan.sch.id"
                error={errors.login}
                className="h-11 text-sm"
                required
                autoFocus
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="text-xs font-medium text-foreground tracking-tight block"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={data.password}
                    onChange={(e) => setData("password", e.target.value)}
                    placeholder="Masukkan kata sandi"
                    aria-invalid={!!errors.password}
                    required
                    className={`h-11 w-full min-w-0 rounded-lg border bg-card px-3.5 pr-10 py-2 text-sm shadow-2xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 dark:bg-input/30 ${
                      errors.password
                        ? "border-destructive focus-visible:ring-destructive/30"
                        : "border-input"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-destructive font-medium tracking-tight">
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-sm pt-0.5">
                <label className="flex items-center gap-2.5 cursor-pointer text-muted-foreground hover:text-foreground select-none">
                  <input
                    type="checkbox"
                    checked={data.remember}
                    onChange={(e) => setData("remember", e.target.checked)}
                    className="size-4 rounded border-input bg-card accent-primary cursor-pointer"
                  />
                  <span>Ingat saya di perangkat ini</span>
                </label>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full h-11 text-sm font-semibold mt-1"
                loading={processing}
                leftIcon={<LogIn className="size-4" />}
              >
                Masuk ke Sistem
              </Button>
            </form>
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
