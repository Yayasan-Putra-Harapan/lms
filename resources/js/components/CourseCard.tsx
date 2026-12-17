import * as React from "react"
import { Link } from "@inertiajs/react"
import { ArrowRight, BookOpen, CalendarDays, Clock, Eye, MapPin, UserCheck } from "lucide-react"
import { cn } from "cn"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"

export interface CourseScheduleSlot {
  day: string
  time: string
  room: string
}

export interface CoursePreviewData {
  id: number
  href: string
  code: string
  title: string
  teacherName: string
  className?: string
  publishedTopicsCount?: number
  pendingAssignmentsCount?: number
  schedules?: CourseScheduleSlot[]
}

export interface CourseCardProps {
  href: string
  code: string
  title: string
  teacherName: string
  meta?: React.ReactNode
  schedules?: CourseScheduleSlot[]
  onPreview?: () => void
  className?: string
}

export function CourseCard({
  href,
  code,
  title,
  teacherName,
  meta,
  schedules = [],
  onPreview,
  className,
}: CourseCardProps) {
  const firstSchedule = schedules[0]

  return (
    <div
      className={cn(
        "group rounded-2xl border border-border/80 bg-card p-5 shadow-2xs transition-all hover:shadow-md hover:border-border flex flex-col justify-between gap-4",
        className
      )}
    >
      <div className="space-y-3.5">
        {/* Top Row: Icon + Subject Code */}
        <div className="flex items-center justify-between gap-2">
          <div className="size-9 rounded-xl bg-muted/80 border border-border/60 text-primary flex items-center justify-center shrink-0">
            <BookOpen className="size-4" />
          </div>
          <span className="inline-flex items-center rounded-full bg-muted/70 px-2.5 py-0.5 text-[11px] font-medium font-mono text-muted-foreground">
            {code}
          </span>
        </div>

        {/* Title & Teacher */}
        <div className="space-y-1">
          <h3 className="text-base font-bold tracking-tight text-foreground line-clamp-2 leading-snug">
            {title}
          </h3>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5 truncate">
            <UserCheck className="size-3.5 shrink-0" />
            <span className="truncate">{teacherName}</span>
          </p>
        </div>

        {/* Metadata Chips (Schedule & Topics/Assignments) */}
        {(firstSchedule || meta) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {firstSchedule && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                <Clock className="size-3 shrink-0" />
                <span>
                  {firstSchedule.day}, {firstSchedule.time}
                  {schedules.length > 1 ? ` (+${schedules.length - 1})` : ""}
                </span>
              </span>
            )}
            {meta && (
              <span className="inline-flex items-center rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                {meta}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Divider + 2 Action Buttons */}
      <div className="pt-3.5 border-t border-border/60 flex items-center gap-2">
        {onPreview && (
          <button
            type="button"
            onClick={onPreview}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted/60 text-xs font-medium text-foreground transition-colors cursor-pointer"
          >
            <Eye className="size-3.5 text-muted-foreground" />
            <span>Pratinjau</span>
          </button>
        )}
        <Link
          href={href}
          prefetch
          cacheFor="30s"
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground shadow-2xs transition-colors"
        >
          <span>Masuk</span>
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  )
}

export function CoursePreviewDialog({
  course,
  onClose,
}: {
  course: CoursePreviewData | null
  onClose: () => void
}) {
  if (!course) return null

  return (
    <Dialog open={!!course} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-w-[95vw] bg-card text-foreground">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="font-mono text-[11px]">
              {course.code}
            </Badge>
            {course.className && (
              <Badge variant="secondary" className="text-[11px]">
                {course.className.replace(/\s*\([^)]*(?:\d{4}|ganjil|genap)[^)]*\)\s*$/i, "").trim()}
              </Badge>
            )}
          </div>
          <DialogTitle className="text-lg font-bold tracking-tight">
            {course.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5">
            <UserCheck className="size-3.5" />
            <span>Guru Pengampu: {course.teacherName}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Stats */}
          {(course.publishedTopicsCount !== undefined || course.pendingAssignmentsCount !== undefined) && (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
                <span className="text-[11px] text-muted-foreground block">Pertemuan Aktif</span>
                <strong className="text-base font-bold text-foreground">
                  {course.publishedTopicsCount ?? 0} Pertemuan
                </strong>
              </div>
              {course.pendingAssignmentsCount !== undefined && (
                <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
                  <span className="text-[11px] text-muted-foreground block">Tugas Belum Kumpul</span>
                  <strong className="text-base font-bold text-foreground">
                    {course.pendingAssignmentsCount} Tugas
                  </strong>
                </div>
              )}
            </div>
          )}

          {/* Schedules */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-primary" />
              <span>Jadwal Pelajaran</span>
            </h4>
            {!course.schedules || course.schedules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                Jadwal pelajaran belum diatur di Master Data.
              </div>
            ) : (
              <div className="space-y-2">
                {course.schedules.map((sch, idx) => (
                  <div
                    key={`${sch.day}-${sch.time}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2 font-medium text-foreground">
                      <Clock className="size-3.5 text-primary shrink-0" />
                      <span>
                        {sch.day}, {sch.time}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
                      <MapPin className="size-3 shrink-0" />
                      {sch.room}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="text-xs">
              Tutup
            </Button>
            <Link href={course.href} prefetch cacheFor="30s">
              <Button type="button" size="sm" className="text-xs gap-1.5">
                <span>Masuk ke Pertemuan</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CourseCard
