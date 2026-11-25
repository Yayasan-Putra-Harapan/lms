<?php

namespace App\Services;

use App\Models\Exam;
use App\Models\ExamAnswer;
use App\Models\ExamAttempt;
use App\Models\ExamQuestion;
use App\Models\Question;
use Illuminate\Support\Collection;

class ExamScoringService
{
    /**
     * Create snapshot copies of questions from the question bank into an exam.
     *
     * @param  Collection<int, Question>  $questions
     */
    public function snapshotQuestionsToExam(Exam $exam, Collection $questions): int
    {
        $maxOrder = (int) $exam->questions()->max('order');
        $existingSourceIds = $exam->questions()->pluck('source_question_id')->filter()->all();
        $added = 0;

        foreach ($questions as $question) {
            if (in_array($question->id, $existingSourceIds, true)) {
                continue;
            }

            $optionsSnapshot = null;
            if (in_array($question->type, ['multiple_choice', 'true_false'], true)) {
                $optionsSnapshot = $question->options->map(fn ($opt): array => [
                    'id' => $opt->id,
                    'option_text' => $opt->option_text,
                    'is_correct' => (bool) $opt->is_correct,
                    'order' => $opt->order,
                ])->values()->all();
            }

            ExamQuestion::create([
                'exam_id' => $exam->id,
                'source_question_id' => $question->id,
                'type' => $question->type,
                'question_text' => $question->question_text,
                'media_path' => $question->media_path,
                'options_snapshot' => $optionsSnapshot,
                'accepted_answers_snapshot' => $question->type === 'short_answer' ? ($question->accepted_answers ?? []) : null,
                'case_sensitive' => (bool) $question->case_sensitive,
                'rubric' => $question->type === 'essay' ? $question->rubric : null,
                'weight' => $question->default_weight,
                'order' => ++$maxOrder,
            ]);

            $added++;
        }

        return $added;
    }

    /**
     * Evaluate all objective answers (multiple_choice, true_false, short_answer) and compute attempt scores.
     */
    public function gradeAttempt(ExamAttempt $attempt): void
    {
        $attempt->load(['exam.questions', 'answers']);
        $questions = $attempt->exam->questions->keyBy('id');
        $answers = $attempt->answers->keyBy('exam_question_id');

        $autoEarned = 0.0;
        $essayEarned = 0.0;
        $totalWeight = 0;
        $hasEssay = false;
        $hasUngradedEssay = false;

        foreach ($questions as $question) {
            $totalWeight += $question->weight;
            /** @var ExamAnswer|null $answer */
            $answer = $answers->get($question->id);

            if ($question->type === 'essay') {
                $hasEssay = true;
                if (! $answer || $answer->graded_at === null) {
                    $hasUngradedEssay = true;
                } else {
                    $essayEarned += (float) $answer->score_earned;
                }

                continue;
            }

            if (! $answer) {
                continue;
            }

            $isCorrect = $this->evaluateObjectiveAnswer($question, $answer);
            $score = $isCorrect ? (float) $question->weight : 0.0;

            $answer->update([
                'is_correct' => $isCorrect,
                'score_earned' => $score,
            ]);

            $autoEarned += $score;
        }

        $normalizedAuto = $totalWeight > 0 ? round(($autoEarned / $totalWeight) * 100, 2) : 0.0;
        $normalizedEssay = $totalWeight > 0 ? round(($essayEarned / $totalWeight) * 100, 2) : 0.0;
        $normalizedFinal = $totalWeight > 0 ? round((($autoEarned + $essayEarned) / $totalWeight) * 100, 2) : 0.0;

        $attempt->update([
            'auto_score' => $normalizedAuto,
            'essay_score' => $hasEssay ? $normalizedEssay : null,
            'final_score' => $hasUngradedEssay ? null : $normalizedFinal,
            'status' => $hasUngradedEssay ? 'needs_essay_grading' : 'graded',
        ]);
    }

    protected function evaluateObjectiveAnswer(ExamQuestion $question, ExamAnswer $answer): bool
    {
        if (in_array($question->type, ['multiple_choice', 'true_false'], true)) {
            $selectedIds = collect($answer->selected_option_ids ?? [])->map(fn ($id) => (int) $id)->all();
            if (count($selectedIds) !== 1) {
                return false;
            }

            $correctIds = collect($question->options_snapshot ?? [])
                ->filter(fn (array $opt): bool => (bool) ($opt['is_correct'] ?? false))
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();

            return in_array($selectedIds[0], $correctIds, true);
        }

        if ($question->type === 'short_answer') {
            $studentText = $this->normalizeText((string) ($answer->answer_text ?? ''), $question->case_sensitive);
            if ($studentText === '') {
                return false;
            }

            foreach ($question->accepted_answers_snapshot ?? [] as $accepted) {
                $normalizedAccepted = $this->normalizeText((string) $accepted, $question->case_sensitive);
                if ($normalizedAccepted !== '' && $studentText === $normalizedAccepted) {
                    return true;
                }
            }
        }

        return false;
    }

    protected function normalizeText(string $value, bool $caseSensitive): string
    {
        $collapsed = preg_replace('/\s+/', ' ', trim($value)) ?? '';

        return $caseSensitive ? $collapsed : mb_strtolower($collapsed);
    }
}
