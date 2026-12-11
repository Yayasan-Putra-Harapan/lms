<?php

namespace Tests\Feature;

use App\Models\ClassSubjectTeacher;
use App\Models\Exam;
use App\Models\ExamAnswer;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\QuestionBank;
use App\Models\User;
use App\Services\QuestionImportService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\MocksMdmMasterData;
use Tests\TestCase;
use ZipArchive;

class TeacherQuestionBankAndExamTest extends TestCase
{
    use MocksMdmMasterData;
    use RefreshDatabase;

    protected User $teacher;

    protected User $otherTeacher;

    protected User $student;

    protected int $subjectId = 10;

    protected ClassSubjectTeacher $course;

    protected function setUp(): void
    {
        parent::setUp();
        $this->mockMdmMasterData();

        $this->teacher = User::factory()->create([
            'name' => 'Budi Santoso, S.Pd',
            'email' => 'guru.mtk@putraharapan.sch.id',
            'role' => 'teacher',
            'school_id' => 2,
            'mdm_karyawan_id' => 100,
        ]);

        $this->otherTeacher = User::factory()->create([
            'name' => 'Siti Aminah, S.Pd',
            'email' => 'guru.lain@putraharapan.sch.id',
            'role' => 'teacher',
            'school_id' => 1,
            'mdm_karyawan_id' => 101,
        ]);

        $this->student = User::factory()->create([
            'name' => 'Andi Pratama',
            'email' => 'siswa.7a@putraharapan.sch.id',
            'role' => 'student',
            'identifier' => 'NIS1001',
            'school_id' => 2,
            'mdm_siswa_id' => 200,
        ]);

        $this->course = ClassSubjectTeacher::create([
            'student_class_id' => 300,
            'subject_id' => $this->subjectId,
            'teacher_id' => 100,
        ]);
    }

    public function test_teacher_can_manage_question_bank_and_all_four_question_types(): void
    {
        Storage::fake('public');

        // 1. Create Question Bank
        $response = $this->actingAs($this->teacher)->post(route('teacher.question-bank.store'), [
            'title' => 'Bank Soal Aljabar',
            'subject_id' => $this->subjectId,
            'level' => '7',
            'description' => 'Kumpulan soal aljabar',
        ]);

        $bank = QuestionBank::first();
        $this->assertNotNull($bank);
        $response->assertRedirect(route('teacher.question-bank.show', $bank->id));

        // 2. Authorization check for another teacher
        $this->actingAs($this->otherTeacher)
            ->get(route('teacher.question-bank.show', $bank->id))
            ->assertStatus(403);

        // 3. Create Multiple Choice with Image
        $this->actingAs($this->teacher)->post(route('teacher.question-bank.questions.store', $bank->id), [
            'type' => 'multiple_choice',
            'difficulty' => 'easy',
            'question_text' => 'Berapa hasil 2 + 3?',
            'default_weight' => 1,
            'media' => UploadedFile::fake()->image('soal.png'),
            'options' => [
                ['option_text' => '5', 'is_correct' => true],
                ['option_text' => '6', 'is_correct' => false],
                ['option_text' => '7', 'is_correct' => false],
                ['option_text' => '8', 'is_correct' => false],
            ],
        ])->assertSessionHas('success');

        // 4. Create True / False
        $this->actingAs($this->teacher)->post(route('teacher.question-bank.questions.store', $bank->id), [
            'type' => 'true_false',
            'difficulty' => 'easy',
            'question_text' => 'Angka 2 adalah bilangan prima.',
            'default_weight' => 1,
            'true_false_answer' => 'true',
        ])->assertSessionHas('success');

        // 5. Create Short Answer
        $this->actingAs($this->teacher)->post(route('teacher.question-bank.questions.store', $bank->id), [
            'type' => 'short_answer',
            'difficulty' => 'medium',
            'question_text' => 'Ibukota Indonesia adalah?',
            'default_weight' => 2,
            'accepted_answers' => ['Jakarta', 'DKI Jakarta'],
            'case_sensitive' => false,
        ])->assertSessionHas('success');

        // 6. Create Essay
        $this->actingAs($this->teacher)->post(route('teacher.question-bank.questions.store', $bank->id), [
            'type' => 'essay',
            'difficulty' => 'hard',
            'question_text' => 'Jelaskan sifat komutatif penjumlahan.',
            'default_weight' => 5,
            'rubric' => 'Berikan contoh a + b = b + a',
        ])->assertSessionHas('success');

        $this->assertDatabaseCount('questions', 4);

        // 7. Preview Question (owner allowed, other teacher forbidden)
        $firstQuestion = Question::firstOrFail();
        $this->actingAs($this->teacher)
            ->get(route('teacher.question-bank.questions.preview', $firstQuestion->id))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Teacher/QuestionBank/Preview')->has('question'));

        $this->actingAs($this->otherTeacher)
            ->get(route('teacher.question-bank.questions.preview', $firstQuestion->id))
            ->assertStatus(403);
    }

