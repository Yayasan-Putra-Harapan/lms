<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\AssignmentCompletion;
use App\Models\AssignmentSubmission;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\Exam;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CourseController extends Controller
{
    public function __construct(public MdmMasterDataService $mdm) {}

    /**
     * List all subjects/courses enrolled by the student's class.
     */
    public function index(Request $request): Response
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $academicYears = $this->mdm->getAcademicYears()
            ->sortByDesc(fn (array $y): array => [(int) $y['is_aktif'], (int) $y['id']])
            ->values();
        $activeAcademicYear = $academicYears->firstWhere('is_aktif', true) ?? $academicYears->first();
        $activeYearId = $activeAcademicYear['id'] ?? null;

        $requestedYear = $request->query('academic_year_id');
        if ($requestedYear === 'all') {
            $selectedYearId = null;
            $selectedYearParam = 'all';
        } elseif (is_numeric($requestedYear) && $academicYears->contains('id', (int) $requestedYear)) {
            $selectedYearId = (int) $requestedYear;
            $selectedYearParam = (string) $selectedYearId;
        } else {
            $selectedYearId = $activeYearId;
            $selectedYearParam = $activeYearId !== null ? (string) $activeYearId : 'all';
        }

        $classes = $this->mdm->getStudentClasses($studentId, $selectedYearId);
        $classIds = $classes->pluck('id')->all();
        $classesById = $classes->keyBy('id');
        $subjectsById = $this->mdm->getSubjects()->keyBy('id');
        $teachersById = $this->mdm->getTeachers()->keyBy('id');
        $schedulesByCourse = collect();
        foreach ($classIds as $cid) {
            foreach ($this->mdm->getClassSchedule((int) $cid) as $sch) {
                $key = "{$sch['kelas_id']}:{$sch['mata_pelajaran_id']}";
                $existing = $schedulesByCourse->get($key, []);
                $existing[] = [
                    'day' => $sch['hari_label'],
                    'time' => "{$sch['jam_mulai']} - {$sch['jam_selesai']}",
                    'room' => $sch['room_name'],
                ];
                $schedulesByCourse->put($key, $existing);
            }
        }

        $courses = ClassSubjectTeacher::query()
            ->whereIn('student_class_id', $classIds)
            ->withCount([
                'topics as published_topics_count' => fn ($q) => $q->where('is_published', true),
            ])
            ->get()
            ->map(function (ClassSubjectTeacher $course) use ($studentId, $classesById, $subjectsById, $teachersById, $schedulesByCourse, $activeYearId): array {
                $topicIds = CourseTopic::where('class_subject_teacher_id', $course->id)
                    ->where('is_published', true)
                    ->pluck('id');

                $assignmentIds = Assignment::whereIn('course_topic_id', $topicIds)->pluck('id');
                $submittedCount = AssignmentSubmission::whereIn('assignment_id', $assignmentIds)
                    ->where('student_id', $studentId)
                    ->count();

                $subject = $subjectsById->get($course->subject_id);
                $teacher = $teachersById->get($course->teacher_id);
                $studentClass = $classesById->get($course->student_class_id);
                $courseYearId = $studentClass['academic_year_id'] ?? null;

                return [
                    'id' => $course->id,
                    'subject_name' => $subject['name'] ?? '-',
                    'subject_code' => $subject['code'] ?? '-',
                    'teacher_name' => $teacher['name'] ?? '-',
                    'class_name' => $studentClass['name'] ?? '-',
                    'academic_year' => $studentClass['academic_year'] ?? null,
                    'is_archived' => $activeYearId !== null && $courseYearId !== null && (int) $courseYearId !== (int) $activeYearId,
                    'published_topics_count' => $course->published_topics_count,
                    'pending_assignments_count' => max(0, $assignmentIds->count() - $submittedCount),
                    'schedules' => $schedulesByCourse->get("{$course->student_class_id}:{$course->subject_id}", []),
                ];
            });

        return Inertia::render('Student/Courses/Index', [
            'courses' => $courses,
            'academicYears' => $academicYears->map(fn (array $y): array => [
                'id' => $y['id'],
                'nama' => $y['nama'],
                'semester' => $y['semester'],
                'is_aktif' => (bool) $y['is_aktif'],
            ])->values(),
            'selectedAcademicYearId' => $selectedYearParam,
        ]);
    }

    /**
     * Show course room with published topics, materials, assignments, and linked quizzes.
     */
    public function show(Request $request, ClassSubjectTeacher $course): Response
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $this->authorizeStudentCourse($studentId, $course);

        $recent = collect($request->session()->get('recent_courses', []))
            ->prepend($course->id)
            ->unique()
            ->take(4)
            ->values()
            ->all();
        $request->session()->put('recent_courses', $recent);

        $subject = $this->mdm->findSubject($course->subject_id);
        $teacher = $this->mdm->findTeacher($course->teacher_id);
        $studentClass = $this->mdm->findClass($course->student_class_id);

        $topics = CourseTopic::query()
            ->where('class_subject_teacher_id', $course->id)
            ->where('is_published', true)
            ->with(['materials', 'assignments'])
            ->orderBy('order')
            ->get();

        $assignmentIds = $topics->flatMap->assignments->pluck('id')->all();
        $submissions = AssignmentSubmission::whereIn('assignment_id', $assignmentIds)
            ->where('student_id', $studentId)
            ->get()
            ->keyBy('assignment_id');
        $completions = AssignmentCompletion::whereIn('assignment_id', $assignmentIds)
            ->where('student_id', $studentId)
            ->pluck('assignment_id')
            ->flip();

        $topicExams = Exam::query()
            ->where('class_subject_teacher_id', $course->id)
            ->whereNotNull('course_topic_id')
            ->where('status', 'published')
            ->with(['attempts' => fn ($q) => $q->where('student_id', $studentId)])
            ->get()
            ->groupBy('course_topic_id');

        $formattedTopics = $topics->map(function (CourseTopic $topic) use ($submissions, $completions, $topicExams): array {
            $exams = ($topicExams->get($topic->id) ?? collect())->map(function (Exam $exam): array {
                $attempt = $exam->attempts->first();

                return [
                    'id' => $exam->id,
                    'title' => $exam->title,
                    'category' => $exam->category,
                    'duration_minutes' => $exam->duration_minutes,
                    'attempt_status' => $attempt?->status ?? 'not_started',
                    'final_score' => $exam->show_result_after_submit && $attempt?->status === 'graded' ? $attempt->final_score : null,
                ];
            })->values();

            return [
                'id' => $topic->id,
                'title' => $topic->title,
                'order' => $topic->order,
                'formatted_date' => $topic->date ? $topic->date->translatedFormat('d M Y') : null,
                'description' => $topic->description,
                'materials' => $topic->materials->map(fn ($mat): array => [
                    'id' => $mat->id,
                    'title' => $mat->title,
                    'type' => $mat->type,
                    'file_path' => $mat->file_path ? Storage::url($mat->file_path) : null,
                    'file_name' => $mat->file_name,
                    'link_url' => $mat->link_url,
                ])->values(),
                'assignments' => $topic->assignments->map(function (Assignment $assign) use ($submissions, $completions): array {
                    $sub = $submissions->get($assign->id);
                    $isSubmitted = $sub !== null && in_array($sub->status, ['submitted', 'late', 'graded'], true);

                    return [
                        'id' => $assign->id,
                        'title' => $assign->title,
                        'instructions' => $assign->instructions,
                        'formatted_due_date' => $assign->due_date->translatedFormat('d M Y, H:i'),
                        'is_overdue' => now()->gt($assign->due_date),
                        'status' => $sub?->status ?? 'not_submitted',
                        'score' => $sub?->score,
                        'max_score' => $assign->max_score,
                        'is_submitted' => $isSubmitted,
                        'is_done' => $isSubmitted || $completions->has($assign->id),
                    ];
                })->values(),
                'exams' => $exams,
            ];
        });

        return Inertia::render('Student/Courses/Show', [
            'course' => [
                'id' => $course->id,
                'subject_name' => $subject['name'] ?? '-',
                'subject_code' => $subject['code'] ?? '-',
                'teacher_name' => $teacher['name'] ?? '-',
                'class_name' => $studentClass['name'] ?? '-',
            ],
            'topics' => $formattedTopics,
        ]);
    }

    /**
     * Show assignment details and student submission form/status.
     */
    public function showAssignment(Request $request, Assignment $assignment): Response
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $course = $assignment->courseTopic->classSubjectTeacher;
        $this->authorizeStudentCourse($studentId, $course);

        $subject = $this->mdm->findSubject($course->subject_id);
        $teacher = $this->mdm->findTeacher($course->teacher_id);
        $submission = AssignmentSubmission::where('assignment_id', $assignment->id)
            ->where('student_id', $studentId)
            ->first();

        $isPastDue = now()->gt($assignment->due_date);
        $canSubmit = ($submission?->status !== 'graded') && (! $isPastDue || $assignment->allow_late_submission);

        return Inertia::render('Student/Assignments/Show', [
            'assignment' => [
                'id' => $assignment->id,
                'title' => $assignment->title,
                'instructions' => $assignment->instructions,
                'formatted_due_date' => $assignment->due_date->translatedFormat('l, d F Y - H:i'),
                'is_past_due' => $isPastDue,
                'allow_late_submission' => $assignment->allow_late_submission,
                'max_score' => $assignment->max_score,
                'file_url' => $assignment->file_path ? route('student.assignments.file', $assignment->id) : null,
                'file_name' => $assignment->file_name,
                'course_id' => $course->id,
                'subject_name' => $subject['name'] ?? '-',
                'teacher_name' => $teacher['name'] ?? '-',
                'topic_title' => $assignment->courseTopic->title,
            ],
            'submission' => $submission ? [
                'id' => $submission->id,
                'file_url' => $submission->file_path ? Storage::url($submission->file_path) : null,
                'file_name' => $submission->file_name,
                'student_notes' => $submission->student_notes,
                'formatted_submitted_at' => $submission->submitted_at?->translatedFormat('d M Y, H:i'),
                'status' => $submission->status,
                'score' => $submission->score,
                'feedback' => $submission->feedback,
                'formatted_graded_at' => $submission->graded_at?->translatedFormat('d M Y, H:i'),
            ] : null,
            'canSubmit' => $canSubmit,
        ]);
    }

    /**
     * Store or update a student's assignment submission.
     */
    public function submitAssignment(Request $request, Assignment $assignment): RedirectResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $course = $assignment->courseTopic->classSubjectTeacher;
        $this->authorizeStudentCourse($studentId, $course);

        $existing = AssignmentSubmission::where('assignment_id', $assignment->id)
            ->where('student_id', $studentId)
            ->first();

        if ($existing && $existing->status === 'graded') {
            return back()->with('error', 'Tugas ini sudah dinilai oleh guru sehingga tidak dapat diubah lagi.');
        }

        $isPastDue = now()->gt($assignment->due_date);
        if ($isPastDue && ! $assignment->allow_late_submission) {
            return back()->with('error', 'Batas waktu pengumpulan tugas telah berakhir.');
        }

        $validated = $request->validate([
            'student_notes' => ['nullable', 'string', 'max:10000'],
            'file' => ['nullable', 'file', 'max:20480'],
        ]);

        if (! $request->hasFile('file') && trim((string) ($validated['student_notes'] ?? '')) === '' && ! $existing?->file_path) {
            return back()->withErrors([
                'student_notes' => 'Silakan tulis jawaban atau unggah berkas tugas terlebih dahulu.',
            ]);
        }

        $filePath = $existing?->file_path;
        $fileName = $existing?->file_name;
        $fileSize = $existing?->file_size;

        if ($request->hasFile('file')) {
            if ($filePath && Storage::disk('public')->exists($filePath)) {
                Storage::disk('public')->delete($filePath);
            }
            $uploaded = $request->file('file');
            $fileName = $uploaded->getClientOriginalName();
            $fileSize = $uploaded->getSize();
            $filePath = $uploaded->store('assignment-submissions', 'public');
        }

        AssignmentSubmission::updateOrCreate(
            [
                'assignment_id' => $assignment->id,
                'student_id' => $studentId,
            ],
            [
                'file_path' => $filePath,
                'file_name' => $fileName,
                'file_size' => $fileSize,
                'student_notes' => $validated['student_notes'] ?? $existing?->student_notes,
                'submitted_at' => now(),
                'status' => $isPastDue ? 'late' : 'submitted',
            ]
        );

        AssignmentCompletion::firstOrCreate(
            [
                'assignment_id' => $assignment->id,
                'student_id' => $studentId,
            ],
            [
                'completed_at' => now(),
            ]
        );

        return back()->with('success', 'Tugas berhasil dikumpulkan.');
    }

    /**
     * Toggle manual completion status ("Tandai Selesai") for an assignment.
     */
    public function toggleAssignmentCompletion(Request $request, Assignment $assignment): RedirectResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $course = $assignment->courseTopic->classSubjectTeacher;
        $this->authorizeStudentCourse($studentId, $course);

        $isSubmitted = AssignmentSubmission::where('assignment_id', $assignment->id)
            ->where('student_id', $studentId)
            ->whereIn('status', ['submitted', 'late', 'graded'])
            ->exists();

        if ($isSubmitted) {
            AssignmentCompletion::firstOrCreate(
                ['assignment_id' => $assignment->id, 'student_id' => $studentId],
                ['completed_at' => now()]
            );

            return back()->with('info', 'Tugas yang sudah dikumpulkan otomatis ditandai selesai.');
        }

        $existing = AssignmentCompletion::where('assignment_id', $assignment->id)
            ->where('student_id', $studentId)
            ->first();

        if ($existing) {
            $existing->delete();

            return back()->with('success', 'Tanda selesai tugas dibatalkan.');
        }

        AssignmentCompletion::create([
            'assignment_id' => $assignment->id,
            'student_id' => $studentId,
            'completed_at' => now(),
        ]);

        return back()->with('success', 'Tugas ditandai selesai.');
    }

    /**
     * Serve/download assignment attachment file for enrolled students.
     */
    public function downloadAssignmentFile(Request $request, Assignment $assignment): mixed
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $course = $assignment->courseTopic->classSubjectTeacher;
        $this->authorizeStudentCourse($user->mdmStudentId(), $course);

        if (! $assignment->file_path || ! Storage::disk('public')->exists($assignment->file_path)) {
            abort(404, 'Berkas lampiran tidak ditemukan.');
        }

        return Storage::disk('public')->response($assignment->file_path);
    }

    protected function authorizeStudentCourse(int $studentId, ClassSubjectTeacher $course): void
    {
        $activeYearId = $this->mdm->getActiveAcademicYear()['id'] ?? null;
        $isEnrolled = $this->mdm->getStudentClasses($studentId, $activeYearId)
            ->contains('id', $course->student_class_id);

        if (! $isEnrolled) {
            $isEnrolled = $this->mdm->getClassStudents($course->student_class_id)
                ->contains('id', $studentId);
        }

        if (! $isEnrolled) {
            abort(403, 'Anda tidak terdaftar di kelas untuk mata pelajaran ini.');
        }
    }
}
