<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceRecord;
use App\Models\StudentClass;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    /**
     * Display the daily attendance input page for homeroom teachers.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $activeYear = AcademicYear::where('is_aktif', true)->first();

        // Cari kelas di mana guru yang login bertindak sebagai Wali Kelas
        $homeroomClass = StudentClass::with(['school'])
            ->where('homeroom_teacher_id', $user->id)
            ->first();

        if (! $homeroomClass) {
            // Guru bukan wali kelas: tampilkan halaman informasi dan daftar kelas beserta wali kelasnya
            $allSchoolClasses = StudentClass::with(['homeroomTeacher', 'school'])
                ->where('school_id', $user->school_id)
                ->get()
                ->map(fn (StudentClass $cls) => [
                    'id' => $cls->id,
                    'name' => $cls->name,
                    'level' => $cls->level,
                    'homeroom_teacher' => $cls->homeroomTeacher?->name ?? 'Belum Ditentukan',
                    'students_count' => $cls->students()->count(),
                ]);

            return Inertia::render('Teacher/Attendance/Index', [
                'isHomeroomTeacher' => false,
                'homeroomClass' => null,
                'schoolClasses' => $allSchoolClasses,
                'activeAcademicYear' => $activeYear ? [
                    'id' => $activeYear->id,
                    'nama' => $activeYear->nama,
                    'semester' => $activeYear->semester,
                ] : null,
            ]);
        }

        // Tanggal yang dipilih (default: hari ini)
        $selectedDate = $request->query('date', Carbon::today()->toDateString());

        // Ambil daftar siswa di kelas binaan wali kelas
        $students = $homeroomClass->students()
            ->orderBy('name')
            ->get(['users.id', 'users.name', 'users.identifier', 'users.email']);

        // Cari data presensi yang sudah tersimpan untuk tanggal terpilih
        $existingAttendance = Attendance::with('records')
            ->where('student_class_id', $homeroomClass->id)
            ->where('date', $selectedDate)
            ->first();

        $existingRecordsMap = [];
        if ($existingAttendance) {
            foreach ($existingAttendance->records as $rec) {
                $statusValue = $rec->status instanceof AttendanceStatus ? $rec->status->value : $rec->status;
                $existingRecordsMap[$rec->student_id] = [
                    'status' => $statusValue,
                    'notes' => $rec->notes ?? '',
                ];
            }
        }

        // Format data siswa dengan status presensi (default: present/hadir jika baru)
        $studentList = $students->map(function ($student) use ($existingRecordsMap) {
            $existing = $existingRecordsMap[$student->id] ?? null;

            return [
                'student_id' => $student->id,
                'name' => $student->name,
                'nisn' => $student->identifier ?? '-',
                'status' => $existing['status'] ?? AttendanceStatus::Present->value,
                'notes' => $existing['notes'] ?? '',
            ];
        });

        // Ambil riwayat presensi 7 sesi terakhir kelas ini
        $recentAttendances = Attendance::with('records')
            ->where('student_class_id', $homeroomClass->id)
            ->orderByDesc('date')
            ->take(7)
            ->get()
            ->map(function (Attendance $att) {
                $total = $att->records->count();
                $present = $att->records->where('status', AttendanceStatus::Present)->count();
                $sick = $att->records->where('status', AttendanceStatus::Sick)->count();
                $permit = $att->records->where('status', AttendanceStatus::Permit)->count();
                $absent = $att->records->where('status', AttendanceStatus::Absent)->count();

                return [
                    'id' => $att->id,
                    'date' => $att->date->toDateString(),
                    'formatted_date' => Carbon::parse($att->date)->translatedFormat('d M Y'),
                    'total' => $total,
                    'present' => $present,
                    'sick' => $sick,
                    'permit' => $permit,
                    'absent' => $absent,
                    'attendance_rate' => $total > 0 ? round(($present / $total) * 100) : 0,
                    'notes' => $att->notes,
                ];
            });

        // Hitung total akumulasi semester ini untuk kelas
        $totalSessions = Attendance::where('student_class_id', $homeroomClass->id)->count();

        return Inertia::render('Teacher/Attendance/Index', [
            'isHomeroomTeacher' => true,
            'homeroomClass' => [
                'id' => $homeroomClass->id,
                'name' => $homeroomClass->name,
                'level' => $homeroomClass->level,
                'school_name' => $homeroomClass->school?->nama_unit,
                'students_count' => $students->count(),
            ],
            'selectedDate' => $selectedDate,
            'isToday' => $selectedDate === Carbon::today()->toDateString(),
            'isSaved' => ! is_null($existingAttendance),
            'attendanceNotes' => $existingAttendance?->notes ?? '',
            'students' => $studentList,
            'recentAttendances' => $recentAttendances,
            'classStats' => [
                'total_sessions' => $totalSessions,
                'total_students' => $students->count(),
            ],
            'activeAcademicYear' => $activeYear ? [
                'id' => $activeYear->id,
                'nama' => $activeYear->nama,
                'semester' => $activeYear->semester,
            ] : null,
        ]);
    }

    /**
     * Store or update the daily attendance for the teacher's homeroom class.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        // Validasi input
        $validated = $request->validate([
            'student_class_id' => ['required', 'exists:student_classes,id'],
            'date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
            'records' => ['required', 'array', 'min:1'],
            'records.*.student_id' => ['required', 'exists:users,id'],
            'records.*.status' => ['required', 'in:present,sick,permit,absent'],
            'records.*.notes' => ['nullable', 'string', 'max:255'],
        ], [
            'records.required' => 'Daftar presensi siswa tidak boleh kosong.',
            'records.*.status.in' => 'Status kehadiran tidak valid.',
        ]);

        // Pastikan guru yang sedang login adalah Wali Kelas dari kelas ini
        $homeroomClass = StudentClass::where('id', $validated['student_class_id'])
            ->where('homeroom_teacher_id', $user->id)
            ->first();

        if (! $homeroomClass) {
            abort(403, 'Anda hanya memiliki wewenang mencatat presensi untuk kelas yang Anda bina sebagai Wali Kelas.');
        }

        $activeYear = AcademicYear::where('is_aktif', true)->first();
        if (! $activeYear) {
            return back()->with('error', 'Tidak ada tahun ajaran aktif yang terkonfigurasi.');
        }

        DB::transaction(function () use ($validated, $homeroomClass, $activeYear, $user) {
            // 1. Simpan atau perbarui sesi presensi harian
            $attendance = Attendance::updateOrCreate(
                [
                    'student_class_id' => $homeroomClass->id,
                    'date' => $validated['date'],
                ],
                [
                    'academic_year_id' => $activeYear->id,
                    'homeroom_teacher_id' => $user->id,
                    'notes' => $validated['notes'] ?? null,
                ]
            );

            // 2. Simpan atau perbarui data kehadiran tiap siswa
            foreach ($validated['records'] as $record) {
                AttendanceRecord::updateOrCreate(
                    [
                        'attendance_id' => $attendance->id,
                        'student_id' => $record['student_id'],
                    ],
                    [
                        'status' => $record['status'],
                        'notes' => $record['notes'] ?? null,
                    ]
                );
            }
        });

        $formattedDate = Carbon::parse($validated['date'])->translatedFormat('d F Y');

        return redirect()->route('teacher.attendance.index', ['date' => $validated['date']])
            ->with('success', "Presensi harian {$homeroomClass->name} tanggal {$formattedDate} berhasil disimpan.");
    }
}