    public function test_teacher_can_download_template_and_import_csv_and_xlsx_questions(): void
    {
        $bank = QuestionBank::create([
            'teacher_id' => $this->teacher->mdmTeacherId(),
            'subject_id' => $this->subjectId,
            'school_id' => 2,
            'level' => '7',
            'title' => 'Bank Impor',
        ]);

        // 1. Download Excel (.xlsx) template
        $tplResponse = $this->actingAs($this->teacher)
            ->get(route('teacher.question-bank.template'));
        $tplResponse->assertStatus(200);
        $this->assertStringContainsString('template_impor_bank_soal.xlsx', (string) $tplResponse->headers->get('content-disposition'));

        // Re-import the generated .xlsx template directly to verify Indonesian headers & rows work end-to-end
        $generatedXlsxPath = app(QuestionImportService::class)->generateXlsxTemplate();
        $tplUpload = new UploadedFile($generatedXlsxPath, 'template_impor_bank_soal.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true);

        $this->actingAs($this->teacher)->post(route('teacher.question-bank.import', $bank->id), [
            'file' => $tplUpload,
        ])->assertSessionHas('success');

        @unlink($generatedXlsxPath);
        $this->assertEquals(4, $bank->questions()->count());

        // 2. Import CSV with Indonesian values (semicolon delimiter like Indonesian Excel)
        $csvContent = implode("\n", [
            'Tipe Soal;Tingkat Kesulitan;Pertanyaan;Bobot Nilai;Opsi A;Opsi B;Opsi C;Opsi D;Opsi E;Kunci Jawaban;Pedoman Penskoran / Rubrik',
            'pilihan_ganda;mudah;3 x 3 = ...;1;6;9;12;15;;B;',
            'benar_salah;mudah;10 > 20;1;Benar;Salah;;;;Salah;',
            'isian_singkat;sedang;Presiden pertama RI?;2;;;;;;Ir. Soekarno|Soekarno;',
            'esai;sulit;Jelaskan fotosintesis;5;;;;;;;Skor penuh jika lengkap',
        ]);
        $csvFile = UploadedFile::fake()->createWithContent('soal.csv', $csvContent);

        $this->actingAs($this->teacher)->post(route('teacher.question-bank.import', $bank->id), [
            'file' => $csvFile,
        ])->assertSessionHas('success');

        $this->assertEquals(8, $bank->questions()->count());

        // 3. Import XLSX natively
        $xlsxPath = sys_get_temp_dir().'/test_import_'.uniqid().'.xlsx';
        $zip = new ZipArchive;
        $zip->open($xlsxPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>');
        $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>type</t></is></c><c r="B1" t="inlineStr"><is><t>difficulty</t></is></c><c r="C1" t="inlineStr"><is><t>question_text</t></is></c><c r="D1"><v>1</v></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>short_answer</t></is></c><c r="B2" t="inlineStr"><is><t>easy</t></is></c><c r="C2" t="inlineStr"><is><t>2 + 2 = ?</t></is></c><c r="D2"><v>1</v></c><c r="J2" t="inlineStr"><is><t>4|empat</t></is></c></row></sheetData></worksheet>');
        $zip->close();

        $xlsxFile = new UploadedFile($xlsxPath, 'soal.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true);

        $this->actingAs($this->teacher)->post(route('teacher.question-bank.import', $bank->id), [
            'file' => $xlsxFile,
        ])->assertSessionHas('success');

        @unlink($xlsxPath);

        $this->assertEquals(9, $bank->questions()->count());
    }

    public function test_exam_snapshot_auto_grading_and_teacher_essay_grading_flow(): void
    {
        $bank = QuestionBank::create([
            'teacher_id' => $this->teacher->mdmTeacherId(),
            'subject_id' => $this->subjectId,
            'school_id' => 2,
            'level' => '7',
            'title' => 'Bank UTS',
        ]);

        // Create 1 MC (weight 1), 1 Short Answer (weight 1), 1 Essay (weight 2) => total weight 4
        $mc = Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'multiple_choice',
            'difficulty' => 'easy',
            'question_text' => '1 + 1 = ?',
            'default_weight' => 1,
        ]);
        $mcRightOpt = $mc->options()->create(['option_text' => '2', 'is_correct' => true, 'order' => 1]);
        $mc->options()->create(['option_text' => '3', 'is_correct' => false, 'order' => 2]);

        $sa = Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'short_answer',
            'difficulty' => 'medium',
            'question_text' => 'Warna bendera Indonesia bagian atas?',
            'default_weight' => 1,
            'accepted_answers' => ['Merah'],
            'case_sensitive' => false,
        ]);

