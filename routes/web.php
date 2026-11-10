<?php

use App\Enums\UserRole;
use App\Http\Controllers\Admin\AttendanceController as AdminAttendanceController;
use App\Http\Controllers\Admin\ClassController as AdminClassController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\SubjectController as AdminSubjectController;
use App\Http\Controllers\Admin\TeacherController as AdminTeacherController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Student\AttendanceController as StudentAttendanceController;
use App\Http\Controllers\Student\DashboardController as StudentDashboardController;
use App\Http\Controllers\Teacher\AttendanceController as TeacherAttendanceController;
use App\Http\Controllers\Teacher\DashboardController as TeacherDashboardController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

// Root entry point
Route::get('/', function () {
    if (Auth::check()) {
        $user = Auth::user();
        $targetRoute = match ($user->role) {
            UserRole::YayasanAdmin, UserRole::SchoolAdmin => 'admin.dashboard',
            UserRole::Teacher => 'teacher.dashboard',
            UserRole::Student => 'student.dashboard',
            default => 'login',
        };

        return redirect()->route($targetRoute);
    }

    return redirect()->route('login');
});

// Guest Auth Routes
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('/login', [AuthenticatedSessionController::class, 'store'])->name('login.store');
});

// Authenticated Logout
Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth')
    ->name('logout');

// Authenticated Role Dashboards & Modules
Route::middleware(['auth'])->group(function () {
    // Admin Yayasan & Admin Sekolah
    Route::middleware('role:yayasan_admin,school_admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');

        // Manajemen Guru
        Route::get('/teachers', [AdminTeacherController::class, 'index'])->name('teachers.index');
        Route::post('/teachers', [AdminTeacherController::class, 'store'])->name('teachers.store');
        Route::put('/teachers/{user}', [AdminTeacherController::class, 'update'])->name('teachers.update');

        // Manajemen Rombel / Kelas
        Route::get('/classes', [AdminClassController::class, 'index'])->name('classes.index');
        Route::post('/classes', [AdminClassController::class, 'store'])->name('classes.store');
        Route::get('/classes/{class}', [AdminClassController::class, 'show'])->name('classes.show');
        Route::put('/classes/{class}', [AdminClassController::class, 'update'])->name('classes.update');
        Route::post('/classes/{class}/students', [AdminClassController::class, 'addStudent'])->name('classes.students.add');
        Route::delete('/classes/{class}/students/{user}', [AdminClassController::class, 'removeStudent'])->name('classes.students.remove');
        Route::post('/classes/{class}/assignments', [AdminClassController::class, 'assignSubject'])->name('classes.assignments.store');
        Route::delete('/classes/{class}/assignments/{assignment}', [AdminClassController::class, 'removeSubject'])->name('classes.assignments.destroy');

        // Manajemen Mata Pelajaran
        Route::get('/subjects', [AdminSubjectController::class, 'index'])->name('subjects.index');
        Route::post('/subjects', [AdminSubjectController::class, 'store'])->name('subjects.store');
        Route::put('/subjects/{subject}', [AdminSubjectController::class, 'update'])->name('subjects.update');

        Route::get('/attendance', [AdminAttendanceController::class, 'index'])->name('attendance.index');
    });

    // Guru / Pengawas
    Route::middleware('role:teacher')->prefix('teacher')->name('teacher.')->group(function () {
        Route::get('/dashboard', [TeacherDashboardController::class, 'index'])->name('dashboard');
        Route::get('/attendance', [TeacherAttendanceController::class, 'index'])->name('attendance.index');
        Route::get('/attendance/manage', [TeacherAttendanceController::class, 'manage'])->name('attendance.manage');
        Route::post('/attendance', [TeacherAttendanceController::class, 'store'])->name('attendance.store');
    });

    // Siswa
    Route::middleware('role:student')->prefix('student')->name('student.')->group(function () {
        Route::get('/dashboard', [StudentDashboardController::class, 'index'])->name('dashboard');
        Route::get('/attendance', [StudentAttendanceController::class, 'index'])->name('attendance.index');
    });
});
