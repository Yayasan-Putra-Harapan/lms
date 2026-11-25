<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the Student Portal Dashboard.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $activeAcademicYear = AcademicYear::where('is_aktif', true)->first();

        // Get student's enrolled class
        $studentClass = $user->studentClasses()
            ->with(['school', 'homeroomTeacher'])
            ->first();

        $classSubjects = [];
        if ($studentClass) {
            $classSubjects = DB::table('class_subject_teacher')
                ->join('subjects', 'class_subject_teacher.subject_id', '=', 'subjects.id')
                ->join('users', 'class_subject_teacher.teacher_id', '=', 'users.id')
                ->where('class_subject_teacher.student_class_id', $studentClass->id)
                ->select(
                    'class_subject_teacher.id as course_id',
                    'subjects.id as subject_id',
                    'subjects.name as subject_name',
                    'subjects.code as subject_code',
                    'users.name as teacher_name'
                )
                ->get();
        }

        return Inertia::render('Student/Dashboard', [
            'studentClass' => $studentClass ? [
                'id' => $studentClass->id,
                'name' => $studentClass->name,
                'level' => $studentClass->level,
                'homeroom_teacher' => $studentClass->homeroomTeacher?->name,
                'school_name' => $studentClass->school?->nama_unit,
                'jenjang' => $studentClass->school?->jenjang,
            ] : null,
            'classSubjects' => $classSubjects,
            'activeAcademicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear->nama,
                'semester' => $activeAcademicYear->semester,
            ] : null,
        ]);
    }
}