        $essay = Question::create([
            'question_bank_id' => $bank->id,
            'type' => 'essay',
            'difficulty' => 'hard',
            'question_text' => 'Jelaskan makna kemerdekaan!',
            'default_weight' => 2,
            'rubric' => 'Sebutkan bebas dari penjajahan',
        ]);

        // 1. Create Exam with token required
        $this->actingAs($this->teacher)->post(route('teacher.exams.store'), [
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'UTS Matematika',
            'category' => 'uts',
            'start_at' => now()->subHour()->format('Y-m-d\TH:i'),
            'end_at' => now()->addHours(2)->format('Y-m-d\TH:i'),
            'duration_minutes' => 60,
            'require_token' => true,
            'shuffle_questions' => false,
            'shuffle_options' => false,
            'show_result_after_submit' => true,
        ]);

        $exam = Exam::firstOrFail();

        // Cannot publish with 0 questions
        $this->actingAs($this->teacher)->put(route('teacher.exams.update', $exam->id), [
            'title' => $exam->title,
            'category' => 'uts',
            'start_at' => $exam->start_at->format('Y-m-d\TH:i'),
            'end_at' => $exam->end_at->format('Y-m-d\TH:i'),
            'duration_minutes' => 60,
            'require_token' => true,
            'status' => 'published',
        ])->assertSessionHas('error');

        // 2. Attach questions manually + test snapshot isolation
        $this->actingAs($this->teacher)->post(route('teacher.exams.questions.attach', $exam->id), [
            'question_ids' => [$mc->id, $sa->id, $essay->id],
        ])->assertSessionHas('success');

        // Mutate original question in bank — exam snapshot must stay unchanged
        $mc->update(['question_text' => '1 + 100 = ?']);
        $this->assertDatabaseHas('exam_questions', [
            'exam_id' => $exam->id,
            'source_question_id' => $mc->id,
            'question_text' => '1 + 1 = ?',
        ]);

        // Publish exam
        $this->actingAs($this->teacher)->put(route('teacher.exams.update', $exam->id), [
            'title' => $exam->title,
            'category' => 'uts',
            'start_at' => $exam->start_at->format('Y-m-d\TH:i'),
            'end_at' => $exam->end_at->format('Y-m-d\TH:i'),
            'duration_minutes' => 60,
            'require_token' => true,
            'status' => 'published',
        ])->assertSessionHas('success');

        $exam->refresh();

        // 3. Student attempts exam — invalid token rejected
        $this->actingAs($this->student)->post(route('student.cbt.start', $exam->id), [
            'token' => 'WRONG1',
        ])->assertSessionHasErrors('token');

        // Valid token accepted
        $this->actingAs($this->student)->post(route('student.cbt.start', $exam->id), [
            'token' => $exam->token,
        ])->assertRedirect(route('student.cbt.attempt', $exam->id));

        $attempt = ExamAttempt::where('exam_id', $exam->id)->where('student_id', $this->student->mdmStudentId())->firstOrFail();
        $eqMc = $exam->questions()->where('type', 'multiple_choice')->firstOrFail();
        $eqSa = $exam->questions()->where('type', 'short_answer')->firstOrFail();
        $eqEssay = $exam->questions()->where('type', 'essay')->firstOrFail();

        // Student submits answers (MC right, SA right with lowercase & extra spaces, Essay filled)
        $this->actingAs($this->student)->post(route('student.cbt.submit', $exam->id), [
            'answers' => [
                $eqMc->id => ['selected_option_ids' => [$mcRightOpt->id]],
                $eqSa->id => ['answer_text' => '  merah  '],
                $eqEssay->id => ['answer_text' => 'Bebas dari penjajahan bangsa lain.'],
            ],
        ])->assertRedirect(route('student.cbt.index'));

