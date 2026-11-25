import * as React from "react"
import { Head } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { Button } from "@/components/Button"
import { Input } from "@/components/Input"
import { Modal } from "@/components/Modal"
import { SelectField } from "@/components/Select"
import { Badge } from "@/components/Badge"
import { Alert } from "@/components/Alert"
import { AlertModal } from "@/components/ConfirmModal"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"
import {
  Sparkles,
  Search,
  Plus,
  RefreshCw,
  CheckCircle,
  Clock,
  Layers,
} from "lucide-react"

export default function Dashboard() {
  const [activeRole, setActiveRole] = React.useState<"admin" | "teacher" | "student">("admin")
  const [modalOpen, setModalOpen] = React.useState(false)
  const [btnLoading, setBtnLoading] = React.useState(false)
  const [inputValue, setInputValue] = React.useState("")
  const [selectValue, setSelectValue] = React.useState("smp")

  const [alertModal, setAlertModal] = React.useState<{
    open: boolean
    title: string
    message: string
    variant?: "info" | "success" | "warning" | "danger"
  }>({
    open: false,
    title: "",
    message: "",
  })

  const handleSimulateAction = () => {
    setBtnLoading(true)
    setTimeout(() => {
      setBtnLoading(false)
      setAlertModal({
        open: true,
        title: "Aksi Berhasil",
        message: "Aksi simulasi berhasil dieksekusi dengan baik!",
        variant: "success",
      })
    }, 1200)
  }

  // Choose layout dynamically for previewing
  const LayoutComponent =
    activeRole === "admin"
      ? AdminLayout
      : activeRole === "teacher"
      ? TeacherLayout
      : StudentLayout

  return (
    <LayoutComponent
      title="Komponen & Layout Dasar LMS"
      subtitle="Pratinjau fondasi UI shadcn/ui dan variasi layout sistem sesuai PRD LMS Yayasan"
      actions={
        <div className="flex items-center gap-1.5 bg-muted p-1 rounded-lg">
          <Button
            size="xs"
            variant={activeRole === "admin" ? "default" : "ghost"}
            onClick={() => setActiveRole("admin")}
          >
            Admin
          </Button>
          <Button
            size="xs"
            variant={activeRole === "teacher" ? "default" : "ghost"}
            onClick={() => setActiveRole("teacher")}
          >
            Guru
          </Button>
          <Button
            size="xs"
            variant={activeRole === "student" ? "default" : "ghost"}
            onClick={() => setActiveRole("student")}
          >
            Siswa
          </Button>
        </div>
      }
    >
      <Head title="Dashboard Fondasi UI" />

      {/* Hero Welcome Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
              <Sparkles className="size-3.5" />
              Fondasi Desain Sistem Siap Digunakan
            </div>
            <h2 className="text-xl font-bold tracking-tight">
              LMS Yayasan Pendidikan
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Seluruh komponen dasar shadcn/ui dan layout peranan (Admin, Guru, Siswa) telah
              terintegrasi. Anda dapat mengganti layout melalui pemilih di kanan atas.
            </p>
          </div>
          <Button
            leftIcon={<Plus className="size-4" />}
            onClick={() => setModalOpen(true)}
          >
            Buka Modal Uji Coba
          </Button>
        </div>
      </div>

      {/* Grid: Alert & Form Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Kolom 1: Alerts & Badges */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="text-sm font-semibold tracking-tight flex items-center gap-2">
            <Layers className="size-4 text-primary" />
            Alerts & Status Badges
          </h3>

          <Alert
            type="info"
            title="Sinkronisasi MDM Berjalan"
            description="Data rombel/kelas dan mata pelajaran telah disinkronkan dari server MDM."
          />

          <Alert
            type="success"
            title="Modul CBT Siap"
            description="State recovery IndexedDB dan deteksi tab switch aktif."
          />

          <div className="pt-2 space-y-2">
            <div className="text-xs font-medium text-muted-foreground">Variasi Badge:</div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">Admin Yayasan</Badge>
              <Badge variant="secondary">Guru Aktif</Badge>
              <Badge variant="outline">SMP Putra Harapan</Badge>
              <Badge variant="destructive">Pelanggaran Terdeteksi</Badge>
            </div>
          </div>
        </div>

        {/* Kolom 2: Form Controls (Input, Select, Button) */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="text-sm font-semibold tracking-tight flex items-center gap-2">
            <Search className="size-4 text-primary" />
            Komponen Input & Select
          </h3>

          <div className="space-y-3">
            <Input
              label="Cari Soal / Siswa"
              placeholder="Ketik kata kunci pencarian..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              helperText="Mendukung pencarian instan berdasarkan NISN atau nama."
            />

            <SelectField
              label="Pilih Jenjang Sekolah (Multi-tenant)"
              value={selectValue}
              onValueChange={(val) => val && setSelectValue(val)}
              options={[
                { value: "smp", label: "SMP Putra Harapan" },
                { value: "sma", label: "SMA Putra Harapan" },
                { value: "boarding", label: "Putra Harapan Boarding School" },
              ]}
              helperText="Isolasi data akan otomatis disesuaikan dengan tenant sekolah terpilih."
            />

            <div className="pt-2 flex items-center gap-3">
              <Button
                loading={btnLoading}
                onClick={handleSimulateAction}
                leftIcon={<RefreshCw className="size-4" />}
              >
                Simulasi Simpan Data
              </Button>
              <Button variant="outline" onClick={() => setInputValue("")}>
                Reset
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Data Table Preview */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold tracking-tight">
              Contoh Tabel Data Sesi Ujian CBT
            </h3>
            <p className="text-xs text-muted-foreground">
              Menampilkan status sesi pengerjaan ujian dan verifikasi sinkronisasi jawaban peserta.
            </p>
          </div>
          <Badge variant="outline" className="gap-1">
            <Clock className="size-3" />
            3 Sesi Aktif
          </Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode Ujian</TableHead>
              <TableHead>Mata Pelajaran</TableHead>
              <TableHead>Tingkat / Kelas</TableHead>
              <TableHead>Peserta</TableHead>
              <TableHead>Status Recovery</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-mono text-xs font-semibold">CBT-SMP-01</TableCell>
              <TableCell className="font-medium">Matematika Semester Ganjil</TableCell>
              <TableCell>Kelas IX-A</TableCell>
              <TableCell>32 Siswa</TableCell>
              <TableCell>
                <Badge variant="default" className="text-[10px] gap-1 bg-emerald-600">
                  <CheckCircle className="size-3" />
                  Synced
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button size="xs" variant="outline">
                  Detail
                </Button>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="font-mono text-xs font-semibold">CBT-SMA-04</TableCell>
              <TableCell className="font-medium">Bahasa Inggris (Listening + Esai)</TableCell>
              <TableCell>Kelas XI-MIPA 1</TableCell>
              <TableCell>28 Siswa</TableCell>
              <TableCell>
                <Badge variant="secondary" className="text-[10px] gap-1">
                  <Clock className="size-3" />
                  Berlangsung
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button size="xs" variant="outline">
                  Monitoring
                </Button>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="font-mono text-xs font-semibold">SEL-GURU-02</TableCell>
              <TableCell className="font-medium">Uji Kompetensi Pedagogik Calon Guru</TableCell>
              <TableCell>Lintas Sekolah</TableCell>
              <TableCell>14 Peserta</TableCell>
              <TableCell>
                <Badge variant="outline" className="text-[10px]">
                  Terjadwal
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button size="xs" variant="outline">
                  Kelola
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      {/* Modal Dialog Demo */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Konfirmasi Pengerjaan CBT"
        description="Sebelum memulai ujian, pastikan Anda berada di lingkungan yang kondusif dan menyetujui ketentuan anti-kecurangan."
        footer={
          <div className="flex gap-2 justify-end w-full">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={() => {
                setModalOpen(false)
                setAlertModal({
                  open: true,
                  title: "Mode Ujian CBT",
                  message: "Memasuki mode Fullscreen Ujian CBT! Seluruh perpindahan jendela dan aktivitas browser akan dipantau.",
                  variant: "info",
                })
              }}
            >
              Masuk Mode Ujian (Fullscreen)
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Sesuai dokumen PRD (FR-C1.2 & FR-C1.3), peserta wajib memberikan izin pemantauan
            aktivitas sebelum sesi ujian dimulai. Segala perpindahan tab atau hilangnya fokus
            jendela akan dicatat ke log audit trail.
          </p>
          <div className="p-3 bg-muted rounded-lg text-xs space-y-1">
            <div className="font-semibold text-foreground">Ketentuan Sesi:</div>
            <div>• Waktu Ujian: 90 Menit (Auto-submit ketika waktu habis)</div>
            <div>• State Recovery: Jawaban tersimpan otomatis ke IndexedDB</div>
            <div>• Toleransi Hilang Fokus: Maksimal 3 kali peringatan</div>
          </div>
        </div>
      </Modal>

      <AlertModal
        open={alertModal.open}
        onClose={() => setAlertModal((prev) => ({ ...prev, open: false }))}
        title={alertModal.title}
        message={alertModal.message}
        variant={alertModal.variant}
      />
    </LayoutComponent>
  )
}
