<?php

namespace App\Http\Controllers\Student;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\ClassSubjectTeacher;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(public MdmMasterDataService $mdm) {}

    /**
     * Display the Student Portal Dashboard.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $studentId = $user->mdmStudentId();

        $this->mdm->syncClassSubjectTeachers();

        $activeAcademicYear = $this->mdm->getActiveAcademicYear();
        $studentClass = $this->mdm->getStudentClasses($studentId, $activeAcademicYear['id'] ?? null)->first();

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

        $unit = null;
        if ($studentClass) {
            $unit = $this->mdm->findUnit($studentClass['school_id'] ?? null);
            $subjectsById = $this->mdm->getSubjects()->keyBy('id');
            $teachersById = $this->mdm->getTeachers()->keyBy('id');
            $schedulesBySubject = $this->mdm->getClassSchedule((int) $studentClass['id'])
                ->groupBy('mata_pelajaran_id');

            $allCourses = ClassSubjectTeacher::query()
                ->where('student_class_id', $studentClass['id'])
                ->withCount([
                    'topics as published_topics_count' => fn ($q) => $q->where('is_published', true),
                ])
                ->get()
                ->map(function (ClassSubjectTeacher $course) use ($subjectsById, $teachersById, $schedulesBySubject, $studentClass): array {
                    $subject = $subjectsById->get($course->subject_id);
                    $teacher = $teachersById->get($course->teacher_id);
                    $schedules = $schedulesBySubject->get($course->subject_id, collect())
                        ->map(fn (array $s): array => [
                            'day' => $s['hari_label'],
                            'time' => "{$s['jam_mulai']} - {$s['jam_selesai']}",
                            'room' => $s['room_name'],
                        ])
                        ->values()
                        ->all();

                    return [
                        'course_id' => $course->id,
                        'subject_id' => $course->subject_id,
                        'subject_name' => $subject['name'] ?? '-',
                        'subject_code' => $subject['code'] ?? '-',
                        'teacher_name' => $teacher['name'] ?? '-',
                        'class_name' => $studentClass['name'] ?? '-',
                        'published_topics_count' => $course->published_topics_count ?? 0,
                        'schedules' => $schedules,
                    ];
                })
                ->sortBy('subject_name')
                ->values();

            $recentCourses = $allCourses
                ->sortBy(function (array $course) use ($recentCourseIds): int {
                    $pos = array_search((int) $course['course_id'], $recentCourseIds, true);

                    return $pos === false ? 999 : $pos;
                })
                ->take(4)
                ->values()
                ->all();

            $records = AttendanceRecord::query()
                ->where('student_id', $studentId)
                ->whereHas('attendance', fn ($q) => $q->where('student_class_id', $studentClass['id']))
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
                'id' => $studentClass['id'],
                'name' => $studentClass['name'],
                'level' => $studentClass['level'],
                'homeroom_teacher' => $studentClass['homeroom_teacher_name'] ?? null,
                'school_name' => $studentClass['school_name'] ?? ($unit['nama_unit'] ?? null),
                'jenjang' => $unit['jenjang'] ?? null,
            ] : null,
            'recentCourses' => $recentCourses,
            'attendanceSummary' => $attendanceSummary,
            'activeAcademicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear['nama'],
                'semester' => $activeAcademicYear['semester'],
            ] : null,
        ]);
    }
}
