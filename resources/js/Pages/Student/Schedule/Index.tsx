import * as React from "react"
import { Head } from "@inertiajs/react"
import { StudentLayout } from "@/Layouts/StudentLayout"
import { CalendarDays, Clock, Info } from "lucide-react"
import { Badge } from "@/components/Badge"
import { Alert } from "@/components/Alert"

interface ScheduleSlot {
  id: string
  day: "Senin" | "Selasa" | "Rabu" | "Kamis" | "Jumat" | "Sabtu"
  time: string
  subject: string
  teacher: string
  room: string
  color: string
}

const days: ScheduleSlot["day"][] = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]

const timeSlots = [
  "07:30 - 09:00",
  "09:15 - 10:45",
  "11:00 - 12:30",
  "13:30 - 15:00",
]

// Data jadwal statis sementara sambil menunggu integrasi jadwal dari backend
const staticSchedule: ScheduleSlot[] = [
  {
    id: "1",
    day: "Senin",
    time: "07:30 - 09:00",
    subject: "Matematika",
    teacher: "Budi Santoso, S.Pd",
    room: "Ruang 7-A",
    color: "bg-[#dff2fe] text-[#0f2d4a] border-sky-200 dark:bg-sky-950/70 dark:text-sky-100 dark:border-sky-800/60",
  },
  {
    id: "2",
    day: "Senin",
    time: "09:15 - 10:45",
    subject: "Bahasa Indonesia",
    teacher: "Siti Aminah, S.Pd",
    room: "Ruang 7-A",
    color: "bg-[#d7f7ee] text-emerald-950 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-100 dark:border-emerald-800/60",
  },
  {
    id: "3",
    day: "Selasa",
    time: "07:30 - 09:00",
    subject: "Ilmu Pengetahuan Alam",
    teacher: "Ahmad Fauzi, M.Pd",
    room: "Lab IPA",
    color: "bg-[#e3e4ff] text-indigo-950 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-100 dark:border-indigo-800/60",
  },
  {
    id: "4",
    day: "Selasa",
    time: "11:00 - 12:30",
    subject: "Bahasa Inggris",
    teacher: "Dewi Lestari, S.Pd",
    room: "Ruang 7-A",
    color: "bg-[#ffe0e6] text-rose-950 border-rose-200 dark:bg-rose-950/70 dark:text-rose-100 dark:border-rose-800/60",
  },
  {
    id: "5",
    day: "Rabu",
    time: "07:30 - 09:00",
    subject: "Pendidikan Agama",
    teacher: "Ust. Hendra Wijaya",
    room: "Ruang 7-A",
    color: "bg-[#fef0c7] text-amber-950 border-amber-200 dark:bg-amber-950/70 dark:text-amber-100 dark:border-amber-800/60",
  },
  {
    id: "6",
    day: "Rabu",
    time: "09:15 - 10:45",
    subject: "Informatika",
    teacher: "Rizky Pratama, S.Kom",
    room: "Lab Komputer",
    color: "bg-[#e4f7cf] text-lime-950 border-lime-200 dark:bg-lime-950/70 dark:text-lime-100 dark:border-lime-800/60",
  },
  {
    id: "7",
    day: "Kamis",
    time: "07:30 - 09:00",
    subject: "Ilmu Pengetahuan Sosial",
    teacher: "Ratna Sari, S.Pd",
    room: "Ruang 7-A",
    color: "bg-[#dff2fe] text-[#0f2d4a] border-sky-200 dark:bg-sky-950/70 dark:text-sky-100 dark:border-sky-800/60",
  },
  {
    id: "8",
    day: "Kamis",
    time: "11:00 - 12:30",
    subject: "Matematika",
    teacher: "Budi Santoso, S.Pd",
    room: "Ruang 7-A",
    color: "bg-[#d7f7ee] text-emerald-950 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-100 dark:border-emerald-800/60",
  },
  {
    id: "9",
    day: "Jumat",
    time: "07:30 - 09:00",
    subject: "Pendidikan Pancasila",
    teacher: "Hadi Kusuma, S.Pd",
    room: "Ruang 7-A",
    color: "bg-[#e3e4ff] text-indigo-950 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-100 dark:border-indigo-800/60",
  },
  {
    id: "10",
    day: "Sabtu",
    time: "09:15 - 10:45",
    subject: "Seni Budaya & Prakarya",
    teacher: "Maya Putri, S.Sn",
    room: "Ruang Seni",
    color: "bg-[#ffe0e6] text-rose-950 border-rose-200 dark:bg-rose-950/70 dark:text-rose-100 dark:border-rose-800/60",
  },
]

export default function StudentScheduleIndex() {
  return (
    <StudentLayout
      title="Jadwal Pelajaran"
      subtitle="Kalender jadwal pelajaran mingguan untuk memudahkan pemantauan sesi belajar Anda."
      actions={
        <Badge variant="info" className="gap-1.5 py-1.5 px-3 rounded-lg">
          <CalendarDays className="size-3.5" />
          <span>Jadwal Mingguan</span>
        </Badge>
      }
    >
      <Head title="Jadwal Pelajaran" />

      <div className="space-y-5">
        <Alert
          type="info"
          title="Informasi Jadwal"
          description="Tampilan ini menggunakan contoh jadwal statis sementara sambil menunggu integrasi data jadwal resmi dari sekolah."
        />

        {/* Weekly Calendar Grid (LearnSphere-inspired) */}
        <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              {/* Header Hari */}
              <div className="grid grid-cols-7 border-b border-border/80 bg-muted/40">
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
                  className="grid grid-cols-7 border-b border-border/60 last:border-b-0"
                >
                  <div className="p-3.5 text-xs font-mono font-medium text-muted-foreground flex items-center">
                    {slot}
                  </div>
                  {days.map((day) => {
                    const item = staticSchedule.find(
                      (s) => s.day === day && s.time === slot
                    )
                    return (
                      <div
                        key={`${day}-${slot}`}
                        className="p-2 border-l border-border/60 min-h-[92px] flex items-stretch"
                      >
                        {item ? (
                          <div
                            className={`w-full rounded-xl border p-2.5 flex flex-col justify-between gap-1.5 shadow-2xs ${item.color}`}
                          >
                            <span className="text-xs font-bold leading-snug line-clamp-2">
                              {item.subject}
                            </span>
                            <div className="space-y-0.5 text-[10px] opacity-80">
                              <span className="block truncate">{item.teacher}</span>
                              <span className="font-mono block">{item.room}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="w-full rounded-xl border border-dashed border-border/40 bg-muted/10 flex items-center justify-center text-[11px] text-muted-foreground/40">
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
      </div>
    </StudentLayout>
  )
}
