<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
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

        if ($isYayasanAdmin) {
            $totalSchools = School::where('is_aktif', true)->count();
            $totalTeachers = User::where('role', UserRole::Teacher)->count();
            $totalStudents = User::where('role', UserRole::Student)->count();
            $totalClasses = StudentClass::count();
            $totalSubjects = Subject::count();

            $schools = School::withCount(['studentClasses', 'subjects', 'users'])
                ->get()
                ->map(fn (School $school) => [
                    'id' => $school->id,
                    'kode_unit' => $school->kode_unit,
                    'nama_unit' => $school->nama_unit,
                    'jenjang' => $school->jenjang,
                    'kepala_sekolah' => $school->kepala_sekolah,
                    'is_aktif' => $school->is_aktif,
                    'total_siswa' => $school->total_siswa,
                    'total_karyawan' => $school->total_karyawan,
                    'total_classes' => $school->student_classes_count,
                ]);

            $stats = [
                'total_schools' => $totalSchools,
                'total_teachers' => $totalTeachers,
                'total_students' => $totalStudents,
                'total_classes' => $totalClasses,
                'total_subjects' => $totalSubjects,
            ];
        } else {
            $schoolId = $user->school_id;
            $school = School::find($schoolId);

            $stats = [
                'total_schools' => 1,
                'total_teachers' => User::where('role', UserRole::Teacher)->where('school_id', $schoolId)->count(),
                'total_students' => User::where('role', UserRole::Student)->where('school_id', $schoolId)->count(),
                'total_classes' => StudentClass::where('school_id', $schoolId)->count(),
                'total_subjects' => Subject::where('school_id', $schoolId)->count(),
            ];

            $schools = $school ? [[
                'id' => $school->id,
                'kode_unit' => $school->kode_unit,
                'nama_unit' => $school->nama_unit,
                'jenjang' => $school->jenjang,
                'kepala_sekolah' => $school->kepala_sekolah,
                'is_aktif' => $school->is_aktif,
                'total_siswa' => $school->total_siswa,
                'total_karyawan' => $school->total_karyawan,
                'total_classes' => StudentClass::where('school_id', $schoolId)->count(),
            ]] : [];
        }

        $recentClasses = StudentClass::with(['school', 'homeroomTeacher'])
            ->when(! $isYayasanAdmin, fn ($query) => $query->where('school_id', $user->school_id))
            ->take(6)
            ->get()
            ->map(fn (StudentClass $class) => [
                'id' => $class->id,
                'name' => $class->name,
                'level' => $class->level,
                'school_name' => $class->school?->nama_unit,
                'homeroom_teacher' => $class->homeroomTeacher?->name ?? 'Belum ditentukan',
                'students_count' => $class->students()->count(),
            ]);

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'schools' => $schools,
            'recentClasses' => $recentClasses,
            'activeAcademicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear->nama,
                'semester' => $activeAcademicYear->semester,
                'kode' => $activeAcademicYear->kode,
            ] : null,
            'isYayasanAdmin' => $isYayasanAdmin,
        ]);
    }
}
