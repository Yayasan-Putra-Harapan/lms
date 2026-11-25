<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Assignment;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\Exam;
use App\Models\ExamQuestion;
use App\Models\LearningMaterial;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Seeder;

class CurriculumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $class7A = StudentClass::find(1) ?? StudentClass::first();
        $teacher = User::where('role', UserRole::Teacher)->first();

        if (! $class7A || ! $teacher) {
            return;
        }

        $schoolId = $class7A->school_id ?? $teacher->school_id;
        $academicYearId = $class7A->academic_year_id ?? 1;

        $subjectsData = [
            [
                'code' => 'MAT-7',
                'name' => 'Matematika',
                'topics' => [
                    ['title' => 'Bilangan Bulat & Pecahan', 'material' => 'Modul Operasi Bilangan Bulat', 'task' => 'Latihan Soal Bilangan Bulat'],
                    ['title' => 'Himpunan & Diagram Venn', 'material' => 'Slide Pengenalan Himpunan', 'task' => 'Tugas Menggambar Diagram Venn'],
                    ['title' => 'Aljabar Dasar & Persamaan Linear', 'material' => 'Ringkasan Bentuk Aljabar', 'task' => 'Penyelesaian Persamaan Linear Satu Variabel'],
                ],
            ],
            [
                'code' => 'BIN-7',
                'name' => 'Bahasa Indonesia',
                'topics' => [
                    ['title' => 'Teks Deskripsi', 'material' => 'Panduan Menulis Teks Deskripsi', 'task' => 'Menulis Teks Deskripsi Lingkungan Sekolah'],
                    ['title' => 'Teks Narasi & Cerita Fantasi', 'material' => 'Unsur Intrinsik Cerita Fantasi', 'task' => 'Analisis Unsur Cerita Pendek'],
                    ['title' => 'Teks Prosedur', 'material' => 'Struktur & Kaidah Kebahasaan Teks Prosedur', 'task' => 'Membuat Teks Prosedur Sederhana'],
                ],
            ],
            [
                'code' => 'IPS-7',
                'name' => 'Ilmu Pengetahuan Sosial (IPS)',
                'topics' => [
                    ['title' => 'Kondisi Geografis Indonesia', 'material' => 'Peta & Letak Strategis Indonesia', 'task' => 'Identifikasi Batas Wilayah Indonesia'],
                    ['title' => 'Interaksi Sosial & Lembaga Sosial', 'material' => 'Materi Syarat Interaksi Sosial', 'task' => 'Observasi Lembaga Sosial di Masyarakat'],
                    ['title' => 'Aktivitas Ekonomi Masyarakat', 'material' => 'Konsep Produksi, Distribusi, dan Konsumsi', 'task' => 'Studi Kasus Kegiatan Ekonomi Lokal'],
                ],
            ],
            [
                'code' => 'PKN-7',
                'name' => 'Pendidikan Pancasila (PPKn)',
                'topics' => [
                    ['title' => 'Sejarah Perumusan Pancasila', 'material' => 'Kronologi Sidang BPUPKI & PPKI', 'task' => 'Ringkasan Nilai-Nilai Pancasila'],
                    ['title' => 'Norma dan Keadilan', 'material' => 'Macam-Macam Norma dalam Masyarakat', 'task' => 'Contoh Penerapan Norma di Sekolah'],
                    ['title' => 'Keberagaman Suku, Agama, dan Budaya', 'material' => 'Bhinneka Tunggal Ika dalam Kehidupan', 'task' => 'Esai Sikap Toleransi di Lingkungan'],
                ],
            ],
            [
                'code' => 'INF-7',
                'name' => 'Informatika',
                'topics' => [
                    ['title' => 'Berpikir Komputasional', 'material' => 'Pengenalan Dekomposisi & Algoritma', 'task' => 'Menyusun Flowchart Aktivitas Harian'],
                    ['title' => 'Perangkat Keras & Sistem Komputer', 'material' => 'Komponen Input, Proses, dan Output', 'task' => 'Identifikasi Spesifikasi Komputer'],
                    ['title' => 'Jaringan Komputer & Keamanan Digital', 'material' => 'Etika Berinternet & Password Aman', 'task' => 'Analisis Keamanan Akun Digital'],
                ],
            ],
            [
                'code' => 'SBD-7',
                'name' => 'Seni Budaya',
                'topics' => [
                    ['title' => 'Menggambar Flora, Fauna, dan Alam Benda', 'material' => 'Teknik Arsiran & Komposisi Gambar', 'task' => 'Praktik Sketsa Alam Benda'],
                    ['title' => 'Bernyanyi Lagu Daerah', 'material' => 'Teknik Vokal & Pernapasan Diafragma', 'task' => 'Analisis Makna Lagu Daerah Nusantara'],
                    ['title' => 'Seni Tari Tradisional', 'material' => 'Unsur Gerak, Ruang, dan Waktu dalam Tari', 'task' => 'Resume Ragam Gerak Tari Tradisional'],
                ],
            ],
            [
                'code' => 'PJK-7',
                'name' => 'PJOK',
                'topics' => [
                    ['title' => 'Permainan Bola Besar', 'material' => 'Teknik Dasar Passing & Dribbling', 'task' => 'Laporan Peraturan Permainan Sepak Bola'],
                    ['title' => 'Kebugaran Jasmani', 'material' => 'Komponen Kekuatan, Kelentukan, dan Daya Tahan', 'task' => 'Jurnal Latihan Kebugaran 3 Hari'],
                    ['title' => 'Pola Hidup Sehat & Gizi Seimbang', 'material' => 'Panduan Isi Piringku & Kebersihan Diri', 'task' => 'Menyusun Menu Gizi Seimbang Harian'],
                ],
            ],
        ];

        foreach ($subjectsData as $item) {
            $subject = Subject::firstOrCreate(
                ['code' => $item['code']],
                [
                    'school_id' => $schoolId,
                    'name' => $item['name'],
                ]
            );

            $course = ClassSubjectTeacher::firstOrCreate(
                [
                    'student_class_id' => $class7A->id,
                    'subject_id' => $subject->id,
                ],
                [
                    'teacher_id' => $teacher->id,
                ]
            );

            $this->seedCourseContent($course->id, $teacher->id, $subject->name, $item['topics']);
        }
    }

    /**
     * Seed topics: Materi + Tugas 1, Materi + Tugas 2, UTS, Materi lagi + Tugas 3, UAS.
     *
     * @param  array<int, array{title: string, material: string, task: string}>  $topics
     */
    protected function seedCourseContent(int $courseId, int $teacherId, string $subjectName, array $topics): void
    {
        // Pertemuan 1: Materi + Tugas
        $t1 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 1],
            [
                'title' => $topics[0]['title'],
                'date' => now()->subWeeks(4)->toDateString(),
                'description' => "Pembahasan awal {$topics[0]['title']} pada mata pelajaran {$subjectName}.",
                'is_published' => true,
            ]
        );
        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t1->id, 'title' => $topics[0]['material']],
            ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-materi-1']
        );
        Assignment::firstOrCreate(
            ['course_topic_id' => $t1->id, 'title' => $topics[0]['task']],
            [
                'instructions' => "Kerjakan {$topics[0]['task']} sesuai materi yang telah dibagikan.",
                'due_date' => now()->addDays(5),
                'max_score' => 100,
                'allow_late_submission' => true,
            ]
        );

        // Pertemuan 2: Materi + Tugas
        $t2 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 2],
            [
                'title' => $topics[1]['title'],
                'date' => now()->subWeeks(3)->toDateString(),
                'description' => "Pendalaman materi {$topics[1]['title']} dan latihan terstruktur.",
                'is_published' => true,
            ]
        );
        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t2->id, 'title' => $topics[1]['material']],
            ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-materi-2']
        );
        Assignment::firstOrCreate(
            ['course_topic_id' => $t2->id, 'title' => $topics[1]['task']],
            [
                'instructions' => "Kumpulkan hasil {$topics[1]['task']} dalam bentuk teks atau berkas.",
                'due_date' => now()->addDays(7),
                'max_score' => 100,
                'allow_late_submission' => true,
            ]
        );

        // Pertemuan 3: UTS
        $tUts = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 3],
            [
                'title' => "Ujian Tengah Semester (UTS) - {$subjectName}",
                'date' => now()->subWeeks(2)->toDateString(),
                'description' => 'Evaluasi tengah semester mencakup materi Pertemuan 1 dan Pertemuan 2.',
                'is_published' => true,
            ]
        );
        $this->seedExam($courseId, $teacherId, $tUts->id, "UTS {$subjectName}", 'uts');

        // Pertemuan 4: Materi lagi + Tugas
        $t4 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 4],
            [
                'title' => $topics[2]['title'],
                'date' => now()->subWeek()->toDateString(),
                'description' => "Materi lanjutan setelah UTS: {$topics[2]['title']}.",
                'is_published' => true,
            ]
        );
        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t4->id, 'title' => $topics[2]['material']],
            ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-materi-3']
        );
        Assignment::firstOrCreate(
            ['course_topic_id' => $t4->id, 'title' => $topics[2]['task']],
            [
                'instructions' => "Selesaikan {$topics[2]['task']} sebagai persiapan menuju UAS.",
                'due_date' => now()->addDays(10),
                'max_score' => 100,
                'allow_late_submission' => true,
            ]
        );

        // Pertemuan 5: UAS
        $tUas = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $courseId, 'order' => 5],
            [
                'title' => "Ujian Akhir Semester (UAS) - {$subjectName}",
                'date' => now()->toDateString(),
                'description' => "Evaluasi akhir semester untuk seluruh materi {$subjectName}.",
                'is_published' => true,
            ]
        );
        $this->seedExam($courseId, $teacherId, $tUas->id, "UAS {$subjectName}", 'uas');
    }

    protected function seedExam(int $courseId, int $teacherId, int $topicId, string $title, string $category): void
    {
        $exam = Exam::firstOrCreate(
            [
                'class_subject_teacher_id' => $courseId,
                'course_topic_id' => $topicId,
                'title' => $title,
            ],
            [
                'created_by' => $teacherId,
                'category' => $category,
                'instructions' => "Kerjakan {$title} dengan jujur dan teliti sesuai waktu yang ditentukan.",
                'start_at' => now()->subDay(),
                'end_at' => now()->addDays(14),
                'duration_minutes' => 60,
                'require_token' => false,
                'shuffle_questions' => true,
                'shuffle_options' => true,
                'show_result_after_submit' => true,
                'status' => 'published',
            ]
        );

        if ($exam->questions()->count() === 0) {
            ExamQuestion::create([
                'exam_id' => $exam->id,
                'type' => 'multiple_choice',
                'question_text' => "Soal Pilihan Ganda 1 ({$title}): Manakah pernyataan yang paling tepat sesuai konsep dasar yang telah dipelajari?",
                'weight' => 50,
                'order' => 1,
                'options_snapshot' => [
                    ['label' => 'A', 'text' => 'Konsep utama dan penerapannya sesuai kaidah', 'is_correct' => true],
                    ['label' => 'B', 'text' => 'Pernyataan yang kurang tepat', 'is_correct' => false],
                    ['label' => 'C', 'text' => 'Bukan bagian dari pembahasan materi', 'is_correct' => false],
                    ['label' => 'D', 'text' => 'Semua jawaban salah', 'is_correct' => false],
                ],
            ]);

            ExamQuestion::create([
                'exam_id' => $exam->id,
                'type' => 'essay',
                'question_text' => "Soal Esai ({$title}): Jelaskan secara singkat pemahaman Anda tentang materi yang telah dipelajari beserta contoh penerapannya!",
                'rubric' => 'Menjelaskan konsep inti dengan jelas (30 poin) dan memberikan contoh penerapan yang relevan (20 poin).',
                'weight' => 50,
                'order' => 2,
            ]);
        }
    }
}
