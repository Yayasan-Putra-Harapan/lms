<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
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

        $startDate = $this->normalizeDate($request->query('start_date'));
        $endDate = $this->normalizeDate($request->query('end_date'));

        if ($startDate && $endDate && $startDate > $endDate) {
            [$startDate, $endDate] = [$endDate, $startDate];
        }

        $classes = $this->mdm->getClasses($selectedSchoolId, $activeYear['id'] ?? null);
        $classIds = $classes->pluck('id')->all();
        $classesMap = $classes->keyBy('id');
        $teachersMap = $this->mdm->getTeachers()->keyBy('id');
        $studentsByClass = $this->mdm->getClassStudentsBatch($classIds);

        $filteredAttendances = Attendance::with('records')
            ->whereIn('student_class_id', $classIds)
            ->when($startDate !== null, fn ($q) => $q->whereDate('date', '>=', $startDate))
            ->when($endDate !== null, fn ($q) => $q->whereDate('date', '<=', $endDate))
            ->get();

        $attendancesByClass = $filteredAttendances->groupBy('student_class_id');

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

        $allRecordsFiltered = $filteredAttendances->flatMap->records;
        $totalSessionsAll = $filteredAttendances->count();
        $totalAllRecords = $allRecordsFiltered->count();
        $totalPresentAll = $allRecordsFiltered->where('status', AttendanceStatus::Present)->count();
        $totalSickAll = $allRecordsFiltered->where('status', AttendanceStatus::Sick)->count();
        $totalPermitAll = $allRecordsFiltered->where('status', AttendanceStatus::Permit)->count();
        $totalAbsentAll = $allRecordsFiltered->where('status', AttendanceStatus::Absent)->count();

        $overallRate = $totalAllRecords > 0 ? round(($totalPresentAll / $totalAllRecords) * 100) : 100;

        $recentSessions = $filteredAttendances
            ->sortByDesc(fn (Attendance $att) => $att->date->toDateString())
            ->take(10)
            ->values()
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
            'filters' => [
                'start_date' => $startDate ?? '',
                'end_date' => $endDate ?? '',
            ],
        ]);
    }

    private function normalizeDate(mixed $value): ?string
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        $trimmed = trim($value);
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed) !== 1) {
            return null;
        }

        return $trimmed;
    }
}
