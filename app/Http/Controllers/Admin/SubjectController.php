<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\School;
use App\Models\Subject;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SubjectController extends Controller
{
    /**
     * Display a listing of subjects.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();

        $selectedSchoolId = $request->query('school_id');
        if (! $isYayasanAdmin) {
            $selectedSchoolId = $user->school_id;
        }

        $schools = $isYayasanAdmin
            ? School::where('is_aktif', true)->get(['id', 'nama_unit', 'jenjang'])
            : School::where('id', $user->school_id)->get(['id', 'nama_unit', 'jenjang']);

        $subjectsQuery = Subject::with(['school', 'teachingAssignments.teacher', 'teachingAssignments.studentClass'])
            ->when($selectedSchoolId, fn ($q) => $q->where('school_id', $selectedSchoolId))
            ->orderBy('name');

        $subjects = $subjectsQuery->get()->map(function (Subject $sub) {
            $teachers = $sub->teachingAssignments
                ->map(fn ($ta) => [
                    'id' => $ta->teacher_id,
                    'name' => $ta->teacher?->name,
                ])
                ->unique('id')
                ->values()
                ->all();

            $classes = $sub->teachingAssignments
                ->map(fn ($ta) => [
                    'id' => $ta->student_class_id,
                    'name' => $ta->studentClass?->name,
                ])
                ->unique('id')
                ->values()
                ->all();

            $assignments = $sub->teachingAssignments->map(fn ($ta) => [
                'id' => $ta->id,
                'teacher_name' => $ta->teacher?->name ?? 'Belum Ditugaskan',
                'class_name' => $ta->studentClass?->name ?? '-',
                'class_level' => $ta->studentClass?->level ?? '-',
            ])->values()->all();

            return [
                'id' => $sub->id,
                'name' => $sub->name,
                'code' => $sub->code,
                'school_id' => $sub->school_id,
                'school_name' => $sub->school?->nama_unit,
                'teachers' => $teachers,
                'teachers_count' => count($teachers),
                'classes' => $classes,
                'classes_count' => count($classes),
                'assignments' => $assignments,
            ];
        });

        $totalSubjects = $subjects->count();
        $totalTeachersAssigned = $subjects->flatMap->teachers->unique('id')->count();
        $totalClassesCovered = $subjects->flatMap->classes->unique('id')->count();

        return Inertia::render('Admin/Subjects/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'selectedSchoolId' => $selectedSchoolId ? (int) $selectedSchoolId : null,
            'schools' => $schools,
            'subjects' => $subjects,
            'summary' => [
                'total_subjects' => $totalSubjects,
                'total_teachers_assigned' => $totalTeachersAssigned,
                'total_classes_covered' => $totalClassesCovered,
            ],
        ]);
    }

    /**
     * Store a newly created subject.
     */
    public function store(Request $request): RedirectResponse
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:50', 'unique:subjects,code'],
            'school_id' => [$isYayasanAdmin ? 'required' : 'nullable', 'exists:schools,id'],
        ], [
            'name.required' => 'Nama mata pelajaran wajib diisi.',
            'code.required' => 'Kode mata pelajaran wajib diisi.',
            'code.unique' => 'Kode mata pelajaran ini sudah digunakan.',
            'school_id.required' => 'Unit sekolah wajib dipilih.',
        ]);

        $schoolId = $isYayasanAdmin ? (int) $validated['school_id'] : $currentUser->school_id;

        Subject::create([
            'name' => $validated['name'],
            'code' => strtoupper($validated['code']),
            'school_id' => $schoolId,
        ]);

        return redirect()->back()->with('success', "Mata pelajaran {$validated['name']} ({$validated['code']}) berhasil ditambahkan.");
    }

    /**
     * Update the specified subject.
     */
    public function update(Request $request, Subject $subject): RedirectResponse
    {
        $currentUser = $request->user();
        $isYayasanAdmin = $currentUser->isYayasanAdmin();

        if (! $isYayasanAdmin && $subject->school_id !== $currentUser->school_id) {
            abort(403, 'Anda tidak berwenang mengubah mata pelajaran di luar unit sekolah Anda.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:50', Rule::unique('subjects', 'code')->ignore($subject->id)],
        ], [
            'name.required' => 'Nama mata pelajaran wajib diisi.',
            'code.required' => 'Kode mata pelajaran wajib diisi.',
            'code.unique' => 'Kode mata pelajaran ini sudah digunakan oleh mapel lain.',
        ]);

        $subject->update([
            'name' => $validated['name'],
            'code' => strtoupper($validated['code']),
        ]);

        return redirect()->back()->with('success', "Mata pelajaran {$subject->name} berhasil diperbarui.");
    }
}
