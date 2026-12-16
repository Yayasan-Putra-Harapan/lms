<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ClassSubjectTeacher;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ClassController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display a listing of student classes (sourced from MDM).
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

        $this->mdm->syncClassSubjectTeachers();

        $rawClasses = $this->mdm->getClasses($selectedSchoolId, $activeYear['id'] ?? null);
        $classIds = $rawClasses->pluck('id')->all();
        $assignmentsByClass = ClassSubjectTeacher::whereIn('student_class_id', $classIds)
            ->get()
            ->groupBy('student_class_id');
        $studentsByClass = $this->mdm->getClassStudentsBatch($classIds);

        $classes = $rawClasses->map(function (array $cls) use ($assignmentsByClass, $studentsByClass, $activeYear) {
            $subjectsCount = $assignmentsByClass->get($cls['id'], collect())
                ->pluck('subject_id')
                ->unique()
                ->count();

            $studentsCount = $studentsByClass->get($cls['id'], collect())->count();

            return [
                'id' => $cls['id'],
                'name' => $cls['name'],
                'level' => $cls['level'],
                'school_id' => $cls['school_id'],
                'school_name' => $cls['school_name'],
                'academic_year' => $cls['academic_year'] ?? ($activeYear['nama'] ?? null),
                'semester' => $activeYear['semester'] ?? null,
                'homeroom_teacher_id' => $cls['homeroom_teacher_id'],
                'homeroom_teacher_name' => $cls['homeroom_teacher_name'] ?? 'Belum Ditentukan',
                'students_count' => $studentsCount,
                'subjects_count' => $subjectsCount,
            ];
        })->values();

        $totalClasses = $classes->count();
        $totalStudents = $classes->sum('students_count');
        $classesWithHomeroom = $classes->where('homeroom_teacher_name', '!=', 'Belum Ditentukan')->count();

        return Inertia::render('Admin/Classes/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'selectedSchoolId' => $selectedSchoolId,
            'schools' => $schools,
            'classes' => $classes,
            'availableTeachers' => [],
            'summary' => [
                'total_classes' => $totalClasses,
                'total_students' => $totalStudents,
                'classes_with_homeroom' => $classesWithHomeroom,
                'average_students_per_class' => $totalClasses > 0 ? round($totalStudents / $totalClasses, 1) : 0,
            ],
            'activeAcademicYear' => $activeYear ? [
                'id' => $activeYear['id'],
                'nama' => $activeYear['nama'],
                'semester' => $activeYear['semester'],
            ] : null,
        ]);
    }

    /**
     * Display class details (read-only MDM students, manageable subject-teacher plotting).
     */
    public function show(Request $request, int $class): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();

        $classData = $this->mdm->findClass($class);
        if (! $classData) {
            abort(404, 'Rombel kelas tidak ditemukan di Master Data.');
        }

        if (! $isYayasanAdmin && $classData['school_id'] !== (int) $user->school_id) {
            abort(403, 'Anda tidak berwenang mengakses detail rombel di luar unit sekolah Anda.');
        }

        $this->mdm->syncClassSubjectTeachers();

        $enrolledStudents = $this->mdm->getClassStudents($class)->values()->map(fn (array $s, int $idx): array => [
            'no' => $idx + 1,
            'id' => $s['id'],
            'name' => $s['name'],
            'identifier' => $s['identifier'] ?? '-',
            'email' => $s['email'],
        ]);

        $subjectsMap = $this->mdm->getSubjects($classData['school_id'])->keyBy('id');
        $teachersMap = $this->mdm->getTeachers($classData['school_id'])->keyBy('id');

        $teachingSubjects = ClassSubjectTeacher::where('student_class_id', $class)
            ->get()
            ->map(function (ClassSubjectTeacher $ta) use ($subjectsMap, $teachersMap): array {
                $sub = $subjectsMap->get($ta->subject_id);
                $teacher = $teachersMap->get($ta->teacher_id);

                return [
                    'id' => $ta->id,
                    'subject_id' => $ta->subject_id,
                    'subject_name' => $sub['name'] ?? 'Mata Pelajaran',
                    'subject_code' => $sub['code'] ?? '-',
                    'teacher_id' => $ta->teacher_id,
                    'teacher_name' => $teacher['name'] ?? 'Belum Ditugaskan',
                ];
            })->values();

        $availableTeachers = $this->mdm->getTeachers($classData['school_id'])
            ->map(fn (array $t): array => [
                'id' => $t['id'],
                'name' => $t['name'],
                'identifier' => $t['identifier'] ?? '-',
                'is_current_homeroom' => $t['id'] === $classData['homeroom_teacher_id'],
            ])->values();

        $availableSubjects = $this->mdm->getSubjects($classData['school_id'])
            ->sortBy('name')
            ->values()
            ->map(fn (array $sub): array => [
                'id' => $sub['id'],
                'name' => $sub['name'],
                'code' => $sub['code'],
                'is_already_assigned' => $teachingSubjects->contains('subject_id', $sub['id']),
            ]);

        $activeYear = $this->mdm->getActiveAcademicYear();

        return Inertia::render('Admin/Classes/Show', [
            'classData' => [
                'id' => $classData['id'],
                'name' => $classData['name'],
                'level' => $classData['level'],
                'school_id' => $classData['school_id'],
                'school_name' => $classData['school_name'],
                'academic_year' => $classData['academic_year'] ?? ($activeYear['nama'] ?? null),
                'semester' => $activeYear['semester'] ?? null,
                'homeroom_teacher_id' => $classData['homeroom_teacher_id'],
                'homeroom_teacher_name' => $classData['homeroom_teacher_name'] ?? 'Belum Ditentukan',
                'students_count' => $enrolledStudents->count(),
                'subjects_count' => $teachingSubjects->count(),
            ],
            'students' => $enrolledStudents,
            'availableStudents' => [],
            'teachingSubjects' => $teachingSubjects,
            'availableTeachers' => $availableTeachers,
            'availableSubjects' => $availableSubjects,
            'isYayasanAdmin' => $isYayasanAdmin,
        ]);
    }
}
