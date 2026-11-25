<?php

namespace Database\Seeders;

use App\Models\Assignment;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\LearningMaterial;
use Illuminate\Database\Seeder;

class Class7ALearningSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $courses = ClassSubjectTeacher::with(['subject'])
            ->where('student_class_id', 1)
            ->whereIn('id', [3, 5])
            ->get();

        foreach ($courses as $course) {
            $subjectName = $course->subject?->name ?? '';

            if (str_contains($subjectName, 'IPA')) {
                $this->seedIpa($course->id);
            } elseif (str_contains($subjectName, 'Inggris')) {
                $this->seedBahasaInggris($course->id);
            }
        }
    }

    protected function seedIpa(int $courseId): void
    {
        $t1 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 1],
            [
                'title' => 'Hakikat Ilmu Sains dan Metode Ilmiah',
                'date' => now()->subWeeks(2)->toDateString(),
                'description' => 'Mempelajari cabang-cabang ilmu sains, alat laboratorium, serta langkah-langkah metode ilmiah.',
                'is_published' => true,
            ]
        );

        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t1->id, 'title' => 'Pengenalan Alat Laboratorium IPA'],
            ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-alat-lab-ipa']
        );

        Assignment::firstOrCreate(
            ['course_topic_id' => $t1->id, 'title' => 'Lembar Kerja: Langkah Metode Ilmiah'],
            [
                'instructions' => "Kerjakan tugas berikut:\n1. Sebutkan 5 urutan metode ilmiah secara berurutan.\n2. Berikan 1 contoh pengamatan sederhana di lingkungan rumah.",
                'due_date' => now()->addDays(4),
                'max_score' => 100,
                'allow_late_submission' => true,
            ]
        );

        $t2 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 2],
            [
                'title' => 'Besaran, Satuan, dan Pengukuran',
                'date' => now()->subWeek()->toDateString(),
                'description' => 'Mengenal besaran pokok, besaran turunan, satuan baku (SI), dan cara membaca jangka sorong.',
                'is_published' => true,
            ]
        );

        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t2->id, 'title' => 'Video: Cara Membaca Jangka Sorong & Mikrometer'],
            ['type' => 'link', 'link_url' => 'https://www.youtube.com/watch?v=sample-jangka-sorong']
        );
    }

    protected function seedBahasaInggris(int $courseId): void
    {
        $t1 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 1],
            [
                'title' => 'Greeting, Leave-Taking & Self Introduction',
                'date' => now()->subWeeks(2)->toDateString(),
                'description' => 'Belajar ungkapan menyapa, berpamitan, dan memperkenalkan diri dalam bahasa Inggris.',
                'is_published' => true,
            ]
        );

        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t1->id, 'title' => 'Modul Percakapan: Introducing Yourself'],
            ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-english-intro']
        );

        Assignment::firstOrCreate(
            ['course_topic_id' => $t1->id, 'title' => 'Writing: Introduce Yourself Paragraph'],
            [
                'instructions' => "Buatlah paragraf perkenalan diri dalam Bahasa Inggris minimal 5 kalimat yang memuat:\n1. Nama lengkap dan panggilan\n2. Asal sekolah dan kelas\n3. Hobi dan cita-cita",
                'due_date' => now()->addDays(3),
                'max_score' => 100,
                'allow_late_submission' => true,
            ]
        );

        $t2 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 2],
            [
                'title' => 'Simple Present Tense & Daily Routines',
                'date' => now()->subWeek()->toDateString(),
                'description' => 'Memahami penggunaan Simple Present Tense untuk menceritakan aktivitas sehari-hari.',
                'is_published' => true,
            ]
        );

        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t2->id, 'title' => 'Rangkuman Grammar: Simple Present Tense'],
            ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-simple-present']
        );
    }
}
