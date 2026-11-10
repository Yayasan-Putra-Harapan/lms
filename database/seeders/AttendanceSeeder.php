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

        // Variasi catatan sesi presensi yang realistis
        $sampleNotes = [
            'Pembelajaran berjalan kondusif, seluruh siswa hadir tepat waktu.',
            'Kegiatan literasi dan doa pagi dipimpin oleh ketua kelas.',
            'Upacara bendera hari Senin dan pembinaan wali kelas.',
            'Pembelajaran aktif, diskusi kelompok materi kurikulum berjalan lancar.',
            'Seluruh siswa mengikuti kegiatan tadarus/renungan pagi bersama.',
            'Pemberian bimbingan motivasi belajar menghadapi asesmen tengah semester.',
            'Pembelajaran di laboratorium komputer, presensi tertib.',
            'Bimbingan wali kelas tentang kedisiplinan dan kebersihan kelas.',
            'Kegiatan senam pagi dan jumat bersih bersama wali kelas.',
            'Kegiatan belajar mengajar normal, penugasan kelompok dikerjakan baik.',
        ];

        foreach ($classes as $class) {
            if (! $class->homeroom_teacher_id || $class->students->isEmpty()) {
                continue;
            }

            // Untuk Kelas 7-A: Buat data presensi lengkap semester ini (sejak awal semester Juli 2026 s/d hari ini 10 Nov 2026)
            // Untuk kelas lain: Buat data presensi 10 hari sekolah terakhir
            $dates = [];

            if ($class->name === 'Kelas 7-A') {
                // Hari sekolah (Senin - Jumat) dari 21 Juli 2026 sampai hari ini (10 November 2026)
                $startDate = Carbon::create(2026, 7, 21);
                $endDate = Carbon::today(); // 2026-11-10

                for ($date = $startDate->copy(); $date->lte($endDate); $date->addDay()) {
                    if (! $date->isWeekend()) {
                        $dates[] = $date->toDateString();
                    }
                }
            } else {
                // 10 hari sekolah terakhir untuk kelas lainnya
                $checkDate = Carbon::today();
                while (count($dates) < 10) {
                    if (! $checkDate->isWeekend()) {
                        $dates[] = $checkDate->toDateString();
                    }
                    $checkDate->subDay();
                }
                $dates = array_reverse($dates);
            }

            foreach ($dates as $index => $date) {
                $sessionNotes = $sampleNotes[$index % count($sampleNotes)];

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
                    // Pola kehadiran realistis:
                    // 90% Hadir, 5% Sakit, 3% Izin, 2% Alfa
                    $seed = ($studentIndex * 13 + $index * 7) % 100;

                    $status = AttendanceStatus::Present;
                    $notes = null;

                    if ($seed === 3 || $seed === 17) {
                        $status = AttendanceStatus::Sick;
                        $notes = 'Surat dokter: Sakit flu/demam';
                    } elseif ($seed === 28 || $seed === 42) {
                        $status = AttendanceStatus::Permit;
                        $notes = 'Izin tertulis keperluan keluarga';
                    } elseif ($seed === 88 && $studentIndex % 5 === 0) {
                        $status = AttendanceStatus::Absent;
                        $notes = 'Tanpa keterangan (Alfa)';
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
