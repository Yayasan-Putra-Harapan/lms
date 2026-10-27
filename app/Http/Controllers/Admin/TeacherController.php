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
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TeacherController extends Controller
{
    /**
     * Display the comprehensive Teacher Management list for Administrators.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();
        $activeYear = AcademicYear::where('is_aktif', true)->first();

        // Filter unit sekolah
        $selectedSchoolId = $request->query('school_id');
        if (! $isYayasanAdmin) {
            $selectedSchoolId = $user->school_id;
        }

        $schools = $isYayasanAdmin
            ? School::where('is_aktif', true)->get(['id', 'nama_unit', 'jenjang'])
            : School::where('id', $user->school_id)->get(['id', 'nama_unit', 'jenjang']);

        // Query Tenaga Pendidik / Guru
        $teachersQuery = User::where('role', UserRole::Teacher)
            ->with([
                'school',
                'homeroomClass',
                'teachingAssignments.subject',
                'teachingAssignments.studentClass',
            ])
            ->when($selectedSchoolId, fn ($q) => $q->where('school_id', $selectedSchoolId));

        $allTeachers = $teachersQuery->get();

        $teachers = $allTeachers->map(function (User $teacher) {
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
                'subject_id' => $ta->subject_id,
                'subject_name' => $ta->subject?->name,
                'subject_code' => $ta->subject?->code,
                'class_id' => $ta->student_class_id,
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

        // Daftar Rombel Kelas & Mapel yang tersedia untuk form Tambah/Edit Guru
        $classesQuery = StudentClass::with('homeroomTeacher')
            ->when($selectedSchoolId, fn ($q) => $q->where('school_id', $selectedSchoolId))
            ->orderBy('level')
            ->orderBy('name');

        $availableClasses = $classesQuery->get()->map(fn (StudentClass $cls) => [
            'id' => $cls->id,
            'name' => $cls->name,
            'level' => $cls->level,
            'school_id' => $cls->school_id,
            'homeroom_teacher_id' => $cls->homeroom_teacher_id,
            'homeroom_teacher_name' => $cls->homeroomTeacher?->name,
        ]);

        $subjectsQuery = Subject::when($selectedSchoolId, fn ($q) => $q->where('school_id', $selectedSchoolId))
            ->orderBy('name');

        $availableSubjects = $subjectsQuery->get()->map(fn (Subject $sub) => [
            'id' => $sub->id,
            'name' => $sub->name,
            'code' => $sub->code,
            'school_id' => $sub->school_id,
        ]);

        $totalTeachers = $teachers->count();
        $totalHomeroom = $teachers->where('is_homeroom', true)->count();
        $totalSubjectOnly = $teachers->where('is_homeroom', false)->count();

        return Inertia::render('Admin/Teachers/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'selectedSchoolId' => $selectedSchoolId ? (int) $selectedSchoolId : null,
            'schools' => $schools,
            'teachers' => $teachers,
            'availableClasses' => $availableClasses,
            'availableSubjects' => $availableSubjects,
            'summary' => [
                'total_teachers' => $totalTeachers,
                'total_homeroom' => $totalHomeroom,
                'total_subject_only' => $totalSubjectOnly,
            ],
            'activeAcademicYear' => $activeYear ? [
                'nama' => $activeYear->nama,
                'semester' => $activeYear->semester,
            ] : null,
        ]);
    }

    /**
     * Store a new teacher and configure their responsibilities (homeroom & teaching assignments).
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'identifier' => ['required', 'string', 'max:50', 'unique:users,identifier'],
            'password' => ['nullable', 'string', 'min:6'],
            'school_id' => [$isYayasanAdmin ? 'required' : 'nullable', 'exists:schools,id'],
            'homeroom_class_id' => ['nullable'],
            'assignments' => ['nullable', 'array'],
            'assignments.*.subject_id' => ['required', 'exists:subjects,id'],
            'assignments.*.class_id' => ['required', 'exists:student_classes,id'],
        ], [
            'name.required' => 'Nama lengkap guru wajib diisi.',
            'email.required' => 'Alamat email guru wajib diisi.',
            'email.unique' => 'Email ini sudah terdaftar dalam sistem.',
            'identifier.required' => 'NIP / NUPTK guru wajib diisi.',
            'identifier.unique' => 'NIP / NUPTK ini sudah terdaftar.',
            'school_id.required' => 'Unit sekolah wajib dipilih.',
        ]);

        $schoolId = $isYayasanAdmin ? (int) $validated['school_id'] : $user->school_id;

        DB::transaction(function () use ($validated, $schoolId) {
            // 1. Buat akun Guru baru
            $teacher = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'identifier' => $validated['identifier'],
                'role' => UserRole::Teacher,
                'school_id' => $schoolId,
                'password' => Hash::make(! empty($validated['password']) ? $validated['password'] : 'password'),
            ]);

            // 2. Penetapan Wali Kelas jika dipilih
            if (! empty($validated['homeroom_class_id']) && $validated['homeroom_class_id'] !== 'none') {
                StudentClass::where('id', $validated['homeroom_class_id'])->update([
                    'homeroom_teacher_id' => $teacher->id,
                ]);
            }

            // 3. Penugasan Mengajar Mata Pelajaran & Kelas
            if (! empty($validated['assignments'])) {
                foreach ($validated['assignments'] as $asg) {
                    ClassSubjectTeacher::updateOrCreate(
                        [
                            'student_class_id' => $asg['class_id'],
                            'subject_id' => $asg['subject_id'],
                            'teacher_id' => $teacher->id,
                        ]
                    );
                }
            }
        });

        return redirect()->route('admin.teachers.index', $isYayasanAdmin && $request->filled('school_id') ? ['school_id' => $schoolId] : [])
            ->with('success', "Guru {$validated['name']} beserta tanggung jawab mengajarnya berhasil ditambahkan.");
    }

    /**
     * Update teacher identity, homeroom status, and teaching assignments.
     */
    public function update(Request $request, User $user): RedirectResponse
    {
        $teacher = $user;
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        // Multi-tenant check
        if (! $isYayasanAdmin && $teacher->school_id !== $currentUser->school_id) {
            abort(403, 'Anda tidak berwenang mengelola data guru di luar unit sekolah Anda.');
        }

        if ($teacher->role !== UserRole::Teacher) {
            abort(400, 'Pengguna yang dipilih bukan seorang guru.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($teacher->id)],
            'identifier' => ['required', 'string', 'max:50', Rule::unique('users', 'identifier')->ignore($teacher->id)],
            'password' => ['nullable', 'string', 'min:6'],
            'school_id' => [$isYayasanAdmin ? 'required' : 'nullable', 'exists:schools,id'],
            'homeroom_class_id' => ['nullable'],
            'assignments' => ['nullable', 'array'],
            'assignments.*.subject_id' => ['required', 'exists:subjects,id'],
            'assignments.*.class_id' => ['required', 'exists:student_classes,id'],
        ], [
            'name.required' => 'Nama lengkap guru wajib diisi.',
            'email.required' => 'Alamat email guru wajib diisi.',
            'email.unique' => 'Email ini sudah terdaftar untuk pengguna lain.',
            'identifier.required' => 'NIP / NUPTK wajib diisi.',
            'identifier.unique' => 'NIP / NUPTK ini sudah terdaftar untuk guru lain.',
        ]);

        $schoolId = $isYayasanAdmin && ! empty($validated['school_id']) ? (int) $validated['school_id'] : $teacher->school_id;

        DB::transaction(function () use ($validated, $teacher, $schoolId) {
            $updateData = [
                'name' => $validated['name'],
                'email' => $validated['email'],
                'identifier' => $validated['identifier'],
                'school_id' => $schoolId,
            ];

            if (! empty($validated['password'])) {
                $updateData['password'] = Hash::make($validated['password']);
            }

            $teacher->update($updateData);

            // 1. Lepaskan penugasan wali kelas yang lama untuk guru ini
            StudentClass::where('homeroom_teacher_id', $teacher->id)->update([
                'homeroom_teacher_id' => null,
            ]);

            // Jika dipilih kelas binaan baru
            if (! empty($validated['homeroom_class_id']) && $validated['homeroom_class_id'] !== 'none') {
                StudentClass::where('id', $validated['homeroom_class_id'])->update([
                    'homeroom_teacher_id' => $teacher->id,
                ]);
            }

            // 2. Sinkronisasi Penugasan Mengajar (Hapus yang lama, simpan daftar yang baru)
            ClassSubjectTeacher::where('teacher_id', $teacher->id)->delete();

            if (! empty($validated['assignments'])) {
                foreach ($validated['assignments'] as $asg) {
                    ClassSubjectTeacher::create([
                        'student_class_id' => $asg['class_id'],
                        'subject_id' => $asg['subject_id'],
                        'teacher_id' => $teacher->id,
                    ]);
                }
            }
        });

        return redirect()->back()
            ->with('success', "Data dan tanggung jawab mengajar {$teacher->name} berhasil diperbarui.");
    }
}
