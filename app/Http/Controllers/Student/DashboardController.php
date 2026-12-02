<?php

namespace App\Http\Controllers\Student;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\AttendanceRecord;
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

        $studentClass = $user->studentClasses()
            ->with(['school', 'homeroomTeacher'])
            ->first();

        $recentCourseIds = collect($request->session()->get('recent_courses', []))
            ->map(fn ($id) => (int) $id)
            ->values()
            ->all();

        $recentCourses = [];
        $attendanceSummary = [
            'total_sessions' => 0,
            'present_count' => 0,
            'sick_count' => 0,
            'permit_count' => 0,
            'absent_count' => 0,
            'percentage' => 0,
        ];

        if ($studentClass) {
            $allCourses = DB::table('class_subject_teacher')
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
                ->orderBy('subjects.name')
                ->get();

            $recentCourses = $allCourses
                ->sortBy(function ($course) use ($recentCourseIds): int {
                    $pos = array_search((int) $course->course_id, $recentCourseIds, true);

                    return $pos === false ? 999 : $pos;
                })
                ->take(4)
                ->values()
                ->all();

            $records = AttendanceRecord::query()
                ->where('student_id', $user->id)
                ->whereHas('attendance', fn ($q) => $q->where('student_class_id', $studentClass->id))
                ->get();

            $totalSessions = $records->count();
            $presentCount = $records->where('status', AttendanceStatus::Present)->count();

            $attendanceSummary = [
                'total_sessions' => $totalSessions,
                'present_count' => $presentCount,
                'sick_count' => $records->where('status', AttendanceStatus::Sick)->count(),
                'permit_count' => $records->where('status', AttendanceStatus::Permit)->count(),
                'absent_count' => $records->where('status', AttendanceStatus::Absent)->count(),
                'percentage' => $totalSessions > 0 ? (int) round(($presentCount / $totalSessions) * 100) : 0,
            ];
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
            'recentCourses' => $recentCourses,
            'attendanceSummary' => $attendanceSummary,
            'activeAcademicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear->nama,
                'semester' => $activeAcademicYear->semester,
            ] : null,
        ]);
    }
}