        $attempt->refresh();
        $this->assertSame('needs_essay_grading', $attempt->status);
        $this->assertEquals(50.0, $attempt->auto_score); // (1+1) / 4 * 100 = 50.0

        // 4. Teacher grades essay (gives 2 out of 2) => final score becomes (1+1+2)/4 * 100 = 100.0
        $essayAnswer = ExamAnswer::where('exam_attempt_id', $attempt->id)
            ->where('exam_question_id', $eqEssay->id)
            ->firstOrFail();

        $this->actingAs($this->teacher)->post(route('teacher.essay-grading.grade', $attempt->id), [
            'scores' => [
                [
                    'answer_id' => $essayAnswer->id,
                    'score_earned' => 2,
                    'teacher_feedback' => 'Tepat sekali!',
                ],
            ],
        ])->assertSessionHas('success');

        $attempt->refresh();
        $this->assertSame('graded', $attempt->status);
        $this->assertEquals(100.0, $attempt->final_score);

        // 5. Reject essay score exceeding max weight
        $this->actingAs($this->teacher)->post(route('teacher.essay-grading.grade', $attempt->id), [
            'scores' => [
                [
                    'answer_id' => $essayAnswer->id,
                    'score_earned' => 99,
                    'teacher_feedback' => 'Over limit',
                ],
            ],
        ])->assertSessionHasErrors('scores');

