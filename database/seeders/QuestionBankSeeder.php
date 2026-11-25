<?php

namespace Database\Seeders;

use App\Models\ClassSubjectTeacher;
use App\Models\Question;
use App\Models\QuestionBank;
use Illuminate\Database\Seeder;

class QuestionBankSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $course = ClassSubjectTeacher::with(['teacher', 'subject', 'studentClass'])->find(1);

        if (! $course || ! $course->teacher || ! $course->subject || ! $course->studentClass) {
            return;
        }

        // Bank Soal 1: Bilangan Bulat & Pecahan
        $bank1 = QuestionBank::firstOrCreate(
            [
                'teacher_id' => $course->teacher_id,
                'subject_id' => $course->subject_id,
                'title' => 'Bank Soal Bab 1: Bilangan Bulat & Pecahan',
            ],
            [
                'school_id' => $course->studentClass->school_id,
                'level' => $course->studentClass->level ?? '7',
                'description' => 'Kumpulan soal latihan, kuis, dan evaluasi materi Bilangan Bulat dan Pecahan Kelas 7.',
            ]
        );

        $this->seedBank1Questions($bank1);

        // Bank Soal 2: Aljabar Dasar
        $bank2 = QuestionBank::firstOrCreate(
            [
                'teacher_id' => $course->teacher_id,
                'subject_id' => $course->subject_id,
                'title' => 'Bank Soal Bab 2: Aljabar Dasar',
            ],
            [
                'school_id' => $course->studentClass->school_id,
                'level' => $course->studentClass->level ?? '7',
                'description' => 'Kumpulan soal pengenalan variabel, koefisien, konstanta, dan operasi bentuk aljabar.',
            ]
        );

        $this->seedBank2Questions($bank2);
    }

    protected function seedBank1Questions(QuestionBank $bank): void
    {
        if ($bank->questions()->exists()) {
            return;
        }

        // 1. Pilihan Ganda (Mudah)
        $q1 = Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'multiple_choice',
            'difficulty' => 'easy',
            'question_text' => 'Hasil dari (-15) + 28 - (-7) adalah...',
            'default_weight' => 1,
        ]);
        $q1->options()->createMany([
            ['option_text' => '20', 'is_correct' => true, 'order' => 1],
            ['option_text' => '6', 'is_correct' => false, 'order' => 2],
            ['option_text' => '-20', 'is_correct' => false, 'order' => 3],
            ['option_text' => '36', 'is_correct' => false, 'order' => 4],
        ]);

        // 2. Pilihan Ganda (Sedang)
        $q2 = Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'multiple_choice',
            'difficulty' => 'medium',
            'question_text' => "Suhu di dalam lemari pendingin mula-mula -4°C.\nSetelah listrik padam selama 2 jam, suhunya naik 9°C.\nSuhu di dalam lemari pendingin sekarang adalah...",
            'default_weight' => 2,
        ]);
        $q2->options()->createMany([
            ['option_text' => '5°C', 'is_correct' => true, 'order' => 1],
            ['option_text' => '-13°C', 'is_correct' => false, 'order' => 2],
            ['option_text' => '13°C', 'is_correct' => false, 'order' => 3],
            ['option_text' => '-5°C', 'is_correct' => false, 'order' => 4],
        ]);

        // 3. Benar / Salah (Mudah)
        $q3 = Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'true_false',
            'difficulty' => 'easy',
            'question_text' => 'Hasil perkalian dua bilangan bulat negatif selalu menghasilkan bilangan bulat positif.',
            'default_weight' => 1,
        ]);
        $q3->options()->createMany([
            ['option_text' => 'Benar', 'is_correct' => true, 'order' => 1],
            ['option_text' => 'Salah', 'is_correct' => false, 'order' => 2],
        ]);

        // 4. Isian Singkat (Sedang)
        Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'short_answer',
            'difficulty' => 'medium',
            'question_text' => 'Sebuah kapal selam berada pada kedalaman 120 meter di bawah permukaan laut, kemudian naik 45 meter. Berapa meter kedalaman kapal selam sekarang di bawah permukaan laut?',
            'default_weight' => 2,
            'accepted_answers' => ['75', '75 meter', '-75'],
            'case_sensitive' => false,
        ]);

        // 5. Esai (Sulit)
        Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'essay',
            'difficulty' => 'hard',
            'question_text' => "Ibu membeli 3/4 kg gula pasir dan 1/2 kg tepung terigu.\n1. Berapa kg total berat belanjaan Ibu?\n2. Jika 1/4 kg gula digunakan untuk membuat kue, berapa sisa gula Ibu?",
            'default_weight' => 5,
            'rubric' => 'Skor 3 jika langkah penjumlahan pecahan tepat (1 1/4 kg). Skor 2 jika pengurangan sisa gula tepat (1/2 kg).',
        ]);
    }

    protected function seedBank2Questions(QuestionBank $bank): void
    {
        if ($bank->questions()->exists()) {
            return;
        }

        // 1. Pilihan Ganda (Mudah)
        $q1 = Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'multiple_choice',
            'difficulty' => 'easy',
            'question_text' => 'Pada bentuk aljabar 5x - 3y + 7, koefisien dari variabel y adalah...',
            'default_weight' => 1,
        ]);
        $q1->options()->createMany([
            ['option_text' => '-3', 'is_correct' => true, 'order' => 1],
            ['option_text' => '3', 'is_correct' => false, 'order' => 2],
            ['option_text' => '5', 'is_correct' => false, 'order' => 3],
            ['option_text' => '7', 'is_correct' => false, 'order' => 4],
        ]);

        // 2. Benar / Salah (Mudah)
        $q2 = Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'true_false',
            'difficulty' => 'easy',
            'question_text' => 'Suku 4x dan 4x² merupakan suku sejenis.',
            'default_weight' => 1,
        ]);
        $q2->options()->createMany([
            ['option_text' => 'Benar', 'is_correct' => false, 'order' => 1],
            ['option_text' => 'Salah', 'is_correct' => true, 'order' => 2],
        ]);

        // 3. Isian Singkat (Sedang)
        Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'short_answer',
            'difficulty' => 'medium',
            'question_text' => 'Bentuk sederhana dari 3a + 5b - a + 2b adalah...',
            'default_weight' => 2,
            'accepted_answers' => ['2a + 7b', '2a+7b'],
            'case_sensitive' => false,
        ]);

        // 4. Esai (Sulit)
        Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'essay',
            'difficulty' => 'hard',
            'question_text' => 'Harga 2 buku tulis dan 3 pensil adalah Rp18.000. Tuliskan model matematika dalam bentuk aljabar dan tentukan variabelnya!',
            'default_weight' => 5,
            'rubric' => 'Skor 2 untuk pemisalan variabel x dan y. Skor 3 untuk persamaan 2x + 3y = 18000.',
        ]);
    }
}
