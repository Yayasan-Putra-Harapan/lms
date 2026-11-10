<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AttendanceStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\AttendanceRecord;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the Admin Dashboard.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();

        $activeAcademicYear = AcademicYear::where('is_aktif', true)->first();

        // Optional school filter for Yayasan Admin
        $selectedSchoolId = $request->query('school_id') ? (int) $request->query('school_id') : null;
        if (! $isYayasanAdmin) {
            $selectedSchoolId = $user->school_id;
        }

        if ($isYayasanAdmin) {
            $rawSchools = School::where('is_aktif', true)
                ->withCount([
                    'studentClasses',
                    'subjects',
                    'users as teachers_count' => fn ($query) => $query->where('role', UserRole::Teacher),
                    'users as students_count' => fn ($query) => $query->where('role', UserRole::Student),
                ])
                ->get();

            // Calculate attendance rate per school
            $attendanceRates = AttendanceRecord::query()
                ->join('attendances', 'attendance_records.attendance_id', '=', 'attendances.id')
                ->join('student_classes', 'attendances.student_class_id', '=', 'student_classes.id')
                ->selectRaw('student_classes.school_id, 
                    COUNT(*) as total_records, 
                    SUM(CASE WHEN attendance_records.status = ? THEN 1 ELSE 0 END) as present_count', [AttendanceStatus::Present->value])
                ->groupBy('student_classes.school_id')
                ->get()
                ->keyBy('school_id');

            $totalFoundationRecords = $attendanceRates->sum('total_records');
            $totalFoundationPresent = $attendanceRates->sum('present_count');
            $overallAttendanceRate = $totalFoundationRecords > 0
                ? (int) round(($totalFoundationPresent / $totalFoundationRecords) * 100)
                : null;

            $schools = $rawSchools->map(function (School $school) use ($attendanceRates) {
                $attendance = $attendanceRates->get($school->id);
                $rate = ($attendance && $attendance->total_records > 0)
                    ? (int) round(($attendance->present_count / $attendance->total_records) * 100)
                    : null;

                $ratio = $school->teachers_count > 0
                    ? round($school->students_count / $school->teachers_count, 1)
                    : 0;

                return [
                    'id' => $school->id,
                    'mdm_id' => $school->mdm_id,
                    'kode_unit' => $school->kode_unit,
                    'nama_unit' => $school->nama_unit,
                    'jenjang' => $school->jenjang,
                    'kepala_sekolah' => $school->kepala_sekolah,
                    'is_aktif' => (bool) $school->is_aktif,
                    'total_siswa' => (int) $school->students_count,
                    'total_guru' => (int) $school->teachers_count,
                    'total_classes' => (int) $school->student_classes_count,
                    'total_subjects' => (int) $school->subjects_count,
                    'student_teacher_ratio' => $ratio,
                    'attendance_rate' => $rate,
                ];
            });

            $totalSchools = $schools->count();
            $totalTeachers = User::where('role', UserRole::Teacher)->count();
            $totalStudents = User::where('role', UserRole::Student)->count();
            $totalClasses = StudentClass::count();
            $totalSubjects = Subject::count();

            $stats = [
                'total_schools' => $totalSchools,
                'total_teachers' => $totalTeachers,
                'total_students' => $totalStudents,
                'total_classes' => $totalClasses,
                'total_subjects' => $totalSubjects,
                'overall_attendance_rate' => $overallAttendanceRate,
            ];
        } else {
            $schoolId = $user->school_id;
            $school = School::withCount([
                'studentClasses',
                'subjects',
                'users as teachers_count' => fn ($query) => $query->where('role', UserRole::Teacher),
                'users as students_count' => fn ($query) => $query->where('role', UserRole::Student),
            ])->find($schoolId);

            $schoolAttendance = AttendanceRecord::query()
                ->join('attendances', 'attendance_records.attendance_id', '=', 'attendances.id')
                ->join('student_classes', 'attendances.student_class_id', '=', 'student_classes.id')
                ->where('student_classes.school_id', $schoolId)
                ->selectRaw('COUNT(*) as total_records, SUM(CASE WHEN attendance_records.status = ? THEN 1 ELSE 0 END) as present_count', [AttendanceStatus::Present->value])
                ->first();

            $schoolRate = ($schoolAttendance && $schoolAttendance->total_records > 0)
                ? (int) round(($schoolAttendance->present_count / $schoolAttendance->total_records) * 100)
                : null;

            $ratio = ($school && $school->teachers_count > 0)
                ? round($school->students_count / $school->teachers_count, 1)
                : 0;

            $stats = [
                'total_schools' => 1,
                'total_teachers' => (int) ($school?->teachers_count ?? 0),
                'total_students' => (int) ($school?->students_count ?? 0),
                'total_classes' => (int) ($school?->student_classes_count ?? 0),
                'total_subjects' => (int) ($school?->subjects_count ?? 0),
                'overall_attendance_rate' => $schoolRate,
            ];

            $schools = $school ? collect([[
                'id' => $school->id,
                'mdm_id' => $school->mdm_id,
                'kode_unit' => $school->kode_unit,
                'nama_unit' => $school->nama_unit,
                'jenjang' => $school->jenjang,
                'kepala_sekolah' => $school->kepala_sekolah,
                'is_aktif' => (bool) $school->is_aktif,
                'total_siswa' => (int) $school->students_count,
                'total_guru' => (int) $school->teachers_count,
                'total_classes' => (int) $school->student_classes_count,
                'total_subjects' => (int) $school->subjects_count,
                'student_teacher_ratio' => $ratio,
                'attendance_rate' => $schoolRate,
            ]]) : collect([]);
        }

        // Recent Classes query (filterable by selected school)
        $recentClasses = StudentClass::with(['school', 'homeroomTeacher'])
            ->when($selectedSchoolId, fn ($query) => $query->where('school_id', $selectedSchoolId))
            ->take(8)
            ->get()
            ->map(fn (StudentClass $class) => [
                'id' => $class->id,
                'name' => $class->name,
                'level' => $class->level,
                'school_id' => $class->school_id,
                'school_name' => $class->school?->nama_unit,
                'homeroom_teacher' => $class->homeroomTeacher?->name ?? 'Belum ditentukan',
                'students_count' => $class->students()->count(),
            ]);

        // Teachers list (filterable by selected school)
        $teachers = User::where('role', UserRole::Teacher)
            ->with([
                'school',
                'homeroomClass',
                'teachingAssignments.subject',
                'teachingAssignments.studentClass',
            ])
            ->when($selectedSchoolId, fn ($query) => $query->where('school_id', $selectedSchoolId))
            ->get()
            ->map(function (User $teacher) {
                $teachingSubjects = $teacher->teachingAssignments
                    ->map(fn ($ta) => $ta->subject?->name)
                    ->filter()
                    ->unique()
                    ->values()
                    ->all();

                $teachingClasses = $teacher->teachingAssignments
                    ->map(fn ($ta) => $ta->studentClass?->name)
                    ->filter()
                    ->unique()
                    ->values()
                    ->all();

                $assignments = $teacher->teachingAssignments->map(fn ($ta) => [
                    'id' => $ta->id,
                    'subject_name' => $ta->subject?->name,
                    'subject_code' => $ta->subject?->code,
                    'class_name' => $ta->studentClass?->name,
                    'class_level' => $ta->studentClass?->level,
                ])->values()->all();

                return [
                    'id' => $teacher->id,
                    'name' => $teacher->name,
                    'email' => $teacher->email,
                    'identifier' => $teacher->identifier ?? '-',
                    'school_id' => $teacher->school_id,
                    'school_name' => $teacher->school?->nama_unit,
                    'is_homeroom' => ! is_null($teacher->homeroomClass),
                    'homeroom_class' => $teacher->homeroomClass ? [
                        'id' => $teacher->homeroomClass->id,
                        'name' => $teacher->homeroomClass->name,
                        'level' => $teacher->homeroomClass->level,
                    ] : null,
                    'teaching_subjects' => $teachingSubjects,
                    'teaching_classes' => $teachingClasses,
                    'assignments' => $assignments,
                    'total_classes_taught' => count($teachingClasses),
                    'total_subjects_taught' => count($teachingSubjects),
                ];
            });

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'schools' => $schools,
            'selectedSchoolId' => $selectedSchoolId,
            'recentClasses' => $recentClasses,
            'teachers' => $teachers,
            'activeAcademicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear->nama,
                'semester' => $activeAcademicYear->semester,
                'kode' => $activeAcademicYear->kode,
            ] : null,
            'isYayasanAdmin' => $isYayasanAdmin,
        ]);
    }
}
