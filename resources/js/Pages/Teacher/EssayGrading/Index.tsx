import * as React from "react"
import { Head, Link } from "@inertiajs/react"
import { TeacherLayout } from "@/Layouts/TeacherLayout"
import { Button } from "@/components/Button"
import { Badge } from "@/components/Badge"
import { CheckSquare, ArrowRight } from "lucide-react"

interface ExamEssayItem {
  id: number
  title: string
  category: string
  class_name: string
  subject_name: string
  pending_count: number
  graded_count: number
}

export default function EssayGradingIndex({ exams = [] }: { exams: ExamEssayItem[] }) {
  return (
    <TeacherLayout
      title="Koreksi Esai Ujian"
      subtitle="Daftar sesi ujian yang memiliki butir soal esai untuk dinilai secara manual."
    >
      <Head title="Koreksi Esai Ujian" />

      {exams.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <CheckSquare className="size-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-sm font-semibold text-foreground">Belum Ada Antrean Koreksi Esai</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
            Ujian yang memiliki soal bertipe esai/uraian akan otomatis muncul di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="rounded-xl border border-border bg-card p-4 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {exam.category}
                  </Badge>
                  {exam.pending_count > 0 ? (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      {exam.pending_count} Perlu Dikoreksi
                    </span>
                  ) : (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Semua Selesai
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-foreground">{exam.title}</h3>
                <p className="text-xs text-muted-foreground">
                  {exam.class_name} • {exam.subject_name}
                </p>
              </div>

              <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Sudah Dinilai: <strong className="text-foreground">{exam.graded_count}</strong>
                </span>
                <Link href={`/teacher/essay-grading/${exam.id}`}>
                  <Button size="xs" variant="outline" className="text-xs gap-1">
                    <span>Buka Lembar Koreksi</span>
                    <ArrowRight className="size-3" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </TeacherLayout>
  )
}
