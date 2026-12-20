<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\AttendanceRecord;
use App\Services\Mdm\MdmMasterDataService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display the administrative attendance monitoring and reports page.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();
        $activeYear = $this->mdm->getActiveAcademicYear();

        $selectedSchoolId = $request->query('school_id') ? (int) $request->query('school_id') : null;
        if (! $isYayasanAdmin) {
            $selectedSchoolId = $user->school_id ? (int) $user->school_id : null;
        }

        $allUnits = $this->mdm->getUnits(onlyActive: true);
        $schools = ($isYayasanAdmin ? $allUnits : $allUnits->where('id', $user->school_id))
            ->map(fn (array $u): array => [
                'id' => $u['id'],
                'nama_unit' => $u['nama_unit'],
                'jenjang' => $u['jenjang'],
            ])
            ->values();

        $classes = $this->mdm->getClasses($selectedSchoolId, $activeYear['id'] ?? null);
        $classIds = $classes->pluck('id')->all();
        $classesMap = $classes->keyBy('id');
        $teachersMap = $this->mdm->getTeachers()->keyBy('id');
        $studentsByClass = $this->mdm->getClassStudentsBatch($classIds);

        $attendancesByClass = Attendance::with('records')
            ->whereIn('student_class_id', $classIds)
            ->get()
            ->groupBy('student_class_id');

        $classRecaps = $classes->map(function (array $cls) use ($attendancesByClass, $studentsByClass) {
            $attendances = $attendancesByClass->get($cls['id'], collect());
            $totalSessions = $attendances->count();
            $allRecords = $attendances->flatMap->records;
            $totalRecords = $allRecords->count();

            $present = $allRecords->where('status', AttendanceStatus::Present)->count();
            $sick = $allRecords->where('status', AttendanceStatus::Sick)->count();
            $permit = $allRecords->where('status', AttendanceStatus::Permit)->count();
            $absent = $allRecords->where('status', AttendanceStatus::Absent)->count();

            $rate = $totalRecords > 0 ? round(($present / $totalRecords) * 100) : 100;

            return [
                'id' => $cls['id'],
                'name' => $cls['name'],
                'level' => $cls['level'],
                'school_name' => $cls['school_name'],
                'homeroom_teacher' => $cls['homeroom_teacher_name'] ?? 'Belum Ditentukan',
                'students_count' => $studentsByClass->get($cls['id'], collect())->count(),
                'total_sessions' => $totalSessions,
                'present_count' => $present,
                'sick_count' => $sick,
                'permit_count' => $permit,
                'absent_count' => $absent,
                'attendance_rate' => $rate,
            ];
        })->values();

        $totalSessionsAll = Attendance::whereIn('student_class_id', $classIds)->count();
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

        $recentSessions = Attendance::with('records')
            ->whereIn('student_class_id', $classIds)
            ->orderByDesc('date')
            ->take(10)
            ->get()
            ->map(function (Attendance $att) use ($classesMap, $teachersMap) {
                $cls = $classesMap->get($att->student_class_id);
                $teacher = $teachersMap->get($att->homeroom_teacher_id);
                $total = $att->records->count();
                $present = $att->records->where('status', AttendanceStatus::Present)->count();

                return [
                    'id' => $att->id,
                    'date' => $att->date->toDateString(),
                    'formatted_date' => Carbon::parse($att->date)->translatedFormat('d M Y'),
                    'class_name' => $cls['name'] ?? '-',
                    'school_name' => $cls['school_name'] ?? '-',
                    'homeroom_teacher' => $teacher['name'] ?? ($cls['homeroom_teacher_name'] ?? '-'),
                    'present' => $present,
                    'present_count' => $present,
                    'total_students' => $total,
                    'rate' => $total > 0 ? (int) round(($present / $total) * 100) : 0,
                    'notes' => $att->notes ?: '-',
                ];
            });

        return Inertia::render('Admin/Attendance/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'selectedSchoolId' => $selectedSchoolId,
            'schools' => $schools,
            'summary' => [
                'total_classes' => $classes->count(),
                'total_sessions' => $totalSessionsAll,
                'overall_rate' => $overallRate,
                'total_records' => $totalAllRecords,
                'total_present' => $totalPresentAll,
                'total_sick' => $totalSickAll,
                'total_permit' => $totalPermitAll,
                'total_absent' => $totalAbsentAll,
            ],
            'classRecaps' => $classRecaps,
            'recentSessions' => $recentSessions,
            'activeAcademicYear' => $activeYear ? [
                'nama' => $activeYear['nama'],
                'semester' => $activeYear['semester'],
            ] : null,
        ]);
    }
}
