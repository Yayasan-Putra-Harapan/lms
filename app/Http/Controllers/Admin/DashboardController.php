<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\ClassSubjectTeacher;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display the Admin Dashboard.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();

        $this->mdm->syncClassSubjectTeachers();

        $activeAcademicYear = $this->mdm->getActiveAcademicYear();
        $allUnits = $this->mdm->getUnits(onlyActive: true);
        $allClasses = $this->mdm->getClasses(null, $activeAcademicYear['id'] ?? null);
        $allSubjects = $this->mdm->getSubjects();
        $allTeachers = $this->mdm->getTeachers();

        $selectedSchoolId = $request->query('school_id') ? (int) $request->query('school_id') : null;
        if (! $isYayasanAdmin) {
            $selectedSchoolId = $user->school_id ? (int) $user->school_id : null;
        }

        // Attendance records grouped by class_id
        $attendancesByClass = Attendance::with('records')->get()->groupBy('student_class_id');
        $classesBySchool = $allClasses->groupBy('school_id');

        $visibleUnits = $isYayasanAdmin
            ? $allUnits
            : $allUnits->where('id', $user->school_id)->values();

        $schools = $visibleUnits->map(function (array $unit) use ($classesBySchool, $allSubjects, $allTeachers, $attendancesByClass) {
            $unitId = $unit['id'];
            $unitClasses = $classesBySchool->get($unitId, collect());
            $unitClassIds = $unitClasses->pluck('id')->all();

            $totalRecords = 0;
            $presentCount = 0;
            foreach ($unitClassIds as $classId) {
                foreach ($attendancesByClass->get($classId, collect()) as $att) {
                    $totalRecords += $att->records->count();
                    $presentCount += $att->records->where('status', AttendanceStatus::Present)->count();
                }
            }

            $rate = $totalRecords > 0 ? (int) round(($presentCount / $totalRecords) * 100) : null;
            $teachersCount = $allTeachers->where('school_id', $unitId)->count();
            $studentsCount = (int) ($unit['total_siswa'] ?? 0);
            $subjectsCount = $allSubjects->where('school_id', $unitId)->count();
            $ratio = $teachersCount > 0 ? round($studentsCount / $teachersCount, 1) : 0;

            return [
                'id' => $unitId,
                'kode_unit' => $unit['kode_unit'],
                'nama_unit' => $unit['nama_unit'],
                'jenjang' => $unit['jenjang'],
                'kepala_sekolah' => $unit['kepala_sekolah'],
                'is_aktif' => (bool) $unit['is_aktif'],
                'total_siswa' => $studentsCount,
                'total_guru' => $teachersCount,
                'total_classes' => $unitClasses->count(),
                'total_subjects' => $subjectsCount,
                'student_teacher_ratio' => $ratio,
                'attendance_rate' => $rate,
            ];
        });

        $totalTeachers = $isYayasanAdmin ? $allTeachers->count() : $allTeachers->where('school_id', $user->school_id)->count();
        $totalStudents = $schools->sum('total_siswa');
        $totalClasses = $isYayasanAdmin ? $allClasses->count() : $allClasses->where('school_id', $user->school_id)->count();
        $totalSubjects = $isYayasanAdmin ? $allSubjects->count() : $allSubjects->where('school_id', $user->school_id)->count();

        $allScopedClassIds = ($isYayasanAdmin ? $allClasses : $allClasses->where('school_id', $user->school_id))->pluck('id');
        $overallTotal = 0;
        $overallPresent = 0;
        foreach ($allScopedClassIds as $cid) {
            foreach ($attendancesByClass->get($cid, collect()) as $att) {
                $overallTotal += $att->records->count();
                $overallPresent += $att->records->where('status', AttendanceStatus::Present)->count();
            }
        }
        $overallAttendanceRate = $overallTotal > 0 ? (int) round(($overallPresent / $overallTotal) * 100) : null;

        $stats = [
            'total_schools' => $schools->count(),
            'total_teachers' => $totalTeachers,
            'total_students' => $totalStudents,
            'total_classes' => $totalClasses,
            'total_subjects' => $totalSubjects,
            'overall_attendance_rate' => $overallAttendanceRate,
        ];

        $scopedClasses = $selectedSchoolId
            ? $allClasses->where('school_id', $selectedSchoolId)->values()
            : $allClasses;

        $studentsByClass = $this->mdm->getClassStudentsBatch($scopedClasses->pluck('id')->all());

        $recentClasses = $scopedClasses->map(function (array $cls) use ($studentsByClass): array {
            return [
                'id' => $cls['id'],
                'name' => $cls['name'],
                'level' => $cls['level'],
                'school_id' => $cls['school_id'],
                'school_name' => $cls['school_name'],
                'homeroom_teacher' => $cls['homeroom_teacher_name'] ?? 'Belum ditentukan',
                'students_count' => $studentsByClass->get($cls['id'], collect())->count(),
            ];
        })->values();

        // Build Teachers list with teaching assignments
        $scopedTeachers = $selectedSchoolId
            ? $allTeachers->where('school_id', $selectedSchoolId)->values()
            : $allTeachers;

        $subjectsMap = $allSubjects->keyBy('id');
        $classesMap = $allClasses->keyBy('id');
        $homeroomByTeacher = $allClasses->whereNotNull('homeroom_teacher_id')->keyBy('homeroom_teacher_id');
        $assignmentsByTeacher = ClassSubjectTeacher::whereIn('teacher_id', $scopedTeachers->pluck('id')->all())
            ->when($activeAcademicYear !== null, fn ($q) => $q->whereIn('student_class_id', $allClasses->pluck('id')->all()))
            ->get()
            ->groupBy('teacher_id');

        $teachers = $scopedTeachers->map(function (array $teacher) use ($homeroomByTeacher, $assignmentsByTeacher, $subjectsMap, $classesMap) {
            $teacherAssignments = $assignmentsByTeacher->get($teacher['id'], collect());
            $homeroom = $homeroomByTeacher->get($teacher['id']);

            $teachingSubjects = $teacherAssignments
                ->map(fn ($ta) => $subjectsMap->get($ta->subject_id)['name'] ?? null)
                ->filter()
                ->unique()
                ->values()
                ->all();

            $teachingClasses = $teacherAssignments
                ->map(fn ($ta) => $classesMap->get($ta->student_class_id)['name'] ?? null)
                ->filter()
                ->unique()
                ->values()
                ->all();

            $assignments = $teacherAssignments->map(function ($ta) use ($subjectsMap, $classesMap) {
                $sub = $subjectsMap->get($ta->subject_id);
                $cls = $classesMap->get($ta->student_class_id);

                return [
                    'id' => $ta->id,
                    'subject_name' => $sub['name'] ?? '-',
                    'subject_code' => $sub['code'] ?? '-',
                    'class_name' => $cls['name'] ?? '-',
                    'class_level' => $cls['level'] ?? '-',
                ];
            })->values()->all();

            return [
                'id' => $teacher['id'],
                'name' => $teacher['name'],
                'email' => $teacher['email'],
                'identifier' => $teacher['identifier'] ?? '-',
                'school_id' => $teacher['school_id'],
                'school_name' => $teacher['school_name'],
                'is_homeroom' => $homeroom !== null,
                'homeroom_class' => $homeroom ? [
                    'id' => $homeroom['id'],
                    'name' => $homeroom['name'],
                    'level' => $homeroom['level'],
                ] : null,
                'teaching_subjects' => $teachingSubjects,
                'teaching_classes' => $teachingClasses,
                'assignments' => $assignments,
                'total_classes_taught' => count($teachingClasses),
                'total_subjects_taught' => count($teachingSubjects),
            ];
        })->values();

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'schools' => $schools,
            'selectedSchoolId' => $selectedSchoolId,
            'recentClasses' => $recentClasses,
            'teachers' => $teachers,
            'activeAcademicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear['nama'],
                'semester' => $activeAcademicYear['semester'],
                'kode' => $activeAcademicYear['kode'],
            ] : null,
            'isYayasanAdmin' => $isYayasanAdmin,
        ]);
    }

    /**
     * Atomically warm up latest MDM master data into a new cache version.
     */
    public function refreshCache(): RedirectResponse
    {
        $result = $this->mdm->warmCache();

        if (! ($result['ok'] ?? false)) {
            return back()->with('error', 'Gagal mengambil data terbaru dari MDM. Cache sebelumnya tetap dipertahankan.');
        }

        return back()->with('success', 'Data Master Data (MDM) berhasil diperbarui secara langsung.');
    }
}
