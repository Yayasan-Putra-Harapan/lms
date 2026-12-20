<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\LearningMaterial;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class LearningController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display a listing of classes & subjects taught by the teacher.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        $this->mdm->syncClassSubjectTeachers();

        $activeYear = $this->mdm->getActiveAcademicYear();

        $activeClasses = $this->mdm->getClasses(null, $activeYear['id'] ?? null);
        $classesMap = $activeClasses->keyBy('id');
        $activeClassIds = $activeClasses->pluck('id')->all();
        $subjectsMap = $this->mdm->getSubjects()->keyBy('id');

        $dayOrder = [
            'senin' => 1,
            'selasa' => 2,
            'rabu' => 3,
            'kamis' => 4,
            'jumat' => 5,
            'sabtu' => 6,
            'minggu' => 7,
        ];

        $schedulesByCourse = $this->mdm->getSchedules($teacherId, $activeYear['id'] ?? null)
            ->sortBy(fn (array $s): string => sprintf('%02d-%s', $dayOrder[$s['hari']] ?? 99, $s['jam_mulai']))
            ->groupBy(fn (array $s): string => "{$s['kelas_id']}:{$s['mata_pelajaran_id']}");

        $courses = ClassSubjectTeacher::where('teacher_id', $teacherId)
            ->when($activeYear !== null, fn ($q) => $q->whereIn('student_class_id', $activeClassIds))
            ->get()
            ->map(function (ClassSubjectTeacher $cst) use ($classesMap, $subjectsMap, $schedulesByCourse) {
                $cls = $classesMap->get($cst->student_class_id);
                $sub = $subjectsMap->get($cst->subject_id);
                $topicsCount = CourseTopic::where('class_subject_teacher_id', $cst->id)->count();
                $assignmentsCount = Assignment::whereHas('courseTopic', fn ($q) => $q->where('class_subject_teacher_id', $cst->id))->count();
                $studentsCount = $this->mdm->getClassStudents($cst->student_class_id)->count();
                $courseSchedules = $schedulesByCourse
                    ->get("{$cst->student_class_id}:{$cst->subject_id}", collect())
                    ->map(fn (array $s): array => [
                        'day' => $s['hari_label'],
                        'time' => "{$s['jam_mulai']} - {$s['jam_selesai']}",
                        'room' => $s['room_name'],
                    ])
                    ->values()
                    ->all();

                return [
                    'id' => $cst->id,
                    'class_id' => $cst->student_class_id,
                    'class_name' => $cls['name'] ?? '-',
                    'class_level' => $cls['level'] ?? '-',
                    'school_name' => $cls['school_name'] ?? '-',
                    'subject_id' => $cst->subject_id,
                    'subject_name' => $sub['name'] ?? '-',
                    'subject_code' => $sub['code'] ?? '-',
                    'students_count' => $studentsCount,
                    'topics_count' => $topicsCount,
                    'assignments_count' => $assignmentsCount,
                    'schedules' => $courseSchedules,
                ];
            });

        return Inertia::render('Teacher/Learning/Index', [
            'courses' => $courses,
            'activeAcademicYear' => $activeYear ? [
                'nama' => $activeYear['nama'],
                'semester' => $activeYear['semester'],
            ] : null,
        ]);
    }

    /**
     * Display the specific course room (meeting sessions, materials, assignments).
     */
    public function show(Request $request, ClassSubjectTeacher $course): Response
    {
        $user = $request->user();

        if ($course->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Anda tidak memiliki hak akses mengelola ruang kelas mata pelajaran ini.');
        }

        $course->load([
            'topics' => function ($query) {
                $query->with([
                    'materials',
                    'assignments' => function ($q) {
                        $q->withCount('submissions');
                    },
                ])->orderBy('order');
            },
        ]);

        $cls = $this->mdm->findClass($course->student_class_id);
        $sub = $this->mdm->findSubject($course->subject_id);
        $students = $this->mdm->getClassStudents($course->student_class_id)
            ->sortBy('name')
            ->values();

        $totalStudents = $students->count();

        // Format topics data
        $topics = $course->topics->map(function (CourseTopic $topic) use ($totalStudents) {
            return [
                'id' => $topic->id,
                'title' => $topic->title,
                'order' => $topic->order,
                'date' => $topic->date ? $topic->date->toDateString() : null,
                'formatted_date' => $topic->date ? $topic->date->translatedFormat('d M Y') : null,
                'description' => $topic->description,
                'is_published' => $topic->is_published,
                'materials' => $topic->materials->map(fn (LearningMaterial $mat) => [
                    'id' => $mat->id,
                    'title' => $mat->title,
                    'type' => $mat->type,
                    'file_path' => $mat->file_path ? Storage::url($mat->file_path) : null,
                    'file_name' => $mat->file_name,
                    'file_size' => $mat->file_size,
                    'link_url' => $mat->link_url,
                    'content' => $mat->content,
                ]),
                'assignments' => $topic->assignments->map(fn (Assignment $assign) => [
                    'id' => $assign->id,
                    'title' => $assign->title,
                    'instructions' => $assign->instructions,
                    'due_date' => $assign->due_date->toIso8601String(),
                    'formatted_due_date' => $assign->due_date->translatedFormat('d M Y, H:i'),
                    'max_score' => $assign->max_score,
                    'file_path' => $assign->file_path ? Storage::url($assign->file_path) : null,
                    'file_name' => $assign->file_name,
                    'allow_late_submission' => $assign->allow_late_submission,
                    'submissions_count' => $assign->submissions_count,
                    'total_students' => $totalStudents,
                ]),
            ];
        });

        return Inertia::render('Teacher/Learning/Show', [
            'course' => [
                'id' => $course->id,
                'class_name' => $cls['name'] ?? '-',
                'class_level' => $cls['level'] ?? '-',
                'school_name' => $cls['school_name'] ?? '-',
                'subject_name' => $sub['name'] ?? '-',
                'subject_code' => $sub['code'] ?? '-',
                'total_students' => $totalStudents,
            ],
            'topics' => $topics,
            'students' => $students,
        ]);
    }

    /**
     * Store a new course topic (meeting / session).
     */
    public function storeTopic(Request $request, ClassSubjectTeacher $course): RedirectResponse
    {
        $user = $request->user();

        if ($course->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'order' => ['nullable', 'integer', 'min:1'],
            'date' => ['nullable', 'date'],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        $nextOrder = $validated['order'] ?? (CourseTopic::where('class_subject_teacher_id', $course->id)->max('order') + 1);

        CourseTopic::create([
            'class_subject_teacher_id' => $course->id,
            'title' => $validated['title'],
            'order' => $nextOrder,
            'date' => $validated['date'] ?? null,
            'description' => $validated['description'] ?? null,
            'is_published' => $validated['is_published'] ?? true,
        ]);

        return back()->with('success', 'Pertemuan pembelajaran berhasil ditambahkan.');
    }

    /**
     * Update an existing course topic.
     */
    public function updateTopic(Request $request, CourseTopic $topic): RedirectResponse
    {
        $user = $request->user();

        if ($topic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'order' => ['required', 'integer', 'min:1'],
            'date' => ['nullable', 'date'],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        $topic->update($validated);

        return back()->with('success', 'Pertemuan pembelajaran berhasil diperbarui.');
    }

    /**
     * Delete a course topic.
     */
    public function destroyTopic(Request $request, CourseTopic $topic): RedirectResponse
    {
        $user = $request->user();

        if ($topic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        // Hapus file lampiran materi & tugas jika ada
        foreach ($topic->materials as $mat) {
            if ($mat->file_path && Storage::disk('public')->exists($mat->file_path)) {
                Storage::disk('public')->delete($mat->file_path);
            }
        }

        foreach ($topic->assignments as $assign) {
            if ($assign->file_path && Storage::disk('public')->exists($assign->file_path)) {
                Storage::disk('public')->delete($assign->file_path);
            }
        }

        $topic->delete();

        return back()->with('success', 'Pertemuan pembelajaran berhasil dihapus.');
    }

    /**
     * Store learning material into a topic.
     */
    public function storeMaterial(Request $request, CourseTopic $topic): RedirectResponse
    {
        $user = $request->user();

        if ($topic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:file,link'],
            'file' => ['nullable', 'required_if:type,file', 'file', 'max:20480'], // max 20MB
            'link_url' => ['nullable', 'required_if:type,link', 'url', 'max:500'],
            'content' => ['nullable', 'string', 'max:5000'],
        ]);

        $filePath = null;
        $fileName = null;
        $fileSize = null;

        if ($request->hasFile('file') && $validated['type'] === 'file') {
            $uploaded = $request->file('file');
            $fileName = $uploaded->getClientOriginalName();
            $fileSize = $uploaded->getSize();
            $filePath = $uploaded->store('learning-materials', 'public');
        }

        LearningMaterial::create([
            'course_topic_id' => $topic->id,
            'title' => $validated['title'],
            'type' => $validated['type'],
            'file_path' => $filePath,
            'file_name' => $fileName,
            'file_size' => $fileSize,
            'link_url' => $validated['type'] === 'link' ? $validated['link_url'] : null,
            'content' => $validated['content'] ?? null,
        ]);

        return back()->with('success', 'Materi pembelajaran berhasil ditambahkan.');
    }

    /**
     * Update learning material.
     */
    public function updateMaterial(Request $request, LearningMaterial $material): RedirectResponse
    {
        $user = $request->user();

        if ($material->courseTopic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:file,link'],
            'file' => ['nullable', 'file', 'max:20480'],
            'link_url' => ['nullable', 'required_if:type,link', 'url', 'max:500'],
            'content' => ['nullable', 'string', 'max:5000'],
        ]);

        if ($request->hasFile('file') && $validated['type'] === 'file') {
            if ($material->file_path && Storage::disk('public')->exists($material->file_path)) {
                Storage::disk('public')->delete($material->file_path);
            }
            $uploaded = $request->file('file');
            $material->file_name = $uploaded->getClientOriginalName();
            $material->file_size = $uploaded->getSize();
            $material->file_path = $uploaded->store('learning-materials', 'public');
        }

        $material->title = $validated['title'];
        $material->type = $validated['type'];
        $material->link_url = $validated['type'] === 'link' ? $validated['link_url'] : null;
        $material->content = $validated['content'] ?? null;
        $material->save();

        return back()->with('success', 'Materi pembelajaran berhasil diperbarui.');
    }

    /**
     * Delete learning material.
     */
    public function destroyMaterial(Request $request, LearningMaterial $material): RedirectResponse
    {
        $user = $request->user();

        if ($material->courseTopic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        if ($material->file_path && Storage::disk('public')->exists($material->file_path)) {
            Storage::disk('public')->delete($material->file_path);
        }

        $material->delete();

        return back()->with('success', 'Materi pembelajaran berhasil dihapus.');
    }
}
