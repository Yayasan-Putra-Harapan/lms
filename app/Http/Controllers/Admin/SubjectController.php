<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ClassSubjectTeacher;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SubjectController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display a listing of subjects (sourced from MDM).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();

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

        $activeYear = $this->mdm->getActiveAcademicYear();
        $rawSubjects = $this->mdm->getSubjects($selectedSchoolId);
        $teachersMap = $this->mdm->getTeachers()->keyBy('id');
        $activeClasses = $this->mdm->getClasses(null, $activeYear['id'] ?? null);
        $classesMap = $activeClasses->keyBy('id');
        $activeClassIds = $activeClasses->pluck('id')->all();
        $assignmentsBySubject = ClassSubjectTeacher::whereIn('subject_id', $rawSubjects->pluck('id')->all())
            ->when($activeYear !== null, fn ($q) => $q->whereIn('student_class_id', $activeClassIds))
            ->get()
            ->groupBy('subject_id');

        $subjects = $rawSubjects->map(function (array $sub) use ($assignmentsBySubject, $teachersMap, $classesMap) {
            $subAssignments = $assignmentsBySubject->get($sub['id'], collect());

            $teachers = $subAssignments
                ->map(fn ($ta) => [
                    'id' => $ta->teacher_id,
                    'name' => $teachersMap->get($ta->teacher_id)['name'] ?? 'Guru',
                ])
                ->unique('id')
                ->values()
                ->all();

            $classes = $subAssignments
                ->map(fn ($ta) => [
                    'id' => $ta->student_class_id,
                    'name' => $classesMap->get($ta->student_class_id)['name'] ?? '-',
                ])
                ->unique('id')
                ->values()
                ->all();

            $assignments = $subAssignments->map(function ($ta) use ($teachersMap, $classesMap) {
                $cls = $classesMap->get($ta->student_class_id);

                return [
                    'id' => $ta->id,
                    'teacher_name' => $teachersMap->get($ta->teacher_id)['name'] ?? 'Belum Ditugaskan',
                    'class_name' => $cls['name'] ?? '-',
                    'class_level' => $cls['level'] ?? '-',
                ];
            })->values()->all();

            return [
                'id' => $sub['id'],
                'name' => $sub['name'],
                'code' => $sub['code'],
                'school_id' => $sub['school_id'],
                'school_name' => $sub['school_name'],
                'teachers' => $teachers,
                'teachers_count' => count($teachers),
                'classes' => $classes,
                'classes_count' => count($classes),
                'assignments' => $assignments,
            ];
        })->values();

        return Inertia::render('Admin/Subjects/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'selectedSchoolId' => $selectedSchoolId,
            'schools' => $schools,
            'subjects' => $subjects,
            'summary' => [
                'total_subjects' => $subjects->count(),
                'total_teachers_assigned' => $subjects->flatMap->teachers->unique('id')->count(),
                'total_classes_covered' => $subjects->flatMap->classes->unique('id')->count(),
            ],
        ]);
    }
}