        // 6. Verify Essay Grading Show page, attempt_id focus, and authorization
        $this->actingAs($this->teacher)
            ->get(route('teacher.essay-grading.show', ['exam' => $exam->id, 'attempt_id' => $attempt->id]))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Teacher/EssayGrading/Show')
                ->has('attempts', 1)
                ->where('initialAttemptId', $attempt->id)
            );

        $this->actingAs($this->otherTeacher)
            ->get(route('teacher.essay-grading.show', $exam->id))
            ->assertStatus(403);
    }

    public function test_teacher_can_update_delete_question_and_question_bank_with_media_cleanup(): void
    {
        Storage::fake('public');

        $bank = QuestionBank::create([
            'teacher_id' => $this->teacher->mdmTeacherId(),
            'subject_id' => $this->subjectId,
            'school_id' => 2,
            'level' => '7',
            'title' => 'Bank Lama',
        ]);

        // Index & Update Bank
        $this->actingAs($this->teacher)
            ->get(route('teacher.question-bank.index'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Teacher/QuestionBank/Index')->has('banks', 1));

        $this->actingAs($this->teacher)->put(route('teacher.question-bank.update', $bank->id), [
            'title' => 'Bank Revisi',
            'subject_id' => $this->subjectId,
            'level' => '8',
            'description' => 'Deskripsi baru',
        ])->assertSessionHas('success');

        $this->assertDatabaseHas('question_banks', ['id' => $bank->id, 'title' => 'Bank Revisi', 'level' => '8']);

        // Store question with media, update via _method=PUT replacing media, then delete
        $this->actingAs($this->teacher)->post(route('teacher.question-bank.questions.store', $bank->id), [
            'type' => 'multiple_choice',
            'difficulty' => 'easy',
            'question_text' => 'Soal awal',
            'default_weight' => 1,
            'media' => UploadedFile::fake()->image('old.png'),
            'options' => [
                ['option_text' => 'A', 'is_correct' => true],
                ['option_text' => 'B', 'is_correct' => false],
            ],
        ])->assertSessionHas('success');

        $question = Question::firstOrFail();
        $oldMedia = $question->media_path;
        Storage::disk('public')->assertExists($oldMedia);

        $this->actingAs($this->teacher)->post(route('teacher.question-bank.questions.update', $question->id), [
            '_method' => 'PUT',
            'type' => 'multiple_choice',
            'difficulty' => 'hard',
            'question_text' => 'Soal revisi',
            'default_weight' => 3,
            'media' => UploadedFile::fake()->image('new.png'),
            'options' => [
                ['option_text' => 'A Revisi', 'is_correct' => false],
                ['option_text' => 'B Revisi', 'is_correct' => true],
            ],
        ])->assertSessionHas('success');

        $question->refresh();
        $newMedia = $question->media_path;
        $this->assertSame('Soal revisi', $question->question_text);
        Storage::disk('public')->assertMissing($oldMedia);
        Storage::disk('public')->assertExists($newMedia);

        // Delete question cleans up media
        $this->actingAs($this->teacher)
            ->delete(route('teacher.question-bank.questions.destroy', $question->id))
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('questions', ['id' => $question->id]);
        Storage::disk('public')->assertMissing($newMedia);

        // Delete Question Bank
        $this->actingAs($this->otherTeacher)->delete(route('teacher.question-bank.destroy', $bank->id))->assertStatus(403);
        $this->actingAs($this->teacher)->delete(route('teacher.question-bank.destroy', $bank->id))
            ->assertRedirect(route('teacher.question-bank.index'));
        $this->assertDatabaseMissing('question_banks', ['id' => $bank->id]);
    }

    public function test_exam_random_draw_detach_token_regeneration_and_delete(): void
    {
        $bank = QuestionBank::create([
            'teacher_id' => $this->teacher->mdmTeacherId(),
            'subject_id' => $this->subjectId,
            'school_id' => 2,
            'level' => '7',
            'title' => 'Bank Acak',
        ]);

        // Seed 2 easy, 2 medium, 1 hard
        foreach (['easy', 'easy', 'medium', 'medium', 'hard'] as $idx => $diff) {
            $q = Question::create([
                'question_bank_id' => $bank->id,
                'type' => 'true_false',
                'difficulty' => $diff,
                'question_text' => "Soal {$diff} #{$idx}",
                'default_weight' => 1,
            ]);
            $q->options()->createMany([
                ['option_text' => 'Benar', 'is_correct' => true, 'order' => 1],
                ['option_text' => 'Salah', 'is_correct' => false, 'order' => 2],
            ]);
        }

        $exam = Exam::create([
            'class_subject_teacher_id' => $this->course->id,
            'created_by' => $this->teacher->mdmTeacherId(),
            'title' => 'Kuis Acak',
            'category' => 'quiz',
            'start_at' => now()->subHour(),
            'end_at' => now()->addHours(2),
            'duration_minutes' => 30,
            'require_token' => true,
            'token' => 'OLD123',
            'status' => 'draft',
        ]);

        // Index & Show views + 403 isolation
        $this->actingAs($this->teacher)
            ->get(route('teacher.exams.index'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Teacher/Exams/Index')->has('exams', 1));

        $this->actingAs($this->teacher)
            ->get(route('teacher.exams.show', $exam->id))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Teacher/Exams/Show'));

        $this->actingAs($this->otherTeacher)
            ->get(route('teacher.exams.show', $exam->id))
            ->assertStatus(403);

        // Draw random: 1 easy + 1 medium + 1 hard = 3 questions
        $this->actingAs($this->teacher)->post(route('teacher.exams.questions.random', $exam->id), [
            'question_bank_id' => $bank->id,
            'easy_count' => 1,
            'medium_count' => 1,
            'hard_count' => 1,
        ])->assertSessionHas('success');

        $this->assertEquals(3, $exam->questions()->count());

        // Detach 1 question from exam — original question in bank stays intact
        $eq = $exam->questions()->firstOrFail();
        $this->actingAs($this->teacher)
            ->delete(route('teacher.exams.questions.detach', $eq->id))
            ->assertSessionHas('success');
        $this->assertEquals(2, $exam->questions()->count());
        $this->assertEquals(5, $bank->questions()->count());

        // Regenerate token
        $this->actingAs($this->teacher)
            ->post(route('teacher.exams.token', $exam->id))
            ->assertSessionHas('success');
        $exam->refresh();
        $this->assertNotSame('OLD123', $exam->token);
        $this->assertSame(6, strlen((string) $exam->token));

        // Delete exam
        $this->actingAs($this->otherTeacher)->delete(route('teacher.exams.destroy', $exam->id))->assertStatus(403);
        $this->actingAs($this->teacher)->delete(route('teacher.exams.destroy', $exam->id))
            ->assertRedirect(route('teacher.exams.index'));
        $this->assertDatabaseMissing('exams', ['id' => $exam->id]);
    }

    public function test_student_cbt_access_control_save_answer_and_expired_auto_submit(): void
    {
        $unenrolledStudent = User::factory()->create([
            'name' => 'Siswa Kelas Lain',
            'email' => 'siswa.lain@putraharapan.sch.id',
            'role' => 'student',
            'school_id' => 2,
        ]);

        $exam = Exam::create([
            'class_subject_teacher_id' => $this->course->id,
            'created_by' => $this->teacher->mdmTeacherId(),
            'title' => 'Kuis Online',
            'category' => 'quiz',
            'start_at' => now()->subMinutes(10),
            'end_at' => now()->addHour(),
            'duration_minutes' => 30,
            'require_token' => false,
            'status' => 'draft',
        ]);

        $eq = $exam->questions()->create([
            'type' => 'true_false',
            'question_text' => 'Bumi berbentuk bulat.',
            'options_snapshot' => [
                ['id' => 1, 'option_text' => 'Benar', 'is_correct' => true, 'order' => 1],
                ['id' => 2, 'option_text' => 'Salah', 'is_correct' => false, 'order' => 2],
            ],
            'weight' => 1,
            'order' => 1,
        ]);

        // Draft exam must NOT appear on student CBT index
        $this->actingAs($this->student)
            ->get(route('student.cbt.index'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Student/Exams/Index')->has('exams', 0));

        // Publish exam
        $exam->update(['status' => 'published']);

        $this->actingAs($this->student)
            ->get(route('student.cbt.index'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Student/Exams/Index')->has('exams', 1));

        // Unenrolled student forbidden
        $this->actingAs($unenrolledStudent)
            ->post(route('student.cbt.start', $exam->id))
            ->assertStatus(403);

        // Enrolled student starts & saves answer mid-exam via JSON
        $this->actingAs($this->student)
            ->post(route('student.cbt.start', $exam->id))
            ->assertRedirect(route('student.cbt.attempt', $exam->id));

        $this->actingAs($this->student)
            ->get(route('student.cbt.attempt', $exam->id))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Student/Exams/Attempt')->has('questions', 1));

        $this->actingAs($this->student)->postJson(route('student.cbt.answer', $exam->id), [
            'exam_question_id' => $eq->id,
            'selected_option_ids' => [1],
        ])->assertStatus(200)->assertJson(['status' => 'saved']);

        // Simulate expired timer on server: visiting attempt auto-submits and grades!
        $attempt = ExamAttempt::where('exam_id', $exam->id)->where('student_id', $this->student->mdmStudentId())->firstOrFail();
        $attempt->update(['expires_at' => now()->subMinute()]);

        $this->actingAs($this->student)
            ->get(route('student.cbt.attempt', $exam->id))
            ->assertRedirect(route('student.cbt.index'));

        $attempt->refresh();
        $this->assertSame('graded', $attempt->status);
        $this->assertEquals(100.0, $attempt->final_score);

        // Closed exam must NOT appear on student CBT index
        $exam->update(['status' => 'closed']);
        $this->actingAs($this->student)
            ->get(route('student.cbt.index'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Student/Exams/Index')->has('exams', 0));
    }

    public function test_exam_questions_cache_is_populated_and_invalidated_on_question_changes(): void
    {
        $exam = Exam::create([
            'class_subject_teacher_id' => $this->course->id,
            'created_by' => $this->teacher->mdmTeacherId(),
            'title' => 'Ujian Cache Test',
            'category' => 'quiz',
            'start_at' => now()->subMinute(),
            'end_at' => now()->addHour(),
            'duration_minutes' => 30,
            'status' => 'published',
        ]);

        $eq = $exam->questions()->create([
            'type' => 'multiple_choice',
            'question_text' => '2 + 2 = ?',
            'options_snapshot' => [
                ['id' => 1, 'option_text' => '4', 'is_correct' => true],
                ['id' => 2, 'option_text' => '5', 'is_correct' => false],
            ],
            'weight' => 1,
            'order' => 1,
        ]);

        // Populate cache
        $cached = $exam->cachedQuestions();
        $this->assertCount(1, $cached);
        $this->assertTrue(Cache::has(Exam::questionsCacheKey($exam->id)));

        // Student saveAnswer rejects question ID not belonging to this exam
        $this->actingAs($this->student)->post(route('student.cbt.start', $exam->id))->assertRedirect();
        $this->actingAs($this->student)->postJson(route('student.cbt.answer', $exam->id), [
            'exam_question_id' => 999999,
            'selected_option_ids' => [1],
        ])->assertStatus(422);

        // Detaching a question invalidates cache
        $this->actingAs($this->teacher)
            ->delete(route('teacher.exams.questions.detach', $eq->id))
            ->assertSessionHas('success');

        $this->assertFalse(Cache::has(Exam::questionsCacheKey($exam->id)));
    }
}
