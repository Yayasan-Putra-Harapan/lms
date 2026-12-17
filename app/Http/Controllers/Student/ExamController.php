<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\ClassSubjectTeacher;
use App\Models\Exam;
use App\Models\ExamAnswer;
use App\Models\ExamAttempt;
use App\Models\ExamQuestion;
use App\Services\ExamScoringService;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ExamController extends Controller
{
    public function __construct(
        public ExamScoringService $scoringService,
        public MdmMasterDataService $mdm
    ) {}

    /**
     * List available and completed exams/quizzes for the student.
     */
    public function index(Request $request): Response
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $activeAcademicYear = $this->mdm->getActiveAcademicYear();
        $classIds = $this->mdm->getStudentClasses($studentId, $activeAcademicYear['id'] ?? null)->pluck('id')->all();
        $courses = ClassSubjectTeacher::whereIn('student_class_id', $classIds)->get()->keyBy('id');
        $subjectsById = $this->mdm->getSubjects()->keyBy('id');
        $teachersById = $this->mdm->getTeachers()->keyBy('id');

        $exams = Exam::query()
            ->whereIn('class_subject_teacher_id', $courses->keys()->all())
            ->where('status', 'published')
            ->with([
                'attempts' => fn ($q) => $q->where('student_id', $studentId),
            ])
            ->withCount('questions')
            ->orderByDesc('start_at')
            ->get()
            ->map(function (Exam $exam) use ($courses, $subjectsById, $teachersById): array {
                /** @var ExamAttempt|null $attempt */
                $attempt = $exam->attempts->first();
                $now = now();
                $isOpen = $exam->status === 'published' && $now->between($exam->start_at, $exam->end_at);
                $course = $courses->get($exam->class_subject_teacher_id);
                $subject = $course ? $subjectsById->get($course->subject_id) : null;
                $teacher = $course ? $teachersById->get($course->teacher_id) : null;

                return [
                    'id' => $exam->id,
                    'title' => $exam->title,
                    'category' => $exam->category,
                    'subject_name' => $subject['name'] ?? '-',
                    'teacher_name' => $teacher['name'] ?? '-',
                    'formatted_schedule' => $exam->start_at?->translatedFormat('d M Y, H:i').' - '.$exam->end_at?->translatedFormat('d M Y, H:i'),
                    'duration_minutes' => $exam->duration_minutes,
                    'questions_count' => $exam->questions_count,
                    'require_token' => $exam->require_token,
                    'is_open' => $isOpen,
                    'is_upcoming' => $exam->status === 'published' && $now->lt($exam->start_at),
                    'attempt_status' => $attempt?->status ?? 'not_started',
                    'final_score' => $exam->show_result_after_submit && $attempt?->status === 'graded' ? $attempt->final_score : null,
                    'show_result_after_submit' => $exam->show_result_after_submit,
                ];
            });

        return Inertia::render('Student/Exams/Index', [
            'exams' => $exams,
        ]);
    }

    /**
     * Start or resume an exam attempt.
     */
    public function start(Request $request, Exam $exam): RedirectResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $this->authorizeStudentAccess($studentId, $exam);

        $existingAttempt = ExamAttempt::where('exam_id', $exam->id)
            ->where('student_id', $studentId)
            ->first();

        if ($existingAttempt) {
            if ($existingAttempt->status === 'in_progress') {
                return redirect()->route('student.cbt.attempt', $exam->id);
            }

            return back()->with('info', 'Anda sudah menyelesaikan ujian ini.');
        }

        if ($exam->status !== 'published' || now()->lt($exam->start_at) || now()->gt($exam->end_at)) {
            return back()->with('error', 'Ujian belum dibuka atau jadwal ujian sudah berakhir.');
        }

        if ($exam->require_token) {
            $inputToken = strtoupper(trim((string) $request->input('token', '')));
            if ($inputToken === '' || $inputToken !== strtoupper((string) $exam->token)) {
                return back()->withErrors(['token' => 'Token ujian tidak valid. Silakan periksa kembali kode dari pengawas.']);
            }
        }

        $questionIds = $exam->cachedQuestions()->keys()->all();
        if ($exam->shuffle_questions) {
            shuffle($questionIds);
        }

        $startedAt = now();
        $calculatedExpire = $startedAt->copy()->addMinutes($exam->duration_minutes);
        $expiresAt = $calculatedExpire->gt($exam->end_at) ? $exam->end_at : $calculatedExpire;

        $attempt = ExamAttempt::create([
            'exam_id' => $exam->id,
            'student_id' => $studentId,
            'started_at' => $startedAt,
            'expires_at' => $expiresAt,
            'status' => 'in_progress',
            'question_order' => $questionIds,
        ]);

        // Pre-create empty answer rows so essay grading and lookups are consistent
        foreach ($questionIds as $qId) {
            ExamAnswer::create([
                'exam_attempt_id' => $attempt->id,
                'exam_question_id' => $qId,
            ]);
        }

        return redirect()->route('student.cbt.attempt', $exam->id);
    }

    /**
     * Display the exam-taking interface for an active attempt.
     */
    public function attempt(Request $request, Exam $exam): Response|RedirectResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $this->authorizeStudentAccess($studentId, $exam);

        $attempt = ExamAttempt::where('exam_id', $exam->id)
            ->where('student_id', $studentId)
            ->firstOrFail();

        if ($attempt->status !== 'in_progress') {
            return redirect()->route('student.cbt.index')
                ->with('info', 'Ujian ini sudah dikumpulkan.');
        }

        // Auto-submit if server timer has already expired
        if (now()->gte($attempt->expires_at)) {
            $attempt->update(['submitted_at' => now()]);
            $this->scoringService->gradeAttempt($attempt);

            return redirect()->route('student.cbt.index')
                ->with('info', 'Waktu ujian telah habis dan jawaban Anda telah dikumpulkan otomatis.');
        }

        $exam->load('classSubjectTeacher');
        $subject = $this->mdm->findSubject($exam->classSubjectTeacher?->subject_id);
        $questionsById = $exam->cachedQuestions();
        $answersByQuestion = $attempt->answers()->get()->keyBy('exam_question_id');

        $orderedIds = $attempt->question_order ?? $questionsById->keys()->all();
        $questions = collect($orderedIds)
            ->map(function (int $qId) use ($questionsById, $answersByQuestion, $exam, $attempt): ?array {
                /** @var ExamQuestion|null $q */
                $q = $questionsById->get($qId);
                if (! $q) {
                    return null;
                }

                $options = collect($q->options_snapshot ?? [])
                    ->map(fn (array $opt): array => [
                        'id' => $opt['id'],
                        'option_text' => $opt['option_text'],
                    ]);

                if ($exam->shuffle_options && $q->type === 'multiple_choice') {
                    // Deterministic shuffle per attempt+question so page refresh preserves order
                    $seed = $attempt->id * 1000 + $q->id;
                    $arr = $options->values()->all();
                    mt_srand($seed);
                    shuffle($arr);
                    mt_srand();
                    $options = collect($arr);
                }

                /** @var ExamAnswer|null $ans */
                $ans = $answersByQuestion->get($q->id);

                return [
                    'id' => $q->id,
                    'type' => $q->type,
                    'question_text' => $q->question_text,
                    'media_url' => $q->media_path ? Storage::url($q->media_path) : null,
                    'weight' => $q->weight,
                    'options' => $options->values(),
                    'saved_selected_option_ids' => $ans?->selected_option_ids ?? [],
                    'saved_answer_text' => $ans?->answer_text ?? '',
                ];
            })
            ->filter()
            ->values();

        return Inertia::render('Student/Exams/Attempt', [
            'exam' => [
                'id' => $exam->id,
                'title' => $exam->title,
                'category' => $exam->category,
                'instructions' => $exam->instructions,
                'subject_name' => $subject['name'] ?? '-',
                'duration_minutes' => $exam->duration_minutes,
            ],
            'attempt' => [
                'id' => $attempt->id,
                'expires_at' => $attempt->expires_at->toIso8601String(),
                'remaining_seconds' => max(0, (int) now()->diffInSeconds($attempt->expires_at, false)),
            ],
            'questions' => $questions,
        ]);
    }

    /**
     * Save a single answer during an active exam attempt.
     */
    public function saveAnswer(Request $request, Exam $exam): JsonResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $attempt = ExamAttempt::where('exam_id', $exam->id)
            ->where('student_id', $user->mdmStudentId())
            ->firstOrFail();

        if ($attempt->status !== 'in_progress' || now()->gt($attempt->expires_at->copy()->addSeconds(15))) {
            return response()->json(['message' => 'Sesi ujian sudah berakhir.'], 422);
        }

        $validated = $request->validate([
            'exam_question_id' => ['required', 'integer'],
            'selected_option_ids' => ['nullable', 'array'],
            'selected_option_ids.*' => ['integer'],
            'answer_text' => ['nullable', 'string', 'max:20000'],
        ]);

        if (! $exam->cachedQuestions()->has((int) $validated['exam_question_id'])) {
            return response()->json(['message' => 'Soal tidak valid untuk sesi ujian ini.'], 422);
        }

        ExamAnswer::updateOrCreate(
            [
                'exam_attempt_id' => $attempt->id,
                'exam_question_id' => $validated['exam_question_id'],
            ],
            [
                'selected_option_ids' => $validated['selected_option_ids'] ?? null,
                'answer_text' => $validated['answer_text'] ?? null,
            ]
        );

        return response()->json(['status' => 'saved']);
    }

    /**
     * Finalize and submit the exam attempt.
     */
    public function submit(Request $request, Exam $exam): RedirectResponse
    {
        $this->mdm->syncClassSubjectTeachers();

        $user = $request->user();
        $attempt = ExamAttempt::where('exam_id', $exam->id)
            ->where('student_id', $user->mdmStudentId())
            ->firstOrFail();

        if ($attempt->status !== 'in_progress') {
            return redirect()->route('student.cbt.index');
        }

        // Persist any final answers sent on submit
        $answersPayload = $request->input('answers', []);
        if (is_array($answersPayload)) {
            foreach ($answersPayload as $qId => $payload) {
                ExamAnswer::updateOrCreate(
                    [
                        'exam_attempt_id' => $attempt->id,
                        'exam_question_id' => (int) $qId,
                    ],
                    [
                        'selected_option_ids' => $payload['selected_option_ids'] ?? null,
                        'answer_text' => $payload['answer_text'] ?? null,
                    ]
                );
            }
        }

        $attempt->update(['submitted_at' => now()]);
        $this->scoringService->gradeAttempt($attempt);

        return redirect()->route('student.cbt.index')
            ->with('success', 'Jawaban ujian Anda berhasil dikumpulkan.');
    }

    protected function authorizeStudentAccess(int $studentId, Exam $exam): void
    {
        $isEnrolled = $this->mdm->getStudentClasses($studentId)
            ->contains('id', $exam->classSubjectTeacher->student_class_id);

        if (! $isEnrolled) {
            abort(403, 'Anda tidak terdaftar di kelas untuk ujian ini.');
        }
    }
}
