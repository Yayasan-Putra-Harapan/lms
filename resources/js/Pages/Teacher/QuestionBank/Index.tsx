import * as React from "react"
import { Head, Link, router, useForm } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { Modal } from "@/components/Modal"
import { ConfirmModal } from "@/components/ConfirmModal"
import { TableToolbar } from "@/components/TableToolbar"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import {
  Library,
  Plus,
  Edit2,
  Trash2,
  ArrowRight,
  FileQuestion,
} from "lucide-react"

interface BankItem {
  id: number
  title: string
  description: string | null
  level: string
  subject_id: number
  subject_name: string
  subject_code: string
  school_id: number
  school_name: string
  questions_count: number
  updated_at: string | null
}

interface SubjectOption {
  id: number
  name: string
  code: string
}

interface Props {
  banks: BankItem[]
  subjects: SubjectOption[]
  levels: string[]
}

export default function QuestionBankIndex({ banks = [], subjects = [], levels = [] }: Props) {
  const [search, setSearch] = React.useState("")
  const [subjectFilter, setSubjectFilter] = React.useState("all")
  const [levelFilter, setLevelFilter] = React.useState("all")
  const [modalOpen, setModalOpen] = React.useState(false)
  const [editingBank, setEditingBank] = React.useState<BankItem | null>(null)
  const [confirmDelete, setConfirmDelete] = React.useState<{ open: boolean; bank: BankItem | null; loading: boolean }>({
    open: false,
    bank: null,
    loading: false,
  })

  const form = useForm({
    title: "",
    subject_id: subjects[0]?.id ? String(subjects[0].id) : "",
    level: levels[0] || "7",
    description: "",
  })

  const openCreateModal = () => {
    setEditingBank(null)
    form.setData({
      title: "",
      subject_id: subjects[0]?.id ? String(subjects[0].id) : "",
      level: levels[0] || "7",
      description: "",
    })
    setModalOpen(true)
  }

  const openEditModal = (bank: BankItem) => {
    setEditingBank(bank)
    form.setData({
      title: bank.title,
      subject_id: String(bank.subject_id),
      level: bank.level,
      description: bank.description || "",
    })
    setModalOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingBank) {
      form.put(`/teacher/question-bank/${editingBank.id}`, {
        onSuccess: () => {
          setModalOpen(false)
          setEditingBank(null)
        },
      })
    } else {
      form.post("/teacher/question-bank", {
        onSuccess: () => {
          setModalOpen(false)
          form.reset()
        },
      })
    }
  }

  const handleDelete = () => {
    if (!confirmDelete.bank) return
    setConfirmDelete((prev) => ({ ...prev, loading: true }))
    router.delete(`/teacher/question-bank/${confirmDelete.bank.id}`, {
      onFinish: () => setConfirmDelete({ open: false, bank: null, loading: false }),
    })
  }

  const filteredBanks = banks.filter((b) => {
    if (subjectFilter !== "all" && String(b.subject_id) !== subjectFilter) return false
    if (levelFilter !== "all" && b.level !== levelFilter) return false
    const q = search.toLowerCase()
    return (
      b.title.toLowerCase().includes(q) ||
      b.subject_name.toLowerCase().includes(q) ||
      b.level.toLowerCase().includes(q)
    )
  })

  const bankPagination = useTablePagination(filteredBanks, 10, [search, subjectFilter, levelFilter])

  return (
    <TeacherLayout
      title="Bank Soal Induk"
      subtitle="Kelola kumpulan soal per mata pelajaran dan tingkat untuk digunakan di Kuis, UTS, dan UAS."
      actions={
        <Button size="sm" onClick={openCreateModal} className="gap-1.5 text-xs font-semibold">
          <Plus className="size-3.5" />
          <span>Buat Bank Soal</span>
        </Button>
      }
    >
      <Head title="Bank Soal Induk" />

      <div className="space-y-5">
        <TableToolbar
          align="right"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Cari judul bank soal atau mapel..."
          filters={[
            ...(subjects.length > 0
              ? [
                  {
                    key: "subject",
                    label: "Mata Pelajaran",
                    value: subjectFilter,
                    onChange: setSubjectFilter,
                    options: [
                      { value: "all", label: "Semua Mapel" },
                      ...subjects.map((s) => ({ value: String(s.id), label: s.name })),
                    ],
                  },
                ]
              : []),
            ...(levels.length > 0
              ? [
                  {
                    key: "level",
                    label: "Tingkat",
                    value: levelFilter,
                    onChange: setLevelFilter,
                    options: [
                      { value: "all", label: "Semua Tingkat" },
                      ...levels.map((lvl) => ({ value: lvl, label: `Tingkat ${lvl}` })),
                    ],
                  },
                ]
              : []),
          ]}
          onResetFilters={() => {
            setSubjectFilter("all")
            setLevelFilter("all")
          }}
        />

        {/* Question Bank Cards */}
        {filteredBanks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <Library className="size-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-sm font-semibold text-foreground">Belum Ada Paket Bank Soal</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4">
              Buat paket bank soal pertama Anda untuk mulai menyusun atau mengimpor butir soal.
            </p>
            <Button size="sm" onClick={openCreateModal} className="gap-1.5 text-xs font-semibold">
              <Plus className="size-3.5" />
              <span>Buat Bank Soal</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bankPagination.paginatedItems.map((bank) => (
              <div
                key={bank.id}
                className="rounded-xl border border-border bg-card p-4 shadow-2xs hover:border-primary/40 transition-all flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">
                        {bank.subject_name}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        Tingkat {bank.level}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => openEditModal(bank)}
                        className="size-7 p-0 text-muted-foreground hover:text-foreground"
                        title="Edit Bank Soal"
                      >
                        <Edit2 className="size-3.5" />
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => setConfirmDelete({ open: true, bank, loading: false })}
                        className="size-7 p-0 text-muted-foreground hover:text-destructive"
                        title="Hapus Bank Soal"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Link
                      href={`/teacher/question-bank/${bank.id}`}
                      className="text-sm font-semibold text-foreground hover:text-primary transition-colors line-clamp-2"
                    >
                      {bank.title}
                    </Link>
                    {bank.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {bank.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                    <FileQuestion className="size-3.5 text-primary" />
                    <strong className="text-foreground">{bank.questions_count}</strong> Butir Soal
                  </span>
                  <Link href={`/teacher/question-bank/${bank.id}`}>
                    <Button size="xs" variant="outline" className="text-xs gap-1">
                      <span>Kelola Soal</span>
                      <ArrowRight className="size-3" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
            </div>
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <TablePagination
                page={bankPagination.page}
                totalPages={bankPagination.totalPages}
                totalItems={bankPagination.totalItems}
                perPage={bankPagination.perPage}
                startItem={bankPagination.startItem}
                endItem={bankPagination.endItem}
                onPageChange={bankPagination.setPage}
                onPerPageChange={bankPagination.setPerPage}
                perPageOptions={[10, 20, 40]}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modal Create / Edit Question Bank */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="lg"
        title={editingBank ? "Edit Paket Bank Soal" : "Buat Paket Bank Soal Baru"}
        description="Kelompokkan soal berdasarkan mata pelajaran dan tingkat kelas agar mudah ditarik saat membuat ujian."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Judul Paket Bank Soal *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Bank Soal Matematika Kelas 7 - Semester Ganjil"
              value={form.data.title}
              onChange={(e) => form.setData("title", e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
            />
            {form.errors.title && <p className="text-[11px] text-destructive">{form.errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Mata Pelajaran *</label>
              <select
                required
                value={form.data.subject_id}
                onChange={(e) => form.setData("subject_id", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              >
                <option value="">Pilih Mata Pelajaran</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Tingkat / Jenjang *</label>
              <input
                type="text"
                required
                placeholder="Contoh: 7, 8, 9, 10"
                value={form.data.level}
                onChange={(e) => form.setData("level", e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-input bg-background"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Deskripsi (Opsional)</label>
            <textarea
              rows={3}
              placeholder="Catatan cakupan bab atau materi dalam paket soal ini..."
              value={form.data.description}
              onChange={(e) => form.setData("description", e.target.value)}
              className="w-full text-xs p-3 rounded-lg border border-input bg-background resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" loading={form.processing} className="font-semibold">
              {editingBank ? "Simpan Perubahan" : "Simpan Bank Soal"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, bank: null, loading: false })}
        onConfirm={handleDelete}
        title="Hapus Paket Bank Soal"
        message={`Apakah Anda yakin ingin menghapus "${confirmDelete.bank?.title}" beserta seluruh butir soal di dalamnya?`}
        confirmText="Hapus Bank Soal"
        variant="danger"
        loading={confirmDelete.loading}
      />
    </TeacherLayout>
  )
}
