<?php

namespace Database\Seeders;

use App\Enums\AttendanceStatus;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceRecord;
use App\Models\StudentClass;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class AttendanceSeeder extends Seeder
{
    /**
     * Run the database seeds for realistic attendance records.
     */
    public function run(): void
    {
        $activeYear = AcademicYear::where('is_aktif', true)->first();
        if (! $activeYear) {
            return;
        }

        $classes = StudentClass::with(['students', 'homeroomTeacher'])->get();

        // 5 tanggal hari sekolah terakhir (excluding weekends if necessary, or recent consecutive days)
        $dates = [
            Carbon::today()->subDays(4)->toDateString(),
            Carbon::today()->subDays(3)->toDateString(),
            Carbon::today()->subDays(2)->toDateString(),
            Carbon::today()->subDays(1)->toDateString(),
            Carbon::today()->toDateString(),
        ];

        foreach ($classes as $class) {
            if (! $class->homeroom_teacher_id || $class->students->isEmpty()) {
                continue;
            }

            foreach ($dates as $index => $date) {
                $sessionNotes = match ($index) {
                    0 => 'Pembelajaran berjalan kondusif, materi semester gasal dimulai.',
                    1 => 'Seluruh siswa mengikuti kegiatan literasi pagi dengan tertib.',
                    2 => 'Siswa berpartisipasi aktif dalam kegiatan belajar mengajar.',
                    3 => 'Kegiatan bimbingan belajar wali kelas dan motivasi belajar.',
                    4 => 'Presensi harian terjadwal, upacara bendera dan pembelajaran normal.',
                    default => 'Presensi harian tercatat.',
                };

                $attendance = Attendance::updateOrCreate(
                    [
                        'student_class_id' => $class->id,
                        'date' => $date,
                    ],
                    [
                        'academic_year_id' => $activeYear->id,
                        'homeroom_teacher_id' => $class->homeroom_teacher_id,
                        'notes' => $sessionNotes,
                    ]
                );

                foreach ($class->students as $studentIndex => $student) {
                    // Beri variasi realistis (kebanyakan hadir, sesekali sakit / izin)
                    $status = AttendanceStatus::Present;
                    $notes = null;

                    if ($studentIndex === 1 && $index === 1) {
                        $status = AttendanceStatus::Sick;
                        $notes = 'Surat dokter: Sakit demam';
                    } elseif ($studentIndex === 3 && $index === 2) {
                        $status = AttendanceStatus::Permit;
                        $notes = 'Izin keperluan keluarga (tertulis)';
                    } elseif ($studentIndex === 4 && $index === 3) {
                        $status = AttendanceStatus::Sick;
                        $notes = 'Izin istirahat di UKS / flu';
                    }

                    AttendanceRecord::updateOrCreate(
                        [
                            'attendance_id' => $attendance->id,
                            'student_id' => $student->id,
                        ],
                        [
                            'status' => $status->value,
                            'notes' => $notes,
                        ]
                    );
                }
            }
        }
    }
}
