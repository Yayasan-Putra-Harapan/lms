<?php

namespace Database\Seeders;

use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\LearningMaterial;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class LearningSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Target CST 1 (Budi Santoso - Kelas 7-A - Matematika)
        $course = ClassSubjectTeacher::with(['studentClass.students'])->find(1);

        if (! $course) {
            return;
        }

        // 1. Topic 1: Bilangan Bulat dan Pecahan
        $topic1 = CourseTopic::updateOrCreate(
            [
                'class_subject_teacher_id' => $course->id,
                'order' => 1,
            ],
            [
                'title' => 'Pertemuan 1: Konsep Bilangan Bulat dan Operasi Hitung',
                'date' => Carbon::now()->subWeeks(2)->toDateString(),
                'description' => 'Membahas sifat-sifat bilangan bulat, penjumlahan, pengurangan, perkalian, dan pembagian bilangan negatif serta positif.',
                'is_published' => true,
            ]
        );

        // Materials for Topic 1
        LearningMaterial::updateOrCreate(
            [
                'course_topic_id' => $topic1->id,
                'title' => 'Modul Ajar Bab 1: Bilangan Bulat',
            ],
            [
                'type' => 'link',
                'link_url' => 'https://drive.google.com/sample-modul-bab-1',
                'content' => 'Pelajari halaman 5-15 mengenai garis bilangan dan operasi hitung campuran sebelum mengerjakan latihan.',
            ]
        );

        LearningMaterial::updateOrCreate(
            [
                'course_topic_id' => $topic1->id,
                'title' => 'Video Referensi: Pemahaman Garis Bilangan',
            ],
            [
                'type' => 'link',
                'link_url' => 'https://www.youtube.com/watch?v=sample-bilangan-bulat',
                'content' => 'Simak video ini untuk visualisasi pergerakan bilangan bulat positif dan negatif.',
            ]
        );

        // Assignment for Topic 1
        $assignment1 = Assignment::updateOrCreate(
            [
                'course_topic_id' => $topic1->id,
                'title' => 'Latihan Soal 1: Operasi Bilangan Bulat Campuran',
            ],
            [
                'instructions' => "Kerjakan latihan soal berikut secara teliti:\n1. Hitunglah hasil dari: (-12) + 25 - (-8) = ...\n2. Sebuah kapal selam berada pada kedalaman 120 meter di bawah permukaan laut, kemudian naik 45 meter. Tentukan posisi kedalaman kapal selam sekarang!\n\nTulis jawaban di buku catatan atau ketik langsung di kolom jawaban.",
                'due_date' => Carbon::now()->addDays(5)->toDateTimeString(),
                'max_score' => 100,
                'allow_late_submission' => true,
            ]
        );

        // 2. Topic 2: Aljabar Dasar
        $topic2 = CourseTopic::updateOrCreate(
            [
                'class_subject_teacher_id' => $course->id,
                'order' => 2,
            ],
            [
                'title' => 'Pertemuan 2: Pengenalan Variabel, Koefisien, dan Konstanta Aljabar',
                'date' => Carbon::now()->subWeek(1)->toDateString(),
                'description' => 'Mengenal bentuk aljabar sederhana, suku sejenis, dan penyederhanaan bentuk aljabar linier satu variabel.',
                'is_published' => true,
            ]
        );

        LearningMaterial::updateOrCreate(
            [
                'course_topic_id' => $topic2->id,
                'title' => 'Rangkuman Rumus Dasar Aljabar',
            ],
            [
                'type' => 'link',
                'link_url' => 'https://drive.google.com/sample-rumus-aljabar',
                'content' => 'Catat konsep suku sejenis dan variabel ke dalam buku catatan masing-masing.',
            ]
        );

        // Seed Submissions for Topic 1 Assignment
        $students = $course->studentClass ? $course->studentClass->students->take(5) : collect();
        if ($students->isNotEmpty()) {
            // Student 1: Submits & already graded
            $s1 = $students->first();
            if ($s1) {
                AssignmentSubmission::updateOrCreate(
                    [
                        'assignment_id' => $assignment1->id,
                        'student_id' => $s1->id,
                    ],
                    [
                        'submitted_at' => Carbon::now()->subDays(2),
                        'status' => 'graded',
                        'score' => 95,
                        'feedback' => 'Sangat bagus! Langkah penyelesaian nomor 1 dan 2 sangat runtut dan tepat.',
                        'graded_at' => Carbon::now()->subDay(1),
                        'graded_by' => $course->teacher_id,
                        'student_notes' => 'Tugas sudah selesai pak, terima kasih.',
                    ]
                );
            }

            // Student 2: Submits & needs grading (Perlu Dinilai)
            if ($students->count() > 1) {
                $s2 = $students->get(1);
                if ($s2) {
                    AssignmentSubmission::updateOrCreate(
                        [
                            'assignment_id' => $assignment1->id,
                            'student_id' => $s2->id,
                        ],
                        [
                            'submitted_at' => Carbon::now()->subHours(5),
                            'status' => 'submitted',
                            'score' => null,
                            'feedback' => null,
                            'graded_at' => null,
                            'graded_by' => null,
                            'student_notes' => 'Jawaban: 1. (-12) + 25 - (-8) = 13 + 8 = 21. 2. Kedalaman = -120 + 45 = -75 meter (75 meter di bawah permukaan laut).',
                        ]
                    );
                }
            }

            // Student 3: Submits & needs grading (Perlu Dinilai)
            if ($students->count() > 2) {
                $s3 = $students->get(2);
                if ($s3) {
                    AssignmentSubmission::updateOrCreate(
                        [
                            'assignment_id' => $assignment1->id,
                            'student_id' => $s3->id,
                        ],
                        [
                            'submitted_at' => Carbon::now()->subHours(2),
                            'status' => 'submitted',
                            'score' => null,
                            'feedback' => null,
                            'graded_at' => null,
                            'graded_by' => null,
                            'student_notes' => 'Berikut jawaban saya pak:\n1. Hasil operasi hitung = 21\n2. Posisi sekarang = -75 meter dari permukaan laut.',
                        ]
                    );
                }
            }

            // Student 4: Submits & needs grading (Perlu Dinilai)
            if ($students->count() > 3) {
                $s4 = $students->get(3);
                if ($s4) {
                    AssignmentSubmission::updateOrCreate(
                        [
                            'assignment_id' => $assignment1->id,
                            'student_id' => $s4->id,
                        ],
                        [
                            'submitted_at' => Carbon::now()->subMinutes(45),
                            'status' => 'submitted',
                            'score' => null,
                            'feedback' => null,
                            'graded_at' => null,
                            'graded_by' => null,
                            'student_notes' => 'Mohon dikoreksi tugas matematika saya pak, terima kasih banyak.',
                        ]
                    );
                }
            }
        }
    }
}
