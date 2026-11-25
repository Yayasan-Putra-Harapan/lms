<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\ClassSubjectTeacher;
use App\Models\Exam;
use App\Models\ExamAnswer;
use App\Models\ExamAttempt;
use Illuminate\Database\Seeder;

class ExamEssayGradingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $course = ClassSubjectTeacher::with(['studentClass.students'])->find(1);

        if (! $course || ! $course->studentClass) {
            return;
        }

        $students = $course->studentClass->students;
        if ($students->isEmpty()) {
            return;
        }

        $activeYearId = AcademicYear::where('is_aktif', true)->value('id');

        $exam = Exam::firstOrCreate(
            [
                'class_subject_teacher_id' => $course->id,
                'title' => 'UTS Matematika (Simulasi Koreksi Esai)',
            ],
            [
                'academic_year_id' => $activeYearId,
                'created_by' => $course->teacher_id,
                'category' => 'uts',
                'instructions' => 'Kerjakan seluruh soal pilihan ganda dan uraian dengan teliti.',
                'start_at' => now()->subDays(1),
                'end_at' => now()->subHours(2),
                'duration_minutes' => 90,
                'require_token' => false,
                'shuffle_questions' => false,
                'shuffle_options' => false,
                'show_result_after_submit' => true,
                'status' => 'closed',
            ]
        );

        if ($exam->questions()->doesntExist()) {
            $exam->questions()->create([
                'type' => 'multiple_choice',
                'question_text' => 'Hasil dari (-12) + 25 - (-8) adalah...',
                'options_snapshot' => [
                    ['id' => 1, 'option_text' => '21', 'is_correct' => true, 'order' => 1],
                    ['id' => 2, 'option_text' => '5', 'is_correct' => false, 'order' => 2],
                    ['id' => 3, 'option_text' => '-21', 'is_correct' => false, 'order' => 3],
                    ['id' => 4, 'option_text' => '13', 'is_correct' => false, 'order' => 4],
                ],
                'weight' => 2,
                'order' => 1,
            ]);

            $exam->questions()->create([
                'type' => 'essay',
                'question_text' => 'Jelaskan langkah-langkah menentukan posisi akhir kapal selam yang berada di kedalaman 120 m di bawah permukaan laut lalu naik sejauh 45 m!',
                'rubric' => 'Skor 4: Menuliskan model -120 + 45 = -75 m dan kesimpulan 75 m di bawah permukaan laut.',
                'weight' => 4,
                'order' => 2,
            ]);

            $exam->questions()->create([
                'type' => 'essay',
                'question_text' => 'Sederhanakan bentuk aljabar 5x + 3y - 2x + 7y - 4 dan sebutkan konstanta serta koefisien masing-masing variabel!',
                'rubric' => 'Skor 2: Hasil sederhana 3x + 10y - 4. Skor 2: Koefisien x=3, y=10, konstanta=-4.',
                'weight' => 4,
                'order' => 3,
            ]);
        }

        $questions = $exam->questions()->orderBy('order')->get();
        $mcQuestion = $questions->firstWhere('type', 'multiple_choice');
        $essayQuestions = $questions->where('type', 'essay')->values();

        $sampleAnswers1 = [
            'Posisi awal -120 m, naik berarti ditambah 45 m, sehingga -120 + 45 = -75 m (75 meter di bawah permukaan laut).',
            'Kedalaman awal 120 m (-120), kemudian naik 45 m (+45). Jadi -120 + 45 = -75 meter.',
            '120 - 45 = 75 meter di bawah permukaan laut.',
            'Posisi kapal selam sekarang adalah -75 m.',
        ];

        $sampleAnswers2 = [
            '5x - 2x + 3y + 7y - 4 = 3x + 10y - 4. Koefisien x adalah 3, koefisien y adalah 10, dan konstantanya -4.',
            'Hasilnya 3x + 10y - 4. Koefisien x = 3, y = 10, konstanta = -4.',
            '3x + 10y - 4.',
            '5x - 2x = 3x, 3y + 7y = 10y, konstanta -4.',
        ];

        foreach ($students as $idx => $student) {
            $attempt = ExamAttempt::updateOrCreate(
                [
                    'exam_id' => $exam->id,
                    'student_id' => $student->id,
                ],
                [
                    'started_at' => now()->subHours(4),
                    'expires_at' => now()->subHours(2)->subMinutes(30),
                    'submitted_at' => now()->subHours(3)->addMinutes($idx * 2),
                    'status' => 'needs_essay_grading',
                    'auto_score' => 20.0,
                    'essay_score' => null,
                    'final_score' => null,
                    'question_order' => $questions->pluck('id')->all(),
                ]
            );

            if ($mcQuestion) {
                ExamAnswer::updateOrCreate(
                    [
                        'exam_attempt_id' => $attempt->id,
                        'exam_question_id' => $mcQuestion->id,
                    ],
                    [
                        'selected_option_ids' => [1],
                        'is_correct' => true,
                        'score_earned' => 2,
                    ]
                );
            }

            foreach ($essayQuestions as $eIdx => $eq) {
                $text = $eIdx === 0
                    ? $sampleAnswers1[$idx % count($sampleAnswers1)]
                    : $sampleAnswers2[$idx % count($sampleAnswers2)];

                ExamAnswer::updateOrCreate(
                    [
                        'exam_attempt_id' => $attempt->id,
                        'exam_question_id' => $eq->id,
                    ],
                    [
                        'answer_text' => $text,
                        'score_earned' => 0,
                        'teacher_feedback' => null,
                        'graded_by' => null,
                        'graded_at' => null,
                    ]
                );
            }
        }
    }
}
