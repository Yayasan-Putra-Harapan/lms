import * as React from "react"
import { Head } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { CalendarDays, Clock } from "lucide-react"
import { Badge } from "@/components/Badge"
import { EmptyState } from "@/components/EmptyState"

interface ScheduleSlot {
  id: string
  day: string
  time: string
  jam_ke?: number | null
  subject: string
  subject_code: string
  teacher: string
  room: string
}

interface StudentScheduleProps {
  hasEnrollment: boolean
  studentClass?: {
    id: number
    name: string
    school_name?: string | null
  } | null
  activeAcademicYear?: {
    nama: string
    semester: string
  } | null
  schedules: ScheduleSlot[]
}

const subjectColors = [
  "bg-[#dff2fe] text-[#0f2d4a] border-sky-200 dark:bg-sky-950/70 dark:text-sky-100 dark:border-sky-800/60",
  "bg-[#d7f7ee] text-emerald-950 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-100 dark:border-emerald-800/60",
  "bg-[#e3e4ff] text-indigo-950 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-100 dark:border-indigo-800/60",
  "bg-[#ffe0e6] text-rose-950 border-rose-200 dark:bg-rose-950/70 dark:text-rose-100 dark:border-rose-800/60",
  "bg-[#fef0c7] text-amber-950 border-amber-200 dark:bg-amber-950/70 dark:text-amber-100 dark:border-amber-800/60",
  "bg-[#e4f7cf] text-lime-950 border-lime-200 dark:bg-lime-950/70 dark:text-lime-100 dark:border-lime-800/60",
]

function getSubjectColor(subject: string): string {
  let hash = 0
  for (let i = 0; i < subject.length; i++) {
    hash = (hash * 31 + subject.charCodeAt(i)) >>> 0
  }
  return subjectColors[hash % subjectColors.length]
}

function formatClassLabel(className: string): string {
  return className.replace(/\s*\([^)]*(?:\d{4}|ganjil|genap)[^)]*\)\s*$/i, "").trim()
}

export default function StudentScheduleIndex({
  hasEnrollment,
  studentClass,
  activeAcademicYear,
  schedules = [],
}: StudentScheduleProps) {
  const days = React.useMemo(() => {
    const baseDays = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
    const hasSunday = schedules.some((s) => s.day.toLowerCase() === "minggu")
    return hasSunday ? [...baseDays, "Minggu"] : baseDays
  }, [schedules])

  const timeSlots = React.useMemo(() => {
    const unique = Array.from(new Set(schedules.map((s) => s.time)))
    return unique.sort((a, b) => a.localeCompare(b))
  }, [schedules])

  return (
    <StudentLayout
      title="Jadwal Pelajaran"
      subtitle={
        studentClass
          ? `Jadwal pelajaran mingguan untuk ${formatClassLabel(studentClass.name)}.`
          : "Kalender jadwal pelajaran mingguan Anda."
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {studentClass && (
            <Badge variant="outline" className="gap-1.5 py-1.5 px-3 rounded-lg">
              <span>{formatClassLabel(studentClass.name)}</span>
            </Badge>
          )}
          {activeAcademicYear && (
            <Badge variant="info" className="gap-1.5 py-1.5 px-3 rounded-lg">
              <CalendarDays className="size-3.5" />
              <span>
                Semester {activeAcademicYear.semester} ({activeAcademicYear.nama})
              </span>
            </Badge>
          )}
        </div>
      }
    >
      <Head title="Jadwal Pelajaran" />

      {!hasEnrollment ? (
        <EmptyState
          icon={<CalendarDays className="size-6" />}
          title="Belum Terdaftar di Rombel"
          description="Akun Anda belum terhubung dengan rombongan belajar aktif di Master Data. Silakan hubungi administrator sekolah."
        />
      ) : schedules.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-6" />}
          title="Jadwal Pelajaran Belum Tersedia"
          description="Jadwal pelajaran untuk kelas Anda pada semester aktif ini belum diatur di Master Data."
        />
      ) : (
        <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              {/* Header Hari */}
              <div
                className="grid border-b border-border/80 bg-muted/40"
                style={{ gridTemplateColumns: `130px repeat(${days.length}, minmax(0, 1fr))` }}
              >
                <div className="p-3.5 text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Clock className="size-3.5" />
                  <span>Waktu</span>
                </div>
                {days.map((day) => (
                  <div
                    key={day}
                    className="p-3.5 text-xs font-bold text-foreground text-center border-l border-border/60"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Baris Jam Pelajaran */}
              {timeSlots.map((slot) => (
                <div
                  key={slot}
                  className="grid border-b border-border/60 last:border-b-0"
                  style={{ gridTemplateColumns: `130px repeat(${days.length}, minmax(0, 1fr))` }}
                >
                  <div className="p-3.5 text-xs font-mono font-medium text-muted-foreground flex items-center">
                    {slot}
                  </div>
                  {days.map((day) => {
                    const slotItems = schedules.filter(
                      (s) => s.day.toLowerCase() === day.toLowerCase() && s.time === slot
                    )
                    return (
                      <div
                        key={`${day}-${slot}`}
                        className="p-2 border-l border-border/60 min-h-[92px] flex flex-col gap-1.5"
                      >
                        {slotItems.length > 0 ? (
                          slotItems.map((item) => (
                            <div
                              key={item.id}
                              className={`w-full flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-1.5 shadow-2xs ${getSubjectColor(item.subject)}`}
                            >
                              <span className="text-xs font-bold leading-snug line-clamp-2">
                                {item.subject}
                              </span>
                              <div className="space-y-0.5 text-[10px] opacity-80">
                                <span className="block truncate">{item.teacher}</span>
                                <span className="font-mono block truncate">{item.room}</span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="w-full flex-1 rounded-xl border border-dashed border-border/40 bg-muted/10 flex items-center justify-center text-[11px] text-muted-foreground/40">
                            &mdash;
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </StudentLayout>
  )
}
