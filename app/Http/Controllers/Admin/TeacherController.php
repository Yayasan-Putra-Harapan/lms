<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ClassSubjectTeacher;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TeacherController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display the Teacher directory & workload list (sourced from MDM).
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

        $allTeachers = $this->mdm->getTeachers($selectedSchoolId);
        $allClasses = $this->mdm->getClasses($selectedSchoolId, $activeYear['id'] ?? null);
        $allSubjects = $this->mdm->getSubjects($selectedSchoolId);

        $activeClasses = $this->mdm->getClasses(null, $activeYear['id'] ?? null);
        $classesMap = $activeClasses->keyBy('id');
        $activeClassIds = $activeClasses->pluck('id')->all();
        $subjectsMap = $this->mdm->getSubjects()->keyBy('id');
        $homeroomByTeacher = $activeClasses->whereNotNull('homeroom_teacher_id')->keyBy('homeroom_teacher_id');
        $assignmentsByTeacher = ClassSubjectTeacher::whereIn('teacher_id', $allTeachers->pluck('id')->all())
            ->when($activeYear !== null, fn ($q) => $q->whereIn('student_class_id', $activeClassIds))
            ->get()
            ->groupBy('teacher_id');

        $teachers = $allTeachers->map(function (array $teacher) use ($homeroomByTeacher, $assignmentsByTeacher, $subjectsMap, $classesMap) {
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
                    'subject_id' => $ta->subject_id,
                    'subject_name' => $sub['name'] ?? '-',
                    'subject_code' => $sub['code'] ?? '-',
                    'class_id' => $ta->student_class_id,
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

        $availableClasses = $allClasses->map(fn (array $cls): array => [
            'id' => $cls['id'],
            'name' => $cls['name'],
            'level' => $cls['level'],
            'school_id' => $cls['school_id'],
            'homeroom_teacher_id' => $cls['homeroom_teacher_id'],
            'homeroom_teacher_name' => $cls['homeroom_teacher_name'],
        ])->values();

        $availableSubjects = $allSubjects->map(fn (array $sub): array => [
            'id' => $sub['id'],
            'name' => $sub['name'],
            'code' => $sub['code'],
            'school_id' => $sub['school_id'],
        ])->values();

        $totalTeachers = $teachers->count();
        $totalHomeroom = $teachers->where('is_homeroom', true)->count();

        return Inertia::render('Admin/Teachers/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'selectedSchoolId' => $selectedSchoolId,
            'schools' => $schools,
            'teachers' => $teachers,
            'availableClasses' => $availableClasses,
            'availableSubjects' => $availableSubjects,
            'summary' => [
                'total_teachers' => $totalTeachers,
                'total_homeroom' => $totalHomeroom,
                'total_subject_only' => $totalTeachers - $totalHomeroom,
            ],
            'activeAcademicYear' => $activeYear ? [
                'nama' => $activeYear['nama'],
                'semester' => $activeYear['semester'],
            ] : null,
        ]);
    }
}
