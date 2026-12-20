<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\Exam;
use App\Models\ExamQuestion;
use App\Models\Question;
use App\Models\QuestionBank;
use App\Services\ExamScoringService;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ExamController extends Controller
{
    public function __construct(
        public ExamScoringService $scoringService,
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * List all exams created for teacher's courses.
     */
    public function index(Request $request): Response
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        $activeYear = $this->mdm->getActiveAcademicYear();
        $activeClasses = $this->mdm->getClasses(null, $activeYear['id'] ?? null);
        $classesMap = $activeClasses->keyBy('id');
        $activeClassIds = $activeClasses->pluck('id')->all();
        $subjectsMap = $this->mdm->getSubjects()->keyBy('id');

        $courses = ClassSubjectTeacher::query()
            ->where('teacher_id', $teacherId)
            ->when($activeYear !== null, fn ($q) => $q->whereIn('student_class_id', $activeClassIds))
            ->with(['topics:id,class_subject_teacher_id,title,order'])
            ->get()
            ->map(function (ClassSubjectTeacher $cst) use ($classesMap, $subjectsMap): array {
                $cls = $classesMap->get($cst->student_class_id);
                $sub = $subjectsMap->get($cst->subject_id);

                return [
                    'id' => $cst->id,
                    'label' => ($cls['name'] ?? '-').' • '.($sub['name'] ?? '-'),
                    'class_name' => $cls['name'] ?? '-',
                    'subject_name' => $sub['name'] ?? '-',
                    'topics' => $cst->topics->map(fn (CourseTopic $t): array => [
                        'id' => $t->id,
                        'title' => $t->title,
                    ])->values(),
                ];
            });

        $courseIds = $courses->pluck('id')->all();

        $exams = Exam::query()
            ->whereIn('class_subject_teacher_id', $courseIds)
            ->with([
                'classSubjectTeacher',
                'courseTopic:id,title',
            ])
            ->withCount(['questions', 'attempts'])
            ->latest('start_at')
            ->get()
            ->map(function (Exam $exam) use ($classesMap, $subjectsMap): array {
                $cls = $classesMap->get($exam->classSubjectTeacher?->student_class_id);
                $sub = $subjectsMap->get($exam->classSubjectTeacher?->subject_id);

                return [
                    'id' => $exam->id,
                    'title' => $exam->title,
                    'category' => $exam->category,
                    'status' => $exam->status,
                    'course_id' => $exam->class_subject_teacher_id,
                    'class_name' => $cls['name'] ?? '-',
                    'subject_name' => $sub['name'] ?? '-',
                    'topic_title' => $exam->courseTopic?->title,
                    'start_at' => $exam->start_at?->format('Y-m-d\TH:i'),
                    'end_at' => $exam->end_at?->format('Y-m-d\TH:i'),
                    'formatted_schedule' => $exam->start_at?->translatedFormat('d M Y, H:i').' - '.$exam->end_at?->translatedFormat('d M Y, H:i'),
                    'duration_minutes' => $exam->duration_minutes,
                    'require_token' => $exam->require_token,
                    'token' => $exam->token,
                    'questions_count' => $exam->questions_count,
                    'attempts_count' => $exam->attempts_count,
                ];
            });

        return Inertia::render('Teacher/Exams/Index', [
            'exams' => $exams,
            'courses' => $courses,
        ]);
    }

    /**
     * Store a new exam session.
     */
    public function store(Request $request): RedirectResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();

        $validated = $request->validate([
            'class_subject_teacher_id' => ['required', 'exists:class_subject_teacher,id'],
            'course_topic_id' => ['nullable', 'exists:course_topics,id'],
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'in:quiz,uts,uas,practice'],
            'instructions' => ['nullable', 'string', 'max:5000'],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after:start_at'],
            'duration_minutes' => ['required', 'integer', 'min:5', 'max:360'],
            'require_token' => ['nullable', 'boolean'],
            'shuffle_questions' => ['nullable', 'boolean'],
            'shuffle_options' => ['nullable', 'boolean'],
            'show_result_after_submit' => ['nullable', 'boolean'],
        ]);

        $course = ClassSubjectTeacher::findOrFail($validated['class_subject_teacher_id']);
        if ($course->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $activeYearId = $this->mdm->getActiveAcademicYear()['id'] ?? null;
        $requireToken = (bool) ($validated['require_token'] ?? false);

        $exam = Exam::create([
            'class_subject_teacher_id' => $course->id,
            'course_topic_id' => $validated['course_topic_id'] ?? null,
            'academic_year_id' => $activeYearId,
            'created_by' => $user->mdmTeacherId(),
            'title' => $validated['title'],
            'category' => $validated['category'],
            'instructions' => $validated['instructions'] ?? null,
            'start_at' => $validated['start_at'],
            'end_at' => $validated['end_at'],
            'duration_minutes' => $validated['duration_minutes'],
            'require_token' => $requireToken,
            'token' => $requireToken ? strtoupper(Str::random(6)) : null,
            'shuffle_questions' => (bool) ($validated['shuffle_questions'] ?? true),
            'shuffle_options' => (bool) ($validated['shuffle_options'] ?? true),
            'show_result_after_submit' => (bool) ($validated['show_result_after_submit'] ?? false),
            'status' => 'draft',
        ]);

        return redirect()->route('teacher.exams.show', $exam->id)
            ->with('success', 'Sesi ujian berhasil dibuat. Silakan tarik soal dari Bank Soal.');
    }

    /**
     * Show exam details, attached questions, question bank picker, and student results.
     */
    public function show(Request $request, Exam $exam): Response
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        if ($exam->classSubjectTeacher->teacher_id !== $teacherId) {
            abort(403, 'Akses ditolak.');
        }

        $exam->load([
            'classSubjectTeacher',
            'courseTopic:id,title',
            'questions',
            'attempts',
        ]);

        $subjectsMap = $this->mdm->getSubjects()->keyBy('id');
        $cls = $this->mdm->findClass($exam->classSubjectTeacher->student_class_id);
        $sub = $subjectsMap->get($exam->classSubjectTeacher->subject_id);

        $banks = QuestionBank::query()
            ->where('teacher_id', $teacherId)
            ->with(['questions.options'])
            ->get()
            ->map(fn (QuestionBank $bank): array => [
                'id' => $bank->id,
                'title' => $bank->title,
                'subject_name' => $subjectsMap->get($bank->subject_id)['name'] ?? '-',
                'level' => $bank->level,
                'questions' => $bank->questions->map(fn (Question $q): array => [
                    'id' => $q->id,
                    'type' => $q->type,
                    'difficulty' => $q->difficulty,
                    'question_text' => $q->question_text,
                    'default_weight' => $q->default_weight,
                ])->values(),
            ]);

        $attemptsByStudent = $exam->attempts->keyBy('student_id');
        $students = $this->mdm->getClassStudents($exam->classSubjectTeacher->student_class_id)
            ->sortBy('name')
            ->values()
            ->map(function (array $student) use ($attemptsByStudent): array {
                $attempt = $attemptsByStudent->get($student['id']);

                return [
                    'student_id' => $student['id'],
                    'student_name' => $student['name'],
                    'student_nis' => $student['identifier'] ?? '-',
                    'attempt_id' => $attempt?->id,
                    'status' => $attempt?->status ?? 'not_started',
                    'started_at' => $attempt?->started_at?->translatedFormat('d M Y, H:i'),
                    'submitted_at' => $attempt?->submitted_at?->translatedFormat('d M Y, H:i'),
                    'auto_score' => $attempt?->auto_score,
                    'essay_score' => $attempt?->essay_score,
                    'final_score' => $attempt?->final_score,
                ];
            });

        $topics = CourseTopic::where('class_subject_teacher_id', $exam->class_subject_teacher_id)
            ->orderBy('order')
            ->get(['id', 'title']);

        return Inertia::render('Teacher/Exams/Show', [
            'exam' => [
                'id' => $exam->id,
                'title' => $exam->title,
                'category' => $exam->category,
                'instructions' => $exam->instructions,
                'start_at' => $exam->start_at?->format('Y-m-d\TH:i'),
                'end_at' => $exam->end_at?->format('Y-m-d\TH:i'),
                'formatted_schedule' => $exam->start_at?->translatedFormat('d M Y, H:i').' - '.$exam->end_at?->translatedFormat('d M Y, H:i'),
                'duration_minutes' => $exam->duration_minutes,
                'require_token' => $exam->require_token,
                'token' => $exam->token,
                'shuffle_questions' => $exam->shuffle_questions,
                'shuffle_options' => $exam->shuffle_options,
                'show_result_after_submit' => $exam->show_result_after_submit,
                'status' => $exam->status,
                'course_topic_id' => $exam->course_topic_id,
                'topic_title' => $exam->courseTopic?->title,
                'class_name' => $cls['name'] ?? '-',
                'subject_name' => $sub['name'] ?? '-',
            ],
            'examQuestions' => $exam->questions->map(fn (ExamQuestion $eq): array => [
                'id' => $eq->id,
                'source_question_id' => $eq->source_question_id,
                'type' => $eq->type,
                'question_text' => $eq->question_text,
                'media_url' => $eq->media_path ? Storage::url($eq->media_path) : null,
                'weight' => $eq->weight,
                'order' => $eq->order,
                'options_snapshot' => $eq->options_snapshot ?? [],
                'accepted_answers_snapshot' => $eq->accepted_answers_snapshot ?? [],
                'rubric' => $eq->rubric,
            ])->values(),
            'banks' => $banks,
            'studentResults' => $students,
            'topics' => $topics,
        ]);
    }

    /**
     * Update exam metadata & status.
     */
    public function update(Request $request, Exam $exam): RedirectResponse
    {
        if ($exam->classSubjectTeacher->teacher_id !== $request->user()->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'course_topic_id' => ['nullable', 'exists:course_topics,id'],
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'in:quiz,uts,uas,practice'],
            'instructions' => ['nullable', 'string', 'max:5000'],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after:start_at'],
            'duration_minutes' => ['required', 'integer', 'min:5', 'max:360'],
            'require_token' => ['nullable', 'boolean'],
            'shuffle_questions' => ['nullable', 'boolean'],
            'shuffle_options' => ['nullable', 'boolean'],
            'show_result_after_submit' => ['nullable', 'boolean'],
            'status' => ['required', 'in:draft,published,closed'],
        ]);

        if ($validated['status'] === 'published' && $exam->questions()->count() === 0) {
            return back()->with('error', 'Ujian tidak dapat dipublikasikan sebelum memiliki minimal 1 soal.');
        }

        $requireToken = (bool) ($validated['require_token'] ?? false);
        $token = $requireToken ? ($exam->token ?: strtoupper(Str::random(6))) : null;

        $exam->update([
            'course_topic_id' => $validated['course_topic_id'] ?? null,
            'title' => $validated['title'],
            'category' => $validated['category'],
            'instructions' => $validated['instructions'] ?? null,
            'start_at' => $validated['start_at'],
            'end_at' => $validated['end_at'],
            'duration_minutes' => $validated['duration_minutes'],
            'require_token' => $requireToken,
            'token' => $token,
            'shuffle_questions' => (bool) ($validated['shuffle_questions'] ?? true),
            'shuffle_options' => (bool) ($validated['shuffle_options'] ?? true),
            'show_result_after_submit' => (bool) ($validated['show_result_after_submit'] ?? false),
            'status' => $validated['status'],
        ]);

        return back()->with('success', 'Konfigurasi sesi ujian berhasil diperbarui.');
    }

    /**
     * Regenerate 6-character exam token.
     */
    public function regenerateToken(Request $request, Exam $exam): RedirectResponse
    {
        if ($exam->classSubjectTeacher->teacher_id !== $request->user()->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $exam->update([
            'require_token' => true,
            'token' => strtoupper(Str::random(6)),
        ]);

        return back()->with('success', 'Token ujian berhasil diperbarui.');
    }

    /**
     * Attach questions manually from Question Bank into the Exam (snapshot).
     */
    public function attachQuestions(Request $request, Exam $exam): RedirectResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        if ($exam->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'question_ids' => ['required', 'array', 'min:1'],
            'question_ids.*' => ['integer', 'exists:questions,id'],
        ]);

        $questions = Question::query()
            ->whereIn('id', $validated['question_ids'])
            ->whereHas('questionBank', fn ($q) => $q->where('teacher_id', $user->mdmTeacherId()))
            ->with('options')
            ->get();

        $added = $this->scoringService->snapshotQuestionsToExam($exam, $questions);
        Exam::clearQuestionsCache($exam->id);

        return back()->with('success', "{$added} butir soal berhasil ditambahkan ke sesi ujian.");
    }

    /**
     * Randomly draw questions from a Question Bank by difficulty counts.
     */
    public function drawRandomQuestions(Request $request, Exam $exam): RedirectResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        if ($exam->classSubjectTeacher->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'question_bank_id' => ['required', 'exists:question_banks,id'],
            'easy_count' => ['required', 'integer', 'min:0', 'max:100'],
            'medium_count' => ['required', 'integer', 'min:0', 'max:100'],
            'hard_count' => ['required', 'integer', 'min:0', 'max:100'],
        ]);

        $bank = QuestionBank::findOrFail($validated['question_bank_id']);
        if ($bank->teacher_id !== $user->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $existingSourceIds = $exam->questions()->pluck('source_question_id')->filter()->all();
        $selected = collect();

        foreach (['easy' => $validated['easy_count'], 'medium' => $validated['medium_count'], 'hard' => $validated['hard_count']] as $difficulty => $count) {
            if ($count <= 0) {
                continue;
            }

            $drawn = Question::query()
                ->where('question_bank_id', $bank->id)
                ->where('difficulty', $difficulty)
                ->when($existingSourceIds !== [], fn ($q) => $q->whereNotIn('id', $existingSourceIds))
                ->with('options')
                ->inRandomOrder()
                ->limit($count)
                ->get();

            $selected = $selected->merge($drawn);
        }

        if ($selected->isEmpty()) {
            return back()->with('error', 'Tidak ada soal baru yang tersedia untuk kriteria kesulitan yang dipilih.');
        }

        $added = $this->scoringService->snapshotQuestionsToExam($exam, $selected);
        Exam::clearQuestionsCache($exam->id);

        return back()->with('success', "{$added} butir soal berhasil ditarik secara acak ke sesi ujian.");
    }

    /**
     * Remove a snapshot question from the exam.
     */
    public function detachQuestion(Request $request, ExamQuestion $examQuestion): RedirectResponse
    {
        if ($examQuestion->exam->classSubjectTeacher->teacher_id !== $request->user()->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $examId = $examQuestion->exam_id;
        $examQuestion->delete();
        Exam::clearQuestionsCache($examId);

        return back()->with('success', 'Soal berhasil dihapus dari sesi ujian.');
    }

    /**
     * Delete an exam session.
     */
    public function destroy(Request $request, Exam $exam): RedirectResponse
    {
        if ($exam->classSubjectTeacher->teacher_id !== $request->user()->mdmTeacherId()) {
            abort(403, 'Akses ditolak.');
        }

        $examId = $exam->id;
        $exam->delete();
        Exam::clearQuestionsCache($examId);

        return redirect()->route('teacher.exams.index')
            ->with('success', 'Sesi ujian berhasil dihapus.');
    }
}
