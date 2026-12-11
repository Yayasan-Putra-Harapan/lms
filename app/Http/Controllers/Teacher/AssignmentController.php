<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\CourseTopic;
use App\Services\Mdm\MdmMasterDataService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class AssignmentController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Store a new assignment inside a topic.
     */
    public function store(Request $request, CourseTopic $topic): RedirectResponse
    {
        $user = $request->user();

        if ($topic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'instructions' => ['nullable', 'string', 'max:5000'],
            'due_date' => ['required', 'date'],
            'max_score' => ['required', 'integer', 'min:10', 'max:100'],
            'file' => ['nullable', 'file', 'max:20480'], // max 20MB
            'allow_late_submission' => ['nullable', 'boolean'],
        ]);

        $filePath = null;
        $fileName = null;

        if ($request->hasFile('file')) {
            $uploaded = $request->file('file');
            $fileName = $uploaded->getClientOriginalName();
            $filePath = $uploaded->store('assignments', 'public');
        }

        Assignment::create([
            'course_topic_id' => $topic->id,
            'title' => $validated['title'],
            'instructions' => $validated['instructions'] ?? null,
            'due_date' => $validated['due_date'],
            'max_score' => $validated['max_score'] ?? 100,
            'file_path' => $filePath,
            'file_name' => $fileName,
            'allow_late_submission' => $validated['allow_late_submission'] ?? true,
        ]);

        return back()->with('success', 'Penugasan siswa berhasil dibuat.');
    }

    /**
     * Update an assignment.
     */
    public function update(Request $request, Assignment $assignment): RedirectResponse
    {
        $user = $request->user();

        if ($assignment->courseTopic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'instructions' => ['nullable', 'string', 'max:5000'],
            'due_date' => ['required', 'date'],
            'max_score' => ['required', 'integer', 'min:10', 'max:100'],
            'allow_late_submission' => ['nullable', 'boolean'],
            'file' => ['nullable', 'file', 'max:20480'],
        ]);

        if ($request->hasFile('file')) {
            if ($assignment->file_path && Storage::disk('public')->exists($assignment->file_path)) {
                Storage::disk('public')->delete($assignment->file_path);
            }
            $uploaded = $request->file('file');
            $validated['file_name'] = $uploaded->getClientOriginalName();
            $validated['file_path'] = $uploaded->store('assignments', 'public');
        }

        $assignment->update($validated);

        return back()->with('success', 'Penugasan siswa berhasil diperbarui.');
    }

    /**
     * Serve/download a student submission file.
     */
    public function downloadSubmission(Request $request, Assignment $assignment, AssignmentSubmission $submission): mixed
    {
        $user = $request->user();

        if ($assignment->courseTopic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        if ($submission->assignment_id !== $assignment->id || ! $submission->file_path) {
            abort(404, 'Berkas jawaban tidak ditemukan.');
        }

        if (! Storage::disk('public')->exists($submission->file_path)) {
            abort(404, 'Berkas tidak ditemukan di penyimpanan.');
        }

        return Storage::disk('public')->response($submission->file_path);
    }

    /**
     * Delete an assignment.
     */
    public function destroy(Request $request, Assignment $assignment): RedirectResponse
    {
        $user = $request->user();

        if ($assignment->courseTopic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        if ($assignment->file_path && Storage::disk('public')->exists($assignment->file_path)) {
            Storage::disk('public')->delete($assignment->file_path);
        }

        foreach ($assignment->submissions as $sub) {
            if ($sub->file_path && Storage::disk('public')->exists($sub->file_path)) {
                Storage::disk('public')->delete($sub->file_path);
            }
        }

        $assignment->delete();

        return back()->with('success', 'Penugasan siswa berhasil dihapus.');
    }

    /**
     * Show submissions and grading interface for an assignment.
     */
    public function show(Request $request, Assignment $assignment): Response
    {
        $user = $request->user();

        $course = $assignment->courseTopic->classSubjectTeacher;
        if ($course->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $cls = $this->mdm->findClass($course->student_class_id);
        $sub = $this->mdm->findSubject($course->subject_id);
        $activeYear = $this->mdm->getActiveAcademicYear();
        $students = $this->mdm->getClassStudents($course->student_class_id)
            ->sortBy('name')
            ->values();

        $submissions = AssignmentSubmission::where('assignment_id', $assignment->id)
            ->get()
            ->keyBy('student_id');

        $studentSubmissions = $students->map(function (array $student) use ($submissions) {
            $sub = $submissions->get($student['id']);

            return [
                'id' => $sub?->id,
                'student_id' => $student['id'],
                'student_name' => $student['name'],
                'student_nis' => $student['identifier'] ?? '-',
                'email' => $student['email'],
                'is_submitted' => ! is_null($sub),
                'file_path' => $sub?->file_path ? Storage::url($sub->file_path) : null,
                'file_name' => $sub?->file_name,
                'file_size' => $sub?->file_size,
                'text_content' => $sub?->student_notes,
                'submitted_at' => $sub?->submitted_at ? $sub->submitted_at->toIso8601String() : null,
                'formatted_submitted_at' => $sub?->submitted_at ? $sub->submitted_at->translatedFormat('d M Y, H:i') : null,
                'status' => $sub?->status ?? 'not_submitted',
                'is_late' => $sub?->status === 'late',
                'score' => $sub?->score,
                'feedback' => $sub?->feedback,
                'graded_at' => $sub?->graded_at ? $sub->graded_at->translatedFormat('d M Y, H:i') : null,
            ];
        });

        $totalStudents = $students->count();
        $submittedCount = $submissions->count();
        $gradedCount = $submissions->whereNotNull('score')->count();

        $courseTopics = CourseTopic::where('class_subject_teacher_id', $course->id)
            ->with(['assignments:id,course_topic_id,title'])
            ->orderBy('order')
            ->get(['id', 'class_subject_teacher_id', 'title', 'order'])
            ->map(fn ($t) => [
                'id' => $t->id,
                'title' => $t->title,
                'order' => $t->order,
                'assignments' => $t->assignments->map(fn ($a) => [
                    'id' => $a->id,
                    'title' => $a->title,
                ]),
            ]);

        return Inertia::render('Teacher/Assignments/Show', [
            'assignment' => [
                'id' => $assignment->id,
                'title' => $assignment->title,
                'instructions' => $assignment->instructions,
                'due_date' => $assignment->due_date->toIso8601String(),
                'formatted_due_date' => $assignment->due_date->translatedFormat('l, d F Y - H:i'),
                'max_score' => $assignment->max_score,
                'file_path' => $assignment->file_path ? Storage::url($assignment->file_path) : null,
                'file_name' => $assignment->file_name,
                'allow_late_submission' => $assignment->allow_late_submission,
                'course' => [
                    'id' => $course->id,
                    'class_name' => $cls['name'] ?? '-',
                    'subject_name' => $sub['name'] ?? '-',
                    'academic_year' => $cls['academic_year'] ?? ($activeYear['nama'] ?? '-'),
                ],
                'topic' => [
                    'id' => $assignment->courseTopic->id,
                    'title' => $assignment->courseTopic->title,
                    'order' => $assignment->courseTopic->order,
                ],
            ],
            'stats' => [
                'total_students' => $totalStudents,
                'submitted_count' => $submittedCount,
                'graded_count' => $gradedCount,
                'pending_grading_count' => $submittedCount - $gradedCount,
            ],
            'submissions' => $studentSubmissions,
            'topics' => $courseTopics,
        ]);
    }

    /**
     * Grade a student's submission.
     */
    public function grade(Request $request, AssignmentSubmission $submission): RedirectResponse
    {
        $user = $request->user();

        $assignment = $submission->assignment;
        if ($assignment->courseTopic->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'score' => ['required', 'integer', 'min:0', "max:{$assignment->max_score}"],
            'feedback' => ['nullable', 'string', 'max:2000'],
        ]);

        $submission->update([
            'score' => $validated['score'],
            'feedback' => $validated['feedback'] ?? null,
            'status' => 'graded',
            'graded_at' => Carbon::now(),
            'graded_by' => $user->mdmTeacherId(),
        ]);

        return back()->with('success', 'Nilai dan evaluasi berhasil disimpan.');
    }
}
