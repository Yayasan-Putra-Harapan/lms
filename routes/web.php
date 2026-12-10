<?php

use App\Enums\UserRole;
use App\Http\Controllers\Admin\AttendanceController as AdminAttendanceController;
use App\Http\Controllers\Admin\ClassController as AdminClassController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\MdmSyncController as AdminMdmSyncController;
use App\Http\Controllers\Admin\SubjectController as AdminSubjectController;
use App\Http\Controllers\Admin\TeacherController as AdminTeacherController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\SsoController;
use App\Http\Controllers\Student\AttendanceController as StudentAttendanceController;
use App\Http\Controllers\Student\CourseController as StudentCourseController;
use App\Http\Controllers\Student\DashboardController as StudentDashboardController;
use App\Http\Controllers\Student\ExamController as StudentExamController;
use App\Http\Controllers\Teacher\AssignmentController;
use App\Http\Controllers\Teacher\AttendanceController as TeacherAttendanceController;
use App\Http\Controllers\Teacher\DashboardController as TeacherDashboardController;
use App\Http\Controllers\Teacher\EssayGradingController;
use App\Http\Controllers\Teacher\ExamController as TeacherExamController;
use App\Http\Controllers\Teacher\LearningController;
use App\Http\Controllers\Teacher\QuestionBankController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

