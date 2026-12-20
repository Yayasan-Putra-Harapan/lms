<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\ClassSubjectTeacher;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display the Teacher Portal Dashboard.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();

        $this->mdm->syncClassSubjectTeachers();

        $activeAcademicYear = $this->mdm->getActiveAcademicYear();
        $allClasses = $this->mdm->getClasses(null, $activeAcademicYear['id'] ?? null);
        $classesMap = $allClasses->keyBy('id');
        $activeClassIds = $allClasses->pluck('id')->all();
        $subjectsMap = $this->mdm->getSubjects()->keyBy('id');

        $homeroomClass = $allClasses->firstWhere('homeroom_teacher_id', $teacherId);
        $homeroomStudentsCount = $homeroomClass
            ? $this->mdm->getClassStudents($homeroomClass['id'])->count()
            : 0;

        $teachingAssignments = ClassSubjectTeacher::where('teacher_id', $teacherId)
            ->when($activeAcademicYear !== null, fn ($q) => $q->whereIn('student_class_id', $activeClassIds))
            ->get()
            ->map(function (ClassSubjectTeacher $cst) use ($classesMap, $subjectsMap): array {
                $cls = $classesMap->get($cst->student_class_id);
                $sub = $subjectsMap->get($cst->subject_id);

                return [
                    'course_id' => $cst->id,
                    'class_id' => $cst->student_class_id,
                    'class_name' => $cls['name'] ?? '-',
                    'class_level' => $cls['level'] ?? '-',
                    'subject_id' => $cst->subject_id,
                    'subject_name' => $sub['name'] ?? '-',
                    'subject_code' => $sub['code'] ?? '-',
                ];
            })->values();

        $classIds = $teachingAssignments->pluck('class_id')->unique();
        $totalStudentsTaught = $classIds
            ->flatMap(fn (int $cid) => $this->mdm->getClassStudents($cid)->pluck('id'))
            ->unique()
            ->count();

        return Inertia::render('Teacher/Dashboard', [
            'homeroomClass' => $homeroomClass ? [
                'id' => $homeroomClass['id'],
                'name' => $homeroomClass['name'],
                'level' => $homeroomClass['level'],
                'students_count' => $homeroomStudentsCount,
            ] : null,
            'teachingAssignments' => $teachingAssignments,
            'stats' => [
                'total_classes' => $classIds->count(),
                'total_subjects' => $teachingAssignments->pluck('subject_id')->unique()->count(),
                'total_students' => $totalStudentsTaught,
            ],
            'activeAcademicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear['nama'],
                'semester' => $activeAcademicYear['semester'],
            ] : null,
        ]);
    }
}
