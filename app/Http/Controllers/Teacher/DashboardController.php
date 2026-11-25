<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\StudentClass;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the Teacher Portal Dashboard.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $activeAcademicYear = AcademicYear::where('is_aktif', true)->first();

        // Homeroom class (wali kelas)
        $homeroomClass = StudentClass::where('homeroom_teacher_id', $user->id)
            ->withCount('students')
            ->first();

        // Teaching assignments (Mata pelajaran dan kelas yang diampu)
        $teachingAssignments = DB::table('class_subject_teacher')
            ->join('student_classes', 'class_subject_teacher.student_class_id', '=', 'student_classes.id')
            ->join('subjects', 'class_subject_teacher.subject_id', '=', 'subjects.id')
            ->where('class_subject_teacher.teacher_id', $user->id)
            ->select(
                'class_subject_teacher.id as course_id',
                'student_classes.id as class_id',
                'student_classes.name as class_name',
                'student_classes.level as class_level',
                'subjects.id as subject_id',
                'subjects.name as subject_name',
                'subjects.code as subject_code'
            )
            ->get();

        $classIds = $teachingAssignments->pluck('class_id')->unique();
        $totalStudentsTaught = DB::table('class_student')
            ->whereIn('student_class_id', $classIds)
            ->distinct('student_id')
            ->count('student_id');

        return Inertia::render('Teacher/Dashboard', [
            'homeroomClass' => $homeroomClass ? [
                'id' => $homeroomClass->id,
                'name' => $homeroomClass->name,
                'level' => $homeroomClass->level,
                'students_count' => $homeroomClass->students_count,
            ] : null,
            'teachingAssignments' => $teachingAssignments,
            'stats' => [
                'total_classes' => $classIds->count(),
                'total_subjects' => $teachingAssignments->pluck('subject_id')->unique()->count(),
                'total_students' => $totalStudentsTaught,
            ],
            'activeAcademicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear->nama,
                'semester' => $activeAcademicYear->semester,
            ] : null,
        ]);
    }
}