// Root entry point
Route::get('/', function () {
    if (Auth::check()) {
        $user = Auth::user();
        $targetRoute = match ($user->activeRole()) {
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
    Route::get('/auth/redirect', [SsoController::class, 'redirect'])->name('sso.redirect');
    Route::get('/dev-login', [SsoController::class, 'devLogin'])->name('dev.login');
});

// OIDC Callback (outside guest middleware to support post_logout_redirect_uri cleanly)
Route::get('/auth/callback', [SsoController::class, 'callback'])->name('sso.callback');

// Authenticated Role Switch & Logout
Route::middleware('auth')->group(function () {
    Route::post('/auth/switch-role', [SsoController::class, 'switchRole'])->name('auth.switch-role');
    Route::post('/logout', [SsoController::class, 'logout'])->name('logout');
});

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

        // Sinkronisasi Master Data (MDM)
        Route::get('/mdm-sync', [AdminMdmSyncController::class, 'index'])->name('mdm.index');
        Route::post('/mdm-sync/check', [AdminMdmSyncController::class, 'check'])->name('mdm.check');
        Route::post('/mdm-sync/run', [AdminMdmSyncController::class, 'sync'])->name('mdm.sync');
    });

    // Guru / Pengawas
    Route::middleware('role:teacher')->prefix('teacher')->name('teacher.')->group(function () {
        Route::get('/dashboard', [TeacherDashboardController::class, 'index'])->name('dashboard');
        Route::get('/attendance', [TeacherAttendanceController::class, 'index'])->name('attendance.index');
        Route::get('/attendance/manage', [TeacherAttendanceController::class, 'manage'])->name('attendance.manage');
        Route::post('/attendance', [TeacherAttendanceController::class, 'store'])->name('attendance.store');

        // Manajemen Pembelajaran (Class-Centric Course Room)
        Route::get('/learning', [LearningController::class, 'index'])->name('learning.index');
        Route::get('/learning/{course}', [LearningController::class, 'show'])->name('learning.show');
        Route::post('/learning/{course}/topics', [LearningController::class, 'storeTopic'])->name('learning.topics.store');
        Route::put('/learning/topics/{topic}', [LearningController::class, 'updateTopic'])->name('learning.topics.update');
        Route::delete('/learning/topics/{topic}', [LearningController::class, 'destroyTopic'])->name('learning.topics.destroy');
        Route::post('/learning/topics/{topic}/materials', [LearningController::class, 'storeMaterial'])->name('learning.materials.store');
        Route::put('/learning/materials/{material}', [LearningController::class, 'updateMaterial'])->name('learning.materials.update');
        Route::delete('/learning/materials/{material}', [LearningController::class, 'destroyMaterial'])->name('learning.materials.destroy');

        // Manajemen Tugas & Penilaian
        Route::post('/learning/topics/{topic}/assignments', [AssignmentController::class, 'store'])->name('assignments.store');
        Route::put('/learning/assignments/{assignment}', [AssignmentController::class, 'update'])->name('assignments.update');
        Route::delete('/learning/assignments/{assignment}', [AssignmentController::class, 'destroy'])->name('assignments.destroy');
        Route::get('/assignments/{assignment}', [AssignmentController::class, 'show'])->name('assignments.show');
        Route::get('/assignments/{assignment}/submissions/{submission}/file', [AssignmentController::class, 'downloadSubmission'])->name('assignments.submissions.file');
        Route::post('/submissions/{submission}/grade', [AssignmentController::class, 'grade'])->name('submissions.grade');

        // Bank Soal Induk
        Route::get('/question-bank', [QuestionBankController::class, 'index'])->name('question-bank.index');
        Route::post('/question-bank', [QuestionBankController::class, 'storeBank'])->name('question-bank.store');
        Route::get('/question-bank/template', [QuestionBankController::class, 'downloadTemplate'])->name('question-bank.template');
        Route::get('/question-bank/{questionBank}', [QuestionBankController::class, 'showBank'])->name('question-bank.show');
        Route::put('/question-bank/{questionBank}', [QuestionBankController::class, 'updateBank'])->name('question-bank.update');
        Route::delete('/question-bank/{questionBank}', [QuestionBankController::class, 'destroyBank'])->name('question-bank.destroy');
        Route::post('/question-bank/{questionBank}/questions', [QuestionBankController::class, 'storeQuestion'])->name('question-bank.questions.store');
        Route::get('/question-bank/questions/{question}/preview', [QuestionBankController::class, 'previewQuestion'])->name('question-bank.questions.preview');
        Route::put('/question-bank/questions/{question}', [QuestionBankController::class, 'updateQuestion'])->name('question-bank.questions.update');
        Route::delete('/question-bank/questions/{question}', [QuestionBankController::class, 'destroyQuestion'])->name('question-bank.questions.destroy');
        Route::post('/question-bank/{questionBank}/import', [QuestionBankController::class, 'importQuestions'])->name('question-bank.import');

        // Jadwal & Sesi Ujian (Kuis, UTS, UAS)
        Route::get('/exams', [TeacherExamController::class, 'index'])->name('exams.index');
        Route::post('/exams', [TeacherExamController::class, 'store'])->name('exams.store');
        Route::get('/exams/{exam}', [TeacherExamController::class, 'show'])->name('exams.show');
        Route::put('/exams/{exam}', [TeacherExamController::class, 'update'])->name('exams.update');
        Route::delete('/exams/{exam}', [TeacherExamController::class, 'destroy'])->name('exams.destroy');
        Route::post('/exams/{exam}/token', [TeacherExamController::class, 'regenerateToken'])->name('exams.token');
        Route::post('/exams/{exam}/questions/attach', [TeacherExamController::class, 'attachQuestions'])->name('exams.questions.attach');
        Route::post('/exams/{exam}/questions/random', [TeacherExamController::class, 'drawRandomQuestions'])->name('exams.questions.random');
        Route::delete('/exams/questions/{examQuestion}', [TeacherExamController::class, 'detachQuestion'])->name('exams.questions.detach');

        // Koreksi Esai
        Route::get('/essay-grading/{exam}', [EssayGradingController::class, 'show'])->name('essay-grading.show');
        Route::post('/essay-grading/attempts/{attempt}', [EssayGradingController::class, 'gradeAttempt'])->name('essay-grading.grade');
    });

    // Siswa
    Route::middleware('role:student')->prefix('student')->name('student.')->group(function () {
        Route::get('/dashboard', [StudentDashboardController::class, 'index'])->name('dashboard');
        Route::inertia('/schedule', 'Student/Schedule/Index')->name('schedule.index');
        Route::get('/attendance', [StudentAttendanceController::class, 'index'])->name('attendance.index');

        // Mata Pelajaran & Tugas
        Route::get('/courses', [StudentCourseController::class, 'index'])->name('courses.index');
        Route::get('/courses/{course}', [StudentCourseController::class, 'show'])->name('courses.show');
        Route::get('/assignments/{assignment}', [StudentCourseController::class, 'showAssignment'])->name('assignments.show');
        Route::get('/assignments/{assignment}/file', [StudentCourseController::class, 'downloadAssignmentFile'])->name('assignments.file');
        Route::post('/assignments/{assignment}/submit', [StudentCourseController::class, 'submitAssignment'])->name('assignments.submit');
        Route::post('/assignments/{assignment}/toggle-complete', [StudentCourseController::class, 'toggleAssignmentCompletion'])->name('assignments.toggle-complete');

        // Ujian dan Latihan CBT
        Route::get('/cbt', [StudentExamController::class, 'index'])->name('cbt.index');
        Route::post('/cbt/{exam}/start', [StudentExamController::class, 'start'])->name('cbt.start');
        Route::get('/cbt/{exam}/attempt', [StudentExamController::class, 'attempt'])->name('cbt.attempt');
        Route::post('/cbt/{exam}/answer', [StudentExamController::class, 'saveAnswer'])->name('cbt.answer');
        Route::post('/cbt/{exam}/submit', [StudentExamController::class, 'submit'])->name('cbt.submit');
    });
});
