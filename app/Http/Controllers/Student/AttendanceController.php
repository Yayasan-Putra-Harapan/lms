<?php

namespace App\Http\Controllers\Student;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\AttendanceRecord;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    /**
     * Display the student's personal attendance summary and history.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $activeYear = AcademicYear::where('is_aktif', true)->first();

        // Ambil kelas aktif siswa beserta wali kelasnya
        $studentClass = $user->studentClasses()
            ->with(['school', 'homeroomTeacher'])
            ->first();

        if (! $studentClass) {
            return Inertia::render('Student/Attendance/Index', [
                'hasEnrollment' => false,
                'studentClass' => null,
                'summary' => [
                    'total_sessions' => 0,
                    'present_count' => 0,
                    'sick_count' => 0,
                    'permit_count' => 0,
                    'absent_count' => 0,
                    'percentage' => 0,
                ],
                'records' => [],
                'activeAcademicYear' => $activeYear ? [
                    'nama' => $activeYear->nama,
                    'semester' => $activeYear->semester,
                ] : null,
            ]);
        }

        // Ambil seluruh catatan presensi siswa di kelas ini
        $records = AttendanceRecord::with(['attendance.homeroomTeacher'])
            ->where('student_id', $user->id)
            ->whereHas('attendance', fn ($q) => $q->where('student_class_id', $studentClass->id))
            ->get()
            ->sortByDesc(fn ($rec) => $rec->attendance->date);

        $totalSessions = $records->count();
        $presentCount = $records->where('status', AttendanceStatus::Present)->count();
        $sickCount = $records->where('status', AttendanceStatus::Sick)->count();
        $permitCount = $records->where('status', AttendanceStatus::Permit)->count();
        $absentCount = $records->where('status', AttendanceStatus::Absent)->count();

        $percentage = $totalSessions > 0 ? round(($presentCount / $totalSessions) * 100) : 100;

        $formattedRecords = $records->map(function (AttendanceRecord $rec) {
            $att = $rec->attendance;
            $statusEnum = $rec->status instanceof AttendanceStatus ? $rec->status : AttendanceStatus::tryFrom($rec->status);

            return [
                'id' => $rec->id,
                'date' => $att->date->toDateString(),
                'formatted_date' => Carbon::parse($att->date)->translatedFormat('l, d F Y'),
                'status' => $statusEnum?->value ?? $rec->status,
                'status_label' => $statusEnum?->label() ?? ucfirst((string) $rec->status),
                'status_badge' => $statusEnum?->badgeVariant() ?? 'default',
                'notes' => $rec->notes ?: ($att->notes ?: '-'),
                'recorded_by' => $att->homeroomTeacher?->name ?? 'Wali Kelas',
            ];
        })->values();

        return Inertia::render('Student/Attendance/Index', [
            'hasEnrollment' => true,
            'studentClass' => [
                'id' => $studentClass->id,
                'name' => $studentClass->name,
                'level' => $studentClass->level,
                'school_name' => $studentClass->school?->nama_unit,
                'homeroom_teacher' => $studentClass->homeroomTeacher?->name ?? 'Belum Ditentukan',
            ],
            'summary' => [
                'total_sessions' => $totalSessions,
                'present_count' => $presentCount,
                'sick_count' => $sickCount,
                'permit_count' => $permitCount,
                'absent_count' => $absentCount,
                'percentage' => $percentage,
            ],
            'records' => $formattedRecords,
            'activeAcademicYear' => $activeYear ? [
                'nama' => $activeYear->nama,
                'semester' => $activeYear->semester,
            ] : null,
        ]);
    }
}
