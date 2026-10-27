<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\ClassSubjectTeacher;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ClassController extends Controller
{
    /**
     * Display a listing of the student classes.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();
        $activeYear = AcademicYear::where('is_aktif', true)->first();

        $selectedSchoolId = $request->query('school_id');
        if (! $isYayasanAdmin) {
            $selectedSchoolId = $user->school_id;
        }

        $schools = $isYayasanAdmin
            ? School::where('is_aktif', true)->get(['id', 'nama_unit', 'jenjang'])
            : School::where('id', $user->school_id)->get(['id', 'nama_unit', 'jenjang']);

        $classesQuery = StudentClass::with(['school', 'academicYear', 'homeroomTeacher', 'students', 'teachingAssignments.subject'])
            ->when($selectedSchoolId, fn ($q) => $q->where('school_id', $selectedSchoolId))
            ->orderBy('level')
            ->orderBy('name');

        $classes = $classesQuery->get()->map(function (StudentClass $cls) {
            $subjectsCount = $cls->teachingAssignments->pluck('subject_id')->unique()->count();

            return [
                'id' => $cls->id,
                'name' => $cls->name,
                'level' => $cls->level,
                'school_id' => $cls->school_id,
                'school_name' => $cls->school?->nama_unit,
                'academic_year' => $cls->academicYear?->nama,
                'semester' => $cls->academicYear?->semester,
                'homeroom_teacher_id' => $cls->homeroom_teacher_id,
                'homeroom_teacher_name' => $cls->homeroomTeacher?->name ?? 'Belum Ditentukan',
                'students_count' => $cls->students->count(),
                'subjects_count' => $subjectsCount,
            ];
        });

        // Guru-guru di sekolah terkait untuk pilihan wali kelas
        $availableTeachers = User::where('role', UserRole::Teacher)
            ->when($selectedSchoolId, fn ($q) => $q->where('school_id', $selectedSchoolId))
            ->with('homeroomClass')
            ->get(['id', 'name', 'identifier', 'school_id'])
            ->map(fn (User $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'identifier' => $t->identifier ?? '-',
                'school_id' => $t->school_id,
                'is_homeroom' => ! is_null($t->homeroomClass),
                'homeroom_class_name' => $t->homeroomClass?->name,
            ]);

        $totalClasses = $classes->count();
        $totalStudents = $classes->sum('students_count');
        $classesWithHomeroom = $classes->where('homeroom_teacher_name', '!=', 'Belum Ditentukan')->count();

        return Inertia::render('Admin/Classes/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'selectedSchoolId' => $selectedSchoolId ? (int) $selectedSchoolId : null,
            'schools' => $schools,
            'classes' => $classes,
            'availableTeachers' => $availableTeachers,
            'summary' => [
                'total_classes' => $totalClasses,
                'total_students' => $totalStudents,
                'classes_with_homeroom' => $classesWithHomeroom,
                'average_students_per_class' => $totalClasses > 0 ? round($totalStudents / $totalClasses, 1) : 0,
            ],
            'activeAcademicYear' => $activeYear ? [
                'id' => $activeYear->id,
                'nama' => $activeYear->nama,
                'semester' => $activeYear->semester,
            ] : null,
        ]);
    }

    /**
     * Store a newly created class.
     */
    public function store(Request $request): RedirectResponse
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'level' => ['required', 'string', 'max:50'],
            'school_id' => [$isYayasanAdmin ? 'required' : 'nullable', 'exists:schools,id'],
            'homeroom_teacher_id' => ['nullable', 'exists:users,id'],
        ], [
            'name.required' => 'Nama rombel/kelas wajib diisi.',
            'level.required' => 'Tingkat kelas wajib diisi.',
            'school_id.required' => 'Unit sekolah wajib dipilih.',
        ]);

        $schoolId = $isYayasanAdmin ? (int) $validated['school_id'] : $currentUser->school_id;
        $activeYear = AcademicYear::where('is_aktif', true)->first();

        if (! $activeYear) {
            return back()->with('error', 'Tidak ada tahun ajaran aktif yang terkonfigurasi.');
        }

        DB::transaction(function () use ($validated, $schoolId, $activeYear) {
            $homeroomTeacherId = ! empty($validated['homeroom_teacher_id']) && $validated['homeroom_teacher_id'] !== 'none'
                ? (int) $validated['homeroom_teacher_id']
                : null;

            if ($homeroomTeacherId) {
                // Lepaskan penugasan wali kelas lama jika guru tersebut membina kelas lain
                StudentClass::where('homeroom_teacher_id', $homeroomTeacherId)->update(['homeroom_teacher_id' => null]);
            }

            StudentClass::create([
                'name' => $validated['name'],
                'level' => $validated['level'],
                'school_id' => $schoolId,
                'academic_year_id' => $activeYear->id,
                'homeroom_teacher_id' => $homeroomTeacherId,
            ]);
        });

        return redirect()->back()->with('success', "Rombel {$validated['name']} berhasil ditambahkan.");
    }

    /**
     * Display the specified class details with enrolled students and teaching assignments.
     */
    public function show(Request $request, StudentClass $class): Response
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        if (! $isYayasanAdmin && $class->school_id !== $currentUser->school_id) {
            abort(403, 'Anda tidak berwenang mengakses data rombel kelas di luar unit sekolah Anda.');
        }

        $class->load([
            'school',
            'academicYear',
            'homeroomTeacher',
            'students' => fn ($q) => $q->orderBy('name'),
            'teachingAssignments.subject',
            'teachingAssignments.teacher',
        ]);

        // Daftar siswa terdaftar di kelas
        $enrolledStudents = $class->students->map(fn (User $student, $index) => [
            'no' => $index + 1,
            'id' => $student->id,
            'name' => $student->name,
            'identifier' => $student->identifier ?? '-',
            'email' => $student->email,
        ]);

        // Daftar siswa sekolah yang belum masuk ke kelas ini (untuk opsi penambahan siswa)
        $availableStudents = User::where('role', UserRole::Student)
            ->where('school_id', $class->school_id)
            ->whereDoesntHave('studentClasses', fn ($q) => $q->where('student_classes.id', $class->id))
            ->orderBy('name')
            ->get(['id', 'name', 'identifier', 'email'])
            ->map(fn (User $s) => [
                'id' => $s->id,
                'name' => $s->name,
                'identifier' => $s->identifier ?? '-',
                'email' => $s->email,
            ]);

        // Jadwal mapel dan pengampu di kelas ini
        $teachingSubjects = $class->teachingAssignments->map(fn ($ta) => [
            'id' => $ta->id,
            'subject_id' => $ta->subject_id,
            'subject_name' => $ta->subject?->name,
            'subject_code' => $ta->subject?->code,
            'teacher_id' => $ta->teacher_id,
            'teacher_name' => $ta->teacher?->name ?? 'Belum Ditugaskan',
        ]);

        // Guru-guru di sekolah untuk pilihan ganti wali kelas
        $availableTeachers = User::where('role', UserRole::Teacher)
            ->where('school_id', $class->school_id)
            ->with('homeroomClass')
            ->get(['id', 'name', 'identifier'])
            ->map(fn (User $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'identifier' => $t->identifier ?? '-',
                'is_current_homeroom' => $t->id === $class->homeroom_teacher_id,
            ]);

        // Daftar seluruh mata pelajaran di unit sekolah ini untuk plotting
        $availableSubjects = Subject::where('school_id', $class->school_id)
            ->orderBy('name')
            ->get(['id', 'name', 'code'])
            ->map(fn (Subject $sub) => [
                'id' => $sub->id,
                'name' => $sub->name,
                'code' => $sub->code,
                'is_already_assigned' => $teachingSubjects->contains('subject_id', $sub->id),
            ]);

        return Inertia::render('Admin/Classes/Show', [
            'classData' => [
                'id' => $class->id,
                'name' => $class->name,
                'level' => $class->level,
                'school_id' => $class->school_id,
                'school_name' => $class->school?->nama_unit,
                'academic_year' => $class->academicYear?->nama,
                'semester' => $class->academicYear?->semester,
                'homeroom_teacher_id' => $class->homeroom_teacher_id,
                'homeroom_teacher_name' => $class->homeroomTeacher?->name ?? 'Belum Ditentukan',
                'students_count' => $enrolledStudents->count(),
                'subjects_count' => $teachingSubjects->count(),
            ],
            'students' => $enrolledStudents,
            'availableStudents' => $availableStudents,
            'teachingSubjects' => $teachingSubjects,
            'availableTeachers' => $availableTeachers,
            'availableSubjects' => $availableSubjects,
            'isYayasanAdmin' => $isYayasanAdmin,
        ]);
    }

    /**
     * Update the specified class.
     */
    public function update(Request $request, StudentClass $class): RedirectResponse
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        if (! $isYayasanAdmin && $class->school_id !== $currentUser->school_id) {
            abort(403, 'Anda tidak berwenang mengubah data rombel kelas di luar unit sekolah Anda.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'level' => ['required', 'string', 'max:50'],
            'homeroom_teacher_id' => ['nullable'],
        ], [
            'name.required' => 'Nama rombel/kelas wajib diisi.',
            'level.required' => 'Tingkat kelas wajib diisi.',
        ]);

        DB::transaction(function () use ($validated, $class) {
            $homeroomTeacherId = ! empty($validated['homeroom_teacher_id']) && $validated['homeroom_teacher_id'] !== 'none'
                ? (int) $validated['homeroom_teacher_id']
                : null;

            if ($homeroomTeacherId && $homeroomTeacherId !== $class->homeroom_teacher_id) {
                // Lepas penugasan jika guru ini membina kelas lain
                StudentClass::where('homeroom_teacher_id', $homeroomTeacherId)->update(['homeroom_teacher_id' => null]);
            }

            $class->update([
                'name' => $validated['name'],
                'level' => $validated['level'],
                'homeroom_teacher_id' => $homeroomTeacherId,
            ]);
        });

        return redirect()->back()->with('success', "Data rombel {$class->name} berhasil diperbarui.");
    }

    /**
     * Add a student to the class.
     */
    public function addStudent(Request $request, StudentClass $class): RedirectResponse
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        if (! $isYayasanAdmin && $class->school_id !== $currentUser->school_id) {
            abort(403, 'Anda tidak berwenang mengalokasikan siswa ke rombel di luar unit sekolah Anda.');
        }

        $validated = $request->validate([
            'student_id' => ['required', 'exists:users,id'],
        ]);

        $student = User::findOrFail($validated['student_id']);

        if ($student->role !== UserRole::Student || $student->school_id !== $class->school_id) {
            return back()->with('error', 'Siswa yang dipilih tidak valid atau bukan berasal dari unit sekolah yang sama.');
        }

        $class->students()->syncWithoutDetaching([$student->id]);

        return redirect()->back()->with('success', "Siswa {$student->name} berhasil dimasukkan ke {$class->name}.");
    }

    /**
     * Remove a student from the class.
     */
    public function removeStudent(Request $request, StudentClass $class, User $user): RedirectResponse
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        if (! $isYayasanAdmin && $class->school_id !== $currentUser->school_id) {
            abort(403, 'Anda tidak berwenang mengelola siswa di luar unit sekolah Anda.');
        }

        $class->students()->detach($user->id);

        return redirect()->back()->with('success', "Siswa {$user->name} berhasil dikeluarkan dari {$class->name}.");
    }

    /**
     * Assign or update a subject and teacher for the class.
     */
    public function assignSubject(Request $request, StudentClass $class): RedirectResponse
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        if (! $isYayasanAdmin && $class->school_id !== $currentUser->school_id) {
            abort(403, 'Anda tidak berwenang mengelola mata pelajaran rombel di luar unit sekolah Anda.');
        }

        $validated = $request->validate([
            'subject_id' => ['required', 'exists:subjects,id'],
            'teacher_id' => ['required', 'exists:users,id'],
        ], [
            'subject_id.required' => 'Mata pelajaran wajib dipilih.',
            'subject_id.exists' => 'Mata pelajaran yang dipilih tidak valid.',
            'teacher_id.required' => 'Guru pengampu wajib dipilih.',
            'teacher_id.exists' => 'Guru pengampu yang dipilih tidak valid.',
        ]);

        $subject = Subject::findOrFail($validated['subject_id']);
        if ($subject->school_id !== $class->school_id) {
            return back()->with('error', 'Mata pelajaran harus berasal dari unit sekolah yang sama.');
        }

        $teacher = User::findOrFail($validated['teacher_id']);
        if ($teacher->role !== UserRole::Teacher || $teacher->school_id !== $class->school_id) {
            return back()->with('error', 'Guru pengampu harus berasal dari unit sekolah yang sama.');
        }

        $existing = ClassSubjectTeacher::where('student_class_id', $class->id)
            ->where('subject_id', $subject->id)
            ->first();

        if ($existing) {
            $existing->update(['teacher_id' => $teacher->id]);
            $message = "Guru pengampu {$subject->name} di {$class->name} berhasil diperbarui menjadi {$teacher->name}.";
        } else {
            ClassSubjectTeacher::create([
                'student_class_id' => $class->id,
                'subject_id' => $subject->id,
                'teacher_id' => $teacher->id,
            ]);
            $message = "Mata pelajaran {$subject->name} dengan pengampu {$teacher->name} berhasil ditambahkan ke {$class->name}.";
        }

        return redirect()->back()->with('success', $message);
    }

    /**
     * Remove a subject assignment from the class.
     */
    public function removeSubject(Request $request, StudentClass $class, ClassSubjectTeacher $assignment): RedirectResponse
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        if (! $isYayasanAdmin && $class->school_id !== $currentUser->school_id) {
            abort(403, 'Anda tidak berwenang menghapus mata pelajaran rombel di luar unit sekolah Anda.');
        }

        if ($assignment->student_class_id !== $class->id) {
            abort(404, 'Penugasan mata pelajaran tidak ditemukan di rombel ini.');
        }

        $subjectName = $assignment->subject?->name ?? 'Mata pelajaran';
        $assignment->delete();

        return redirect()->back()->with('success', "{$subjectName} berhasil dihapus dari rombel {$class->name}.");
    }
}
