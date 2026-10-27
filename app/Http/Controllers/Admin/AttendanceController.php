<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceRecord;
use App\Models\School;
use App\Models\StudentClass;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    /**
     * Display the administrative attendance monitoring and reports page.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();
        $activeYear = AcademicYear::where('is_aktif', true)->first();

        // Filter unit sekolah
        $selectedSchoolId = $request->query('school_id');
        if (! $isYayasanAdmin) {
            $selectedSchoolId = $user->school_id;
        }

        $schools = $isYayasanAdmin
            ? School::where('is_aktif', true)->get(['id', 'nama_unit', 'jenjang'])
            : School::where('id', $user->school_id)->get(['id', 'nama_unit', 'jenjang']);

        // Ambil rombel kelas berdasarkan filter sekolah
        $classesQuery = StudentClass::with(['school', 'homeroomTeacher', 'students'])
            ->when($selectedSchoolId, fn ($q) => $q->where('school_id', $selectedSchoolId));

        $classes = $classesQuery->get();
        $classIds = $classes->pluck('id');

        // Rekap kehadiran per rombel kelas
        $classRecaps = $classes->map(function (StudentClass $cls) {
            $attendances = Attendance::with('records')
                ->where('student_class_id', $cls->id)
                ->get();

            $totalSessions = $attendances->count();
            $allRecords = $attendances->flatMap->records;
            $totalRecords = $allRecords->count();

            $present = $allRecords->where('status', AttendanceStatus::Present)->count();
            $sick = $allRecords->where('status', AttendanceStatus::Sick)->count();
            $permit = $allRecords->where('status', AttendanceStatus::Permit)->count();
            $absent = $allRecords->where('status', AttendanceStatus::Absent)->count();

            $rate = $totalRecords > 0 ? round(($present / $totalRecords) * 100) : 100;

            return [
                'id' => $cls->id,
                'name' => $cls->name,
                'level' => $cls->level,
                'school_name' => $cls->school?->nama_unit,
                'homeroom_teacher' => $cls->homeroomTeacher?->name ?? 'Belum Ditentukan',
                'students_count' => $cls->students->count(),
                'total_sessions' => $totalSessions,
                'present_count' => $present,
                'sick_count' => $sick,
                'permit_count' => $permit,
                'absent_count' => $absent,
                'attendance_rate' => $rate,
            ];
        });

        // Rekapitulasi keseluruhan agregat
        $totalAllRecords = AttendanceRecord::whereHas('attendance', fn ($q) => $q->whereIn('student_class_id', $classIds))->count();
        $totalPresentAll = AttendanceRecord::where('status', AttendanceStatus::Present->value)
            ->whereHas('attendance', fn ($q) => $q->whereIn('student_class_id', $classIds))
            ->count();
        $totalSickAll = AttendanceRecord::where('status', AttendanceStatus::Sick->value)
            ->whereHas('attendance', fn ($q) => $q->whereIn('student_class_id', $classIds))
            ->count();
        $totalPermitAll = AttendanceRecord::where('status', AttendanceStatus::Permit->value)
            ->whereHas('attendance', fn ($q) => $q->whereIn('student_class_id', $classIds))
            ->count();
        $totalAbsentAll = AttendanceRecord::where('status', AttendanceStatus::Absent->value)
            ->whereHas('attendance', fn ($q) => $q->whereIn('student_class_id', $classIds))
            ->count();

        $overallRate = $totalAllRecords > 0 ? round(($totalPresentAll / $totalAllRecords) * 100) : 100;

        // Riwayat 10 sesi presensi terakhir
        $recentSessions = Attendance::with(['studentClass.school', 'homeroomTeacher', 'records'])
            ->whereIn('student_class_id', $classIds)
            ->orderByDesc('date')
            ->take(10)
            ->get()
            ->map(function (Attendance $att) {
                $total = $att->records->count();
                $present = $att->records->where('status', AttendanceStatus::Present)->count();

                return [
                    'id' => $att->id,
                    'date' => $att->date->toDateString(),
                    'formatted_date' => Carbon::parse($att->date)->translatedFormat('d M Y'),
                    'class_name' => $att->studentClass?->name,
                    'school_name' => $att->studentClass?->school?->nama_unit,
                    'homeroom_teacher' => $att->homeroomTeacher?->name ?? 'Wali Kelas',
                    'total_students' => $total,
                    'present' => $present,
                    'rate' => $total > 0 ? round(($present / $total) * 100) : 0,
                    'notes' => $att->notes ?? '-',
                ];
            });

        return Inertia::render('Admin/Attendance/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'selectedSchoolId' => $selectedSchoolId ? (int) $selectedSchoolId : null,
            'schools' => $schools,
            'summary' => [
                'total_classes' => $classes->count(),
                'total_sessions' => Attendance::whereIn('student_class_id', $classIds)->count(),
                'overall_rate' => $overallRate,
                'total_present' => $totalPresentAll,
                'total_sick' => $totalSickAll,
                'total_permit' => $totalPermitAll,
                'total_absent' => $totalAbsentAll,
            ],
            'classRecaps' => $classRecaps,
            'recentSessions' => $recentSessions,
            'activeAcademicYear' => $activeYear ? [
                'nama' => $activeYear->nama,
                'semester' => $activeYear->semester,
            ] : null,
        ]);
    }
}
