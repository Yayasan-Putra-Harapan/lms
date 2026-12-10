<?php

namespace Database\Seeders;

use App\Enums\AttendanceStatus;
use App\Enums\UserRole;
use App\Models\AcademicYear;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Attendance;
use App\Models\AttendanceRecord;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\Exam;
use App\Models\ExamAnswer;
use App\Models\ExamAttempt;
use App\Models\LearningMaterial;
use App\Models\Question;
use App\Models\QuestionBank;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class DevDemoDataSeeder extends Seeder
{
    /**
     * Seed comprehensive demo data for Budi (teacher) and Andi (student)
     * so all Teacher & Student views, filters, and pagination can be tested.
     */
    public function run(): void
    {
        $budi = User::where('email', 'budi.guru@putraharapan.sch.id')->first();
        $andi = User::where('email', 'andi.siswa@putraharapan.sch.id')->first();

        if (! $budi || ! $andi) {
            $this->command?->warn('Akun Budi atau Andi belum ada. Jalankan DevAccountSeeder terlebih dahulu.');

            return;
        }

        $smp = School::where('kode_unit', 'SMP')
            ->orWhere('jenjang', 'SMP')
            ->first() ?? School::find($budi->school_id);

        $activeYear = AcademicYear::where('is_aktif', true)->first();

        if (! $smp || ! $activeYear) {
            $this->command?->warn('Data sekolah SMP atau tahun ajaran aktif tidak ditemukan.');

            return;
        }

        // 1. Pastikan Kelas 7A SMP (tahun ajaran aktif) memiliki Budi sebagai Wali Kelas
        $class7A = StudentClass::where('homeroom_teacher_id', $budi->id)
            ->where('academic_year_id', $activeYear->id)
            ->first()
            ?? StudentClass::where('school_id', $smp->id)
                ->where('level', '7')
                ->where('academic_year_id', $activeYear->id)
                ->orderBy('id')
                ->first();

        if (! $class7A) {
            $class7A = StudentClass::create([
                'school_id' => $smp->id,
                'academic_year_id' => $activeYear->id,
                'name' => 'Kelas 7A - SMP Putra Harapan (2026)',
                'level' => '7',
                'homeroom_teacher_id' => $budi->id,
            ]);
        } else {
            $class7A->update([
                'homeroom_teacher_id' => $budi->id,
                'academic_year_id' => $activeYear->id,
            ]);
        }

        // 2. Daftarkan Andi + siswa SMP lainnya ke Kelas 7A (agar pagination 10/halaman terlihat)
        $smpStudents = User::where('role', UserRole::Student)
            ->where('school_id', $smp->id)
            ->orderBy('id')
            ->limit(15)
            ->pluck('id')
            ->toArray();

        if (! in_array($andi->id, $smpStudents, true)) {
            $smpStudents[] = $andi->id;
        }

        $class7A->students()->syncWithoutDetaching($smpStudents);
        $classStudents = $class7A->students()->orderBy('users.id')->get();

        // 3. Assign Mata Pelajaran ke Budi (dan guru lain bila ada agar portal Siswa kaya)
        $mathSubject = Subject::where('school_id', $smp->id)
            ->where(fn ($q) => $q->where('code', 'MAT-SMP')->orWhere('name', 'like', '%Matematika%'))
            ->first() ?? Subject::where('school_id', $smp->id)->first();

        $indoSubject = Subject::where('school_id', $smp->id)
            ->where(fn ($q) => $q->where('code', 'BIN-SMP')->orWhere('name', 'like', '%Indonesia%'))
            ->first();

        $engSubject = Subject::where('school_id', $smp->id)
            ->where(fn ($q) => $q->where('code', 'BIG-SMP')->orWhere('name', 'like', '%Inggris%'))
            ->first();

        if (! $mathSubject) {
            $this->command?->warn('Mata pelajaran SMP tidak ditemukan.');

            return;
        }

        $mathCourse = ClassSubjectTeacher::firstOrCreate(
            [
                'student_class_id' => $class7A->id,
                'subject_id' => $mathSubject->id,
            ],
            [
                'teacher_id' => $budi->id,
            ]
        );
        $mathCourse->update(['teacher_id' => $budi->id]);

        $indoCourse = null;
        if ($indoSubject && $indoSubject->id !== $mathSubject->id) {
            $indoCourse = ClassSubjectTeacher::firstOrCreate(
                [
                    'student_class_id' => $class7A->id,
                    'subject_id' => $indoSubject->id,
                ],
                [
                    'teacher_id' => $budi->id,
                ]
            );
            $indoCourse->update(['teacher_id' => $budi->id]);
        }

        if ($engSubject && $engSubject->id !== $mathSubject->id) {
            $otherTeacher = User::where('role', UserRole::Teacher)
                ->where('school_id', $smp->id)
                ->where('id', '!=', $budi->id)
                ->first() ?? $budi;

            $engCourse = ClassSubjectTeacher::firstOrCreate(
                [
                    'student_class_id' => $class7A->id,
                    'subject_id' => $engSubject->id,
                ],
                [
                    'teacher_id' => $otherTeacher->id,
                ]
            );

            $engT1 = CourseTopic::firstOrCreate(
                ['class_subject_teacher_id' => $engCourse->id, 'order' => 1],
                [
                    'title' => 'Greeting & Self Introduction',
                    'date' => now()->subDays(10)->toDateString(),
                    'description' => 'Ungkapan menyapa dan memperkenalkan diri dalam bahasa Inggris.',
                    'is_published' => true,
                ]
            );

            LearningMaterial::firstOrCreate(
                ['course_topic_id' => $engT1->id, 'title' => 'Slide Materi: Introducing Yourself'],
                ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-english-intro']
            );
        }

        // 4. Seed Topik, Materi, dan Tugas untuk Kursus Matematika Budi
        $this->seedMathCourseContent($mathCourse, $classStudents, $andi);

        if ($indoCourse) {
            $indoT1 = CourseTopic::firstOrCreate(
                ['class_subject_teacher_id' => $indoCourse->id, 'order' => 1],
                [
                    'title' => 'Memahami Teks Deskripsi',
                    'date' => now()->subDays(8)->toDateString(),
                    'description' => 'Mengidentifikasi ciri, struktur, dan kaidah kebahasaan teks deskripsi.',
                    'is_published' => true,
                ]
            );

            LearningMaterial::firstOrCreate(
                ['course_topic_id' => $indoT1->id, 'title' => 'Ringkasan Struktur Teks Deskripsi'],
                ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-teks-deskripsi']
            );
        }

        // 5. Seed Bank Soal untuk Budi (14 butir soal agar filter & pagination tampil)
        $mathBank = $this->seedQuestionBanks($budi, $smp, $mathSubject, $indoSubject);

        // 6. Seed Ujian CBT (Published Open, Closed w/ Essay Grading, Practice Graded, Draft)
        $this->seedExams($budi, $andi, $activeYear->id, $mathCourse, $mathBank, $classStudents);

        // 7. Seed Presensi Harian 14 Hari Sekolah Terakhir untuk Kelas 7A
        $this->seedAttendance($budi, $activeYear->id, $class7A, $classStudents);
    }

    protected function seedMathCourseContent(ClassSubjectTeacher $mathCourse, $classStudents, User $andi): void
    {
        $t1 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $mathCourse->id, 'order' => 1],
            [
                'title' => 'Bilangan Bulat & Operasi Hitung',
                'date' => now()->subDays(14)->toDateString(),
                'description' => 'Memahami konsep bilangan bulat positif, negatif, garis bilangan, dan operasi campuran.',
                'is_published' => true,
            ]
        );

        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t1->id, 'title' => 'Modul PDF: Bilangan Bulat & Garis Bilangan'],
            ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-bilangan-bulat']
        );

        $a1 = Assignment::firstOrCreate(
            ['course_topic_id' => $t1->id, 'title' => 'Latihan 1: Operasi Bilangan Bulat'],
            [
                'instructions' => "Selesaikan 5 soal operasi hitung bilangan bulat berikut beserta caranya:\n1. (-18) + 25 - (-6)\n2. 12 × (-4) + 30\n3. Jelaskan contoh penggunaan bilangan negatif dalam kehidupan sehari-hari.",
                'due_date' => now()->addDays(2),
                'max_score' => 100,
                'allow_late_submission' => true,
            ]
        );

        $t2 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $mathCourse->id, 'order' => 2],
            [
                'title' => 'Pecahan, Desimal, dan Persen',
                'date' => now()->subDays(7)->toDateString(),
                'description' => 'Mengubah bentuk pecahan ke desimal dan persen serta menyelesaikan soal cerita.',
                'is_published' => true,
            ]
        );

        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t2->id, 'title' => 'Video Pembahasan: Pecahan Senilai & Persentase'],
            ['type' => 'link', 'link_url' => 'https://www.youtube.com/watch?v=sample-pecahan']
        );

        $a2 = Assignment::firstOrCreate(
            ['course_topic_id' => $t2->id, 'title' => 'Tugas Mandiri: Soal Cerita Pecahan & Diskon'],
            [
                'instructions' => 'Hitunglah harga akhir barang jika harga awal Rp120.000 mendapat diskon 25% lalu ditambah pajak 10%. Tuliskan langkah perhitungannya!',
                'due_date' => now()->addDays(5),
                'max_score' => 100,
                'allow_late_submission' => true,
            ]
        );

        $t3 = CourseTopic::firstOrCreate(
            ['class_subject_teacher_id' => $mathCourse->id, 'order' => 3],
            [
                'title' => 'Pengenalan Bentuk Aljabar',
                'date' => now()->toDateString(),
                'description' => 'Mengenal suku, koefisien, variabel, konstanta, dan penjumlahan suku sejenis.',
                'is_published' => true,
            ]
        );

        LearningMaterial::firstOrCreate(
            ['course_topic_id' => $t3->id, 'title' => 'Ringkasan Materi: Unsur-unsur Aljabar'],
            ['type' => 'link', 'link_url' => 'https://drive.google.com/sample-aljabar']
        );

        // Variasi pengumpulan tugas untuk Tugas 1 (graded, submitted, not_submitted)
        foreach ($classStudents as $idx => $student) {
            if ($student->id === $andi->id) {
                AssignmentSubmission::firstOrCreate(
                    ['assignment_id' => $a1->id, 'student_id' => $andi->id],
                    [
                        'student_notes' => "1. (-18) + 25 - (-6) = 7 + 6 = 13.\n2. 12 × (-4) + 30 = -48 + 30 = -18.\n3. Contoh: suhu freezer -5°C dan kedalaman laut -50 m.",
                        'submitted_at' => now()->subDays(2),
                        'status' => 'graded',
                        'score' => 92,
                        'feedback' => 'Jawaban sangat runtut dan tepat, pertahankan!',
                        'graded_at' => now()->subDay(),
                    ]
                );

                continue;
            }

            if ($idx % 3 === 0) {
                AssignmentSubmission::firstOrCreate(
                    ['assignment_id' => $a1->id, 'student_id' => $student->id],
                    [
                        'student_notes' => 'Hasil jawaban: 1) 13, 2) -18, 3) Suhu di bawah nol derajat.',
                        'submitted_at' => now()->subDay(),
                        'status' => 'graded',
                        'score' => 85,
                        'feedback' => 'Bagus, langkah pengerjaan sudah benar.',
                        'graded_at' => now()->subHours(6),
                    ]
                );
            } elseif ($idx % 3 === 1) {
                AssignmentSubmission::firstOrCreate(
                    ['assignment_id' => $a1->id, 'student_id' => $student->id],
                    [
                        'student_notes' => 'Saya sudah mengerjakan: 1) 13, 2) -18, 3) Ketinggian di bawah permukaan laut.',
                        'submitted_at' => now()->subHours(3),
                        'status' => 'submitted',
                    ]
                );
            }
        }

        // Tugas 2: sebagian siswa mengumpulkan (status submitted), Andi belum mengumpulkan agar bisa dicoba langsung
        foreach ($classStudents->take(4) as $student) {
            if ($student->id === $andi->id) {
                continue;
            }
            AssignmentSubmission::firstOrCreate(
                ['assignment_id' => $a2->id, 'student_id' => $student->id],
                [
                    'student_notes' => 'Diskon 25% = Rp30.000 -> Rp90.000. Pajak 10% = Rp9.000 -> Total Rp99.000.',
                    'submitted_at' => now()->subHours(5),
                    'status' => 'submitted',
                ]
            );
        }
    }

    protected function seedQuestionBanks(User $budi, School $smp, Subject $mathSubject, ?Subject $indoSubject): QuestionBank
    {
        $mathBank = QuestionBank::firstOrCreate(
            [
                'teacher_id' => $budi->id,
                'subject_id' => $mathSubject->id,
                'title' => 'Bank Soal Matematika Kelas 7 - Bilangan & Aljabar (Dev)',
            ],
            [
                'school_id' => $smp->id,
                'level' => '7',
                'description' => 'Paket soal lengkap (PG, Benar/Salah, Isian Singkat, Esai) untuk uji coba fitur Bank Soal & CBT.',
            ]
        );

        if ($mathBank->questions()->doesntExist()) {
            $mcItems = [
                ['easy', 'Hasil dari (-15) + 28 - (-7) adalah...', [['20', true], ['6', false], ['-20', false], ['36', false]]],
                ['easy', 'Nilai dari 8 × (-5) + 12 adalah...', [['-28', true], ['28', false], ['-52', false], ['52', false]]],
                ['medium', 'Suhu ruang pendingin mula-mula -6°C. Setelah listrik padam suhu naik 11°C. Suhu sekarang adalah...', [['5°C', true], ['-17°C', false], ['17°C', false], ['-5°C', false]]],
                ['medium', 'Bentuk pecahan paling sederhana dari 36/48 adalah...', [['3/4', true], ['2/3', false], ['4/5', false], ['6/8', false]]],
                ['medium', 'Hasil dari 2/3 + 1/4 adalah...', [['11/12', true], ['3/7', false], ['5/12', false], ['7/12', false]]],
                ['hard', 'Dalam kompetisi matematika, jawaban benar +4, salah -2, tidak dijawab -1. Dari 20 soal, Rina benar 14, salah 4. Skor Rina adalah...', [['46', true], ['48', false], ['50', false], ['44', false]]],
                ['easy', 'Bentuk persen dari 3/5 adalah...', [['60%', true], ['35%', false], ['50%', false], ['75%', false]]],
                ['medium', 'Suku sejenis dari 4x + 7y - 2x + 5 adalah...', [['4x dan -2x', true], ['4x dan 7y', false], ['7y dan 5', false], ['-2x dan 5', false]]],
            ];

            foreach ($mcItems as [$diff, $text, $opts]) {
                $q = Question::create([
                    'question_bank_id' => $mathBank->id,
                    'type' => 'multiple_choice',
                    'difficulty' => $diff,
                    'question_text' => $text,
                    'default_weight' => $diff === 'hard' ? 3 : ($diff === 'medium' ? 2 : 1),
                ]);
                $q->options()->createMany(
                    collect($opts)->map(fn ($o, $i) => [
                        'option_text' => $o[0],
                        'is_correct' => $o[1],
                        'order' => $i + 1,
                    ])->all()
                );
            }

            $tfItems = [
                ['easy', 'Hasil perkalian dua bilangan bulat negatif selalu menghasilkan bilangan bulat positif.', true],
                ['medium', 'Nilai 0,75 lebih besar daripada 4/5.', false],
            ];
            foreach ($tfItems as [$diff, $text, $isTrue]) {
                $q = Question::create([
                    'question_bank_id' => $mathBank->id,
                    'type' => 'true_false',
                    'difficulty' => $diff,
                    'question_text' => $text,
                    'default_weight' => 1,
                ]);
                $q->options()->createMany([
                    ['option_text' => 'Benar', 'is_correct' => $isTrue, 'order' => 1],
                    ['option_text' => 'Salah', 'is_correct' => ! $isTrue, 'order' => 2],
                ]);
            }

            Question::create([
                'question_bank_id' => $mathBank->id,
                'type' => 'short_answer',
                'difficulty' => 'easy',
                'question_text' => 'Koefisien dari variabel x pada bentuk aljabar 7x - 3y + 9 adalah...',
                'accepted_answers' => ['7'],
                'case_sensitive' => false,
                'default_weight' => 2,
            ]);

            Question::create([
                'question_bank_id' => $mathBank->id,
                'type' => 'short_answer',
                'difficulty' => 'medium',
                'question_text' => 'Konstanta dari bentuk aljabar 5a + 2b - 11 adalah...',
                'accepted_answers' => ['-11'],
                'case_sensitive' => false,
                'default_weight' => 2,
            ]);

            Question::create([
                'question_bank_id' => $mathBank->id,
                'type' => 'essay',
                'difficulty' => 'medium',
                'question_text' => 'Jelaskan langkah-langkah menentukan posisi akhir kapal selam yang berada di kedalaman 120 m di bawah permukaan laut lalu naik sejauh 45 m!',
                'rubric' => 'Skor 4: Menuliskan model -120 + 45 = -75 m dan kesimpulan 75 m di bawah permukaan laut.',
                'default_weight' => 4,
            ]);

            Question::create([
                'question_bank_id' => $mathBank->id,
                'type' => 'essay',
                'difficulty' => 'hard',
                'question_text' => 'Sederhanakan bentuk aljabar 5x + 3y - 2x + 7y - 4 dan sebutkan koefisien masing-masing variabel serta konstantanya!',
                'rubric' => 'Skor 2: 3x + 10y - 4. Skor 2: Koefisien x=3, y=10, konstanta=-4.',
                'default_weight' => 4,
            ]);
        }

        if ($indoSubject) {
            $indoBank = QuestionBank::firstOrCreate(
                [
                    'teacher_id' => $budi->id,
                    'subject_id' => $indoSubject->id,
                    'title' => 'Bank Soal Bahasa Indonesia Kelas 7 - Teks Deskripsi (Dev)',
                ],
                [
                    'school_id' => $smp->id,
                    'level' => '7',
                    'description' => 'Kumpulan soal pemahaman teks deskripsi dan struktur kalimat.',
                ]
            );

            if ($indoBank->questions()->doesntExist()) {
                $q = Question::create([
                    'question_bank_id' => $indoBank->id,
                    'type' => 'multiple_choice',
                    'difficulty' => 'easy',
                    'question_text' => 'Tujuan utama teks deskripsi adalah...',
                    'default_weight' => 1,
                ]);
                $q->options()->createMany([
                    ['option_text' => 'Menggambarkan objek secara rinci seolah pembaca ikut merasakan', 'is_correct' => true, 'order' => 1],
                    ['option_text' => 'Menceritakan kronologi peristiwa sejarah', 'is_correct' => false, 'order' => 2],
                    ['option_text' => 'Memengaruhi pembaca agar membeli produk', 'is_correct' => false, 'order' => 3],
                    ['option_text' => 'Menjelaskan langkah-langkah membuat sesuatu', 'is_correct' => false, 'order' => 4],
                ]);
            }
        }

        return $mathBank;
    }

    protected function seedExams(
        User $budi,
        User $andi,
        int $activeYearId,
        ClassSubjectTeacher $mathCourse,
        QuestionBank $mathBank,
        $classStudents
    ): void {
        $bankQuestions = $mathBank->questions()->with('options')->get();

        // 1. Kuis Aktif (Published, sedang dibuka) — Andi belum mengerjakan agar bisa klik Mulai Ujian
        $quizOpen = Exam::firstOrCreate(
            [
                'class_subject_teacher_id' => $mathCourse->id,
                'title' => 'Kuis Bab 1: Bilangan Bulat (Aktif)',
            ],
            [
                'academic_year_id' => $activeYearId,
                'created_by' => $budi->id,
                'category' => 'quiz',
                'instructions' => 'Kerjakan 5 soal pilihan ganda dengan teliti. Waktu pengerjaan 30 menit.',
                'start_at' => now()->subHour(),
                'end_at' => now()->addDays(3),
                'duration_minutes' => 30,
                'require_token' => false,
                'shuffle_questions' => false,
                'shuffle_options' => false,
                'show_result_after_submit' => true,
                'status' => 'published',
            ]
        );

        if ($quizOpen->questions()->doesntExist()) {
            foreach ($bankQuestions->where('type', 'multiple_choice')->take(5)->values() as $idx => $bq) {
                $quizOpen->questions()->create([
                    'source_question_id' => $bq->id,
                    'type' => $bq->type,
                    'question_text' => $bq->question_text,
                    'options_snapshot' => $bq->options->map(fn ($o) => [
                        'id' => $o->id,
                        'option_text' => $o->option_text,
                        'is_correct' => $o->is_correct,
                        'order' => $o->order,
                    ])->values()->all(),
                    'weight' => $bq->default_weight,
                    'order' => $idx + 1,
                ]);
            }
        }

        // 2. UTS Ditutup (Simulasi Koreksi Esai untuk Budi & Riwayat untuk Siswa)
        $utsExam = Exam::firstOrCreate(
            [
                'class_subject_teacher_id' => $mathCourse->id,
                'title' => 'UTS Matematika: Bilangan & Aljabar',
            ],
            [
                'academic_year_id' => $activeYearId,
                'created_by' => $budi->id,
                'category' => 'uts',
                'instructions' => 'Kerjakan soal pilihan ganda dan esai dengan lengkap.',
                'start_at' => now()->subDays(3),
                'end_at' => now()->subDay(),
                'duration_minutes' => 90,
                'require_token' => false,
                'shuffle_questions' => false,
                'shuffle_options' => false,
                'show_result_after_submit' => true,
                'status' => 'closed',
            ]
        );

        if ($utsExam->questions()->doesntExist()) {
            $mc = $bankQuestions->firstWhere('type', 'multiple_choice');
            $essays = $bankQuestions->where('type', 'essay')->take(2)->values();

            if ($mc) {
                $utsExam->questions()->create([
                    'source_question_id' => $mc->id,
                    'type' => 'multiple_choice',
                    'question_text' => $mc->question_text,
                    'options_snapshot' => $mc->options->map(fn ($o) => [
                        'id' => $o->id,
                        'option_text' => $o->option_text,
                        'is_correct' => $o->is_correct,
                        'order' => $o->order,
                    ])->values()->all(),
                    'weight' => 2,
                    'order' => 1,
                ]);
            }

            foreach ($essays as $idx => $eq) {
                $utsExam->questions()->create([
                    'source_question_id' => $eq->id,
                    'type' => 'essay',
                    'question_text' => $eq->question_text,
                    'rubric' => $eq->rubric,
                    'weight' => 4,
                    'order' => $idx + 2,
                ]);
            }
        }

        $utsQuestions = $utsExam->questions()->orderBy('order')->get();
        $utsMc = $utsQuestions->firstWhere('type', 'multiple_choice');
        $utsEssays = $utsQuestions->where('type', 'essay')->values();

        foreach ($classStudents as $idx => $student) {
            if ($idx >= 8 && $student->id !== $andi->id) {
                continue;
            }

            $isGraded = $idx % 3 === 0 && $student->id !== $andi->id;
            $attempt = ExamAttempt::firstOrCreate(
                ['exam_id' => $utsExam->id, 'student_id' => $student->id],
                [
                    'started_at' => now()->subDays(2),
                    'expires_at' => now()->subDays(2)->addMinutes(90),
                    'submitted_at' => now()->subDays(2)->addMinutes(40),
                    'status' => $isGraded ? 'graded' : 'needs_essay_grading',
                    'auto_score' => 2.0,
                    'essay_score' => $isGraded ? 7.0 : null,
                    'final_score' => $isGraded ? 90.0 : null,
                ]
            );

            if ($attempt->answers()->doesntExist()) {
                if ($utsMc) {
                    $correctOpt = collect($utsMc->options_snapshot)->firstWhere('is_correct', true);
                    ExamAnswer::create([
                        'exam_attempt_id' => $attempt->id,
                        'exam_question_id' => $utsMc->id,
                        'selected_option_ids' => isset($correctOpt['id']) ? [$correctOpt['id']] : null,
                        'is_correct' => true,
                        'score_earned' => 2,
                    ]);
                }
                foreach ($utsEssays as $eIdx => $eQ) {
                    ExamAnswer::create([
                        'exam_attempt_id' => $attempt->id,
                        'exam_question_id' => $eQ->id,
                        'answer_text' => $eIdx === 0
                            ? 'Posisi awal -120 m, naik 45 m sehingga -120 + 45 = -75 m (75 m di bawah permukaan laut).'
                            : '5x - 2x + 3y + 7y - 4 = 3x + 10y - 4. Koefisien x=3, y=10, konstanta=-4.',
                        'score_earned' => $isGraded ? 3.5 : 0,
                        'teacher_feedback' => $isGraded ? 'Langkah penyelesaian tepat dan jelas.' : null,
                        'graded_by' => $isGraded ? $budi->id : null,
                        'graded_at' => $isGraded ? now()->subDay() : null,
                    ]);
                }
            }
        }

        // 3. Latihan Soal (Sudah Dinilai untuk Andi)
        $practiceExam = Exam::firstOrCreate(
            [
                'class_subject_teacher_id' => $mathCourse->id,
                'title' => 'Latihan Mandiri: Pecahan & Persen',
            ],
            [
                'academic_year_id' => $activeYearId,
                'created_by' => $budi->id,
                'category' => 'practice',
                'instructions' => 'Latihan soal mandiri sebelum UTS.',
                'start_at' => now()->subDays(5),
                'end_at' => now()->addDays(2),
                'duration_minutes' => 20,
                'require_token' => false,
                'shuffle_questions' => false,
                'shuffle_options' => false,
                'show_result_after_submit' => true,
                'status' => 'published',
            ]
        );

        if ($practiceExam->questions()->doesntExist()) {
            foreach ($bankQuestions->where('type', 'multiple_choice')->skip(3)->take(3)->values() as $idx => $bq) {
                $practiceExam->questions()->create([
                    'source_question_id' => $bq->id,
                    'type' => $bq->type,
                    'question_text' => $bq->question_text,
                    'options_snapshot' => $bq->options->map(fn ($o) => [
                        'id' => $o->id,
                        'option_text' => $o->option_text,
                        'is_correct' => $o->is_correct,
                        'order' => $o->order,
                    ])->values()->all(),
                    'weight' => $bq->default_weight,
                    'order' => $idx + 1,
                ]);
            }
        }

        ExamAttempt::firstOrCreate(
            ['exam_id' => $practiceExam->id, 'student_id' => $andi->id],
            [
                'started_at' => now()->subDays(4),
                'expires_at' => now()->subDays(4)->addMinutes(20),
                'submitted_at' => now()->subDays(4)->addMinutes(12),
                'status' => 'graded',
                'auto_score' => 5.0,
                'essay_score' => 0,
                'final_score' => 100.0,
            ]
        );

        // 4. UAS Draft (untuk filter status Draf di Teacher Exams)
        Exam::firstOrCreate(
            [
                'class_subject_teacher_id' => $mathCourse->id,
                'title' => 'UAS Matematika Semester Ganjil (Draf)',
            ],
            [
                'academic_year_id' => $activeYearId,
                'created_by' => $budi->id,
                'category' => 'uas',
                'instructions' => 'Ujian Akhir Semester Ganjil Matematika Kelas 7.',
                'start_at' => now()->addWeeks(2),
                'end_at' => now()->addWeeks(2)->addHours(2),
                'duration_minutes' => 120,
                'require_token' => true,
                'token' => 'UAS7A1',
                'shuffle_questions' => true,
                'shuffle_options' => true,
                'show_result_after_submit' => false,
                'status' => 'draft',
            ]
        );
    }

    protected function seedAttendance(User $budi, int $activeYearId, StudentClass $class7A, $classStudents): void
    {
        $dates = [];
        $cursor = Carbon::today();
        while (count($dates) < 14) {
            if (! $cursor->isWeekend()) {
                $dates[] = $cursor->toDateString();
            }
            $cursor->subDay();
        }
        $dates = array_reverse($dates);

        $sessionNotes = [
            'Pembelajaran kondusif, seluruh siswa mengikuti kegiatan pagi dengan tertib.',
            'Kegiatan literasi pagi dan pengecekan kerapian seragam oleh wali kelas.',
            'Upacara bendera hari Senin dan pengarahan wali kelas.',
            'Diskusi kelompok dan penguatan karakter siswa.',
            'Jumat bersih dan doa bersama sebelum jam pelajaran dimulai.',
        ];

        foreach ($dates as $dayIdx => $date) {
            $attendance = Attendance::updateOrCreate(
                [
                    'student_class_id' => $class7A->id,
                    'date' => $date,
                ],
                [
                    'academic_year_id' => $activeYearId,
                    'homeroom_teacher_id' => $budi->id,
                    'notes' => $sessionNotes[$dayIdx % count($sessionNotes)],
                ]
            );

            foreach ($classStudents as $sIdx => $student) {
                $status = AttendanceStatus::Present;
                $notes = null;

                // Buat variasi status untuk Andi & teman sekelas agar filter & pagination presensi siswa terlihat jelas
                if ($dayIdx === 2 && ($sIdx % 4 === 0)) {
                    $status = AttendanceStatus::Sick;
                    $notes = 'Surat izin sakit dari orang tua';
                } elseif ($dayIdx === 6 && ($sIdx % 3 === 0)) {
                    $status = AttendanceStatus::Permit;
                    $notes = 'Izin mengikuti lomba / keperluan keluarga';
                } elseif ($dayIdx === 10 && ($sIdx % 5 === 0)) {
                    $status = AttendanceStatus::Absent;
                    $notes = 'Belum ada konfirmasi kehadiran';
                }

                AttendanceRecord::updateOrCreate(
                    [
                        'attendance_id' => $attendance->id,
                        'student_id' => $student->id,
                    ],
                    [
                        'status' => $status->value,
                        'notes' => $notes,
                    ]
                );
            }
        }
    }
}
