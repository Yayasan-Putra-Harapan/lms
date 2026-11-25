<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Exam;
use App\Models\ExamAnswer;
use App\Models\ExamAttempt;
use App\Services\ExamScoringService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EssayGradingController extends Controller
{
    public function __construct(public ExamScoringService $scoringService) {}

    /**
     * Show essay answers for a specific exam for teacher grading.
     */
    public function show(Request $request, Exam $exam): Response
    {
        if ($exam->classSubjectTeacher->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        $exam->load(['classSubjectTeacher.studentClass', 'classSubjectTeacher.subject']);

        $attempts = ExamAttempt::query()
            ->where('exam_id', $exam->id)
            ->whereIn('status', ['needs_essay_grading', 'graded'])
            ->with([
                'student:id,name,identifier',
                'answers' => fn ($q) => $q->whereHas('examQuestion', fn ($eq) => $eq->where('type', 'essay'))->with('examQuestion'),
            ])
            ->get()
            ->map(fn (ExamAttempt $attempt): array => [
                'attempt_id' => $attempt->id,
                'student_name' => $attempt->student?->name ?? '-',
                'student_nis' => $attempt->student?->identifier ?? '-',
                'status' => $attempt->status,
                'submitted_at' => $attempt->submitted_at?->translatedFormat('d M Y, H:i'),
                'auto_score' => $attempt->auto_score,
                'essay_score' => $attempt->essay_score,
                'final_score' => $attempt->final_score,
                'essay_answers' => $attempt->answers->map(fn (ExamAnswer $ans): array => [
                    'answer_id' => $ans->id,
                    'question_text' => $ans->examQuestion->question_text,
                    'rubric' => $ans->examQuestion->rubric,
                    'max_weight' => $ans->examQuestion->weight,
                    'answer_text' => $ans->answer_text,
                    'score_earned' => $ans->score_earned,
                    'teacher_feedback' => $ans->teacher_feedback,
                    'is_graded' => $ans->graded_at !== null,
                ])->values(),
            ])
            ->sortBy('student_name')
            ->values();

        return Inertia::render('Teacher/EssayGrading/Show', [
            'exam' => [
                'id' => $exam->id,
                'title' => $exam->title,
                'class_name' => $exam->classSubjectTeacher?->studentClass?->name ?? '-',
                'subject_name' => $exam->classSubjectTeacher?->subject?->name ?? '-',
            ],
            'attempts' => $attempts,
            'initialAttemptId' => $request->integer('attempt_id') ?: null,
        ]);
    }

    /**
     * Save essay grades for a student attempt and recalculate final score.
     */
    public function gradeAttempt(Request $request, ExamAttempt $attempt): RedirectResponse
    {
        $user = $request->user();
        if ($attempt->exam->classSubjectTeacher->teacher_id !== $user->id) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'scores' => ['required', 'array', 'min:1'],
            'scores.*.answer_id' => ['required', 'integer', 'exists:exam_answers,id'],
            'scores.*.score_earned' => ['required', 'numeric', 'min:0'],
            'scores.*.teacher_feedback' => ['nullable', 'string', 'max:2000'],
        ]);

        foreach ($validated['scores'] as $item) {
            /** @var ExamAnswer $answer */
            $answer = ExamAnswer::with('examQuestion')->where('exam_attempt_id', $attempt->id)->findOrFail($item['answer_id']);
            $maxWeight = $answer->examQuestion->weight;

            if ((float) $item['score_earned'] > $maxWeight) {
                return back()->withErrors([
                    'scores' => "Nilai tidak boleh melebihi bobot maksimal soal ({$maxWeight}).",
                ]);
            }

            $answer->update([
                'score_earned' => $item['score_earned'],
                'teacher_feedback' => $item['teacher_feedback'] ?? null,
                'graded_by' => $user->id,
                'graded_at' => now(),
            ]);
        }

        $this->scoringService->gradeAttempt($attempt);

        return back()->with('success', 'Nilai esai siswa berhasil disimpan dan skor akhir diperbarui.');
    }
}
