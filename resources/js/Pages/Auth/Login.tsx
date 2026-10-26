import * as React from "react"
import { Head, useForm } from "@inertiajs/react"
import { GraduationCap, LogIn } from "lucide-react"
import { Button } from "@/components/Button"
import { Input } from "@/components/Input"
import { Alert } from "@/components/Alert"
import { Badge } from "@/components/Badge"

interface LoginProps {
  status?: string
}

export default function Login({ status }: LoginProps) {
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

  // Akun cepat untuk kemudahan pengujian sistem
  const handleQuickFill = (email: string) => {
    setData({
      login: email,
      password: "password",
      remember: true,
    })
  }

  return (
    <div className="min-h-screen bg-muted/30 text-foreground flex flex-col justify-center items-center p-4 antialiased">
      <Head title="Masuk - LMS Yayasan Putra Harapan" />

      <div className="w-full max-w-md space-y-6">
        {/* Identitas Instansi Formal */}
        <div className="text-center space-y-2">
          <div className="inline-flex size-12 rounded-xl bg-primary text-primary-foreground items-center justify-center shadow-xs mx-auto">
            <GraduationCap className="size-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              LMS Yayasan Putra Harapan
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Portal Akademik & Ujian Berbasis Komputer (CBT)
            </p>
          </div>
        </div>

        {/* Card Form Login */}
        <div className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-5">
          <div className="border-b border-border pb-3">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Masuk ke Akun Anda
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Silakan masukkan email atau nomor identitas (NISN / NIP)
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email / NISN / NIP"
              id="login"
              type="text"
              name="login"
              value={data.login}
              onChange={(e) => setData("login", e.target.value)}
              placeholder="contoh: budi.guru@putraharapan.sch.id"
              error={errors.login}
              required
              autoFocus
            />

            <Input
              label="Kata Sandi"
              id="password"
              type="password"
              name="password"
              value={data.password}
              onChange={(e) => setData("password", e.target.value)}
              placeholder="Masukkan kata sandi"
              error={errors.password}
              required
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground">
                <input
                  type="checkbox"
                  checked={data.remember}
                  onChange={(e) => setData("remember", e.target.checked)}
                  className="rounded border-input bg-background text-primary focus:ring-ring size-4"
                />
                <span>Ingat saya di perangkat ini</span>
              </label>
            </div>

            <Button
              type="submit"
              className="w-full mt-2"
              loading={processing}
              leftIcon={<LogIn className="size-4" />}
            >
              Masuk ke Sistem
            </Button>
          </form>

          {/* Opsi Cepat Pengujian (Discrete) */}
          <div className="pt-4 border-t border-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-muted-foreground">
                Akun Uji Coba (Pintasan):
              </span>
              <Badge variant="outline" className="text-[10px]">
                Dev Helper
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="justify-start text-xs font-normal"
                onClick={() => handleQuickFill("admin.yayasan@putraharapan.sch.id")}
              >
                Admin Yayasan
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="justify-start text-xs font-normal"
                onClick={() => handleQuickFill("admin.smp@putraharapan.sch.id")}
              >
                Admin SMP
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="justify-start text-xs font-normal"
                onClick={() => handleQuickFill("budi.guru@putraharapan.sch.id")}
              >
                Guru (Wali 7-A)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="justify-start text-xs font-normal"
                onClick={() => handleQuickFill("andi.siswa@putraharapan.sch.id")}
              >
                Siswa (Kelas 7-A)
              </Button>
            </div>
          </div>
        </div>

        {/* Footer Formal */}
        <div className="text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Yayasan Putra Harapan. Hak Cipta Dilindungi.
        </div>
      </div>
    </div>
  )
}
