<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\Exam;
use App\Models\LearningMaterial;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StudentLearningAndAssignmentTest extends TestCase
{
    use RefreshDatabase;

    protected User $teacher;

    protected User $student;

    protected User $otherStudent;

    protected ClassSubjectTeacher $course;

    protected function setUp(): void
    {
        parent::setUp();

        $school = School::create([
            'kode_unit' => 'SMP-01',
            'nama_unit' => 'SMP Putra Harapan',
            'jenjang' => 'SMP',
            'is_aktif' => true,
        ]);

        $academicYear = AcademicYear::create([
            'kode' => '2026/2027-GNJ',
            'nama' => '2026/2027 Ganjil',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-01',
            'tanggal_selesai' => '2026-12-31',
            'is_aktif' => true,
        ]);

        $this->teacher = User::factory()->create([
            'name' => 'Guru Matematika',
            'email' => 'guru.mtk@putraharapan.sch.id',
            'role' => 'teacher',
            'school_id' => $school->id,
        ]);

        $this->student = User::factory()->create([
            'name' => 'Siswa 7A',
            'email' => 'siswa.7a@putraharapan.sch.id',
            'role' => 'student',
            'school_id' => $school->id,
        ]);

        $this->otherStudent = User::factory()->create([
            'name' => 'Siswa Kelas Lain',
            'email' => 'siswa.lain@putraharapan.sch.id',
            'role' => 'student',
            'school_id' => $school->id,
        ]);

        $studentClass = StudentClass::create([
            'name' => 'Kelas 7-A',
            'level' => '7',
            'school_id' => $school->id,
            'academic_year_id' => $academicYear->id,
            'homeroom_teacher_id' => $this->teacher->id,
        ]);
        $studentClass->students()->attach($this->student->id);

        $subject = Subject::create([
            'name' => 'Matematika',
            'code' => 'MTK-7',
            'school_id' => $school->id,
        ]);

        $this->course = ClassSubjectTeacher::create([
            'student_class_id' => $studentClass->id,
            'subject_id' => $subject->id,
            'teacher_id' => $this->teacher->id,
        ]);
    }

    public function test_student_can_view_courses_and_only_published_topics_and_linked_exams(): void
    {
        $publishedTopic = CourseTopic::create([
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Bilangan Bulat',
            'order' => 1,
            'is_published' => true,
        ]);

        CourseTopic::create([
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Topik Draf',
            'order' => 2,
            'is_published' => false,
        ]);

        LearningMaterial::create([
            'course_topic_id' => $publishedTopic->id,
            'title' => 'Modul PDF',
            'type' => 'link',
            'link_url' => 'https://example.com/modul',
        ]);

        Exam::create([
            'class_subject_teacher_id' => $this->course->id,
            'course_topic_id' => $publishedTopic->id,
            'created_by' => $this->teacher->id,
            'title' => 'Kuis Bilangan Bulat',
            'category' => 'quiz',
            'start_at' => now()->subHour(),
            'end_at' => now()->addHour(),
            'duration_minutes' => 30,
            'status' => 'published',
        ]);

        Exam::create([
            'class_subject_teacher_id' => $this->course->id,
            'course_topic_id' => $publishedTopic->id,
            'created_by' => $this->teacher->id,
            'title' => 'Latihan Ditutup',
            'category' => 'practice',
            'start_at' => now()->subHour(),
            'end_at' => now()->addHour(),
            'duration_minutes' => 30,
            'status' => 'closed',
        ]);

        Exam::create([
            'class_subject_teacher_id' => $this->course->id,
            'course_topic_id' => $publishedTopic->id,
            'created_by' => $this->teacher->id,
            'title' => 'Latihan Draf',
            'category' => 'practice',
            'start_at' => now()->subHour(),
            'end_at' => now()->addHour(),
            'duration_minutes' => 30,
            'status' => 'draft',
        ]);

        $this->actingAs($this->student)
            ->get(route('student.courses.index'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Student/Courses/Index')->has('courses', 1));

        $this->actingAs($this->student)
            ->get(route('student.courses.show', $this->course->id))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Student/Courses/Show')
                ->has('topics', 1)
                ->where('topics.0.title', 'Bilangan Bulat')
                ->has('topics.0.exams', 1)
            );

        // Unenrolled student cannot access
        $this->actingAs($this->otherStudent)
            ->get(route('student.courses.show', $this->course->id))
            ->assertStatus(403);
    }

    public function test_student_can_submit_and_update_assignment_before_grading_and_respects_deadline(): void
    {
        Storage::fake('public');

        $topic = CourseTopic::create([
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Bilangan Bulat',
            'order' => 1,
            'is_published' => true,
        ]);

        $assignment = Assignment::create([
            'course_topic_id' => $topic->id,
            'title' => 'Tugas 1',
            'instructions' => 'Kerjakan dengan rapi.',
            'due_date' => now()->addDays(2),
            'max_score' => 100,
            'allow_late_submission' => false,
        ]);

        // Unenrolled student forbidden
        $this->actingAs($this->otherStudent)
            ->get(route('student.assignments.show', $assignment->id))
            ->assertStatus(403);

        // Submit initial file + notes
        $file1 = UploadedFile::fake()->create('jawaban1.pdf', 300);
        $this->actingAs($this->student)->post(route('student.assignments.submit', $assignment->id), [
            'student_notes' => 'Jawaban pertama',
            'file' => $file1,
        ])->assertSessionHas('success');

        $submission = AssignmentSubmission::where('assignment_id', $assignment->id)
            ->where('student_id', $this->student->id)
            ->firstOrFail();
        $oldPath = $submission->file_path;
        Storage::disk('public')->assertExists($oldPath);

        // Update submission before grading (replaces old file)
        $file2 = UploadedFile::fake()->create('jawaban2.pdf', 350);
        $this->actingAs($this->student)->post(route('student.assignments.submit', $assignment->id), [
            'student_notes' => 'Jawaban revisi',
            'file' => $file2,
        ])->assertSessionHas('success');

        $submission->refresh();
        $this->assertSame('Jawaban revisi', $submission->student_notes);
        Storage::disk('public')->assertMissing($oldPath);
        Storage::disk('public')->assertExists($submission->file_path);

        // Once graded, student cannot update anymore
        $submission->update(['status' => 'graded', 'score' => 90]);
        $this->actingAs($this->student)->post(route('student.assignments.submit', $assignment->id), [
            'student_notes' => 'Coba ubah setelah dinilai',
        ])->assertSessionHas('error');

        // Past due assignment with allow_late_submission = false rejects new submission
        $closedAssignment = Assignment::create([
            'course_topic_id' => $topic->id,
            'title' => 'Tugas Terlambat',
            'due_date' => now()->subHour(),
            'max_score' => 100,
            'allow_late_submission' => false,
        ]);

        $this->actingAs($this->student)->post(route('student.assignments.submit', $closedAssignment->id), [
            'student_notes' => 'Telat',
        ])->assertSessionHas('error');
    }

    public function test_student_assignment_completion_toggle_auto_mark_on_submit_and_attachment_download(): void
    {
        Storage::fake('public');

        $topic = CourseTopic::create([
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Aljabar',
            'order' => 1,
            'is_published' => true,
        ]);

        $attachmentPath = UploadedFile::fake()->image('soal-tugas.png')->store('assignments', 'public');

        $assignment = Assignment::create([
            'course_topic_id' => $topic->id,
            'title' => 'Tugas Gambar',
            'due_date' => now()->addDays(3),
            'max_score' => 100,
            'file_path' => $attachmentPath,
            'file_name' => 'soal-tugas.png',
            'allow_late_submission' => true,
        ]);

        // 1. Enrolled student can download assignment attachment; unenrolled student is forbidden
        $this->actingAs($this->student)
            ->get(route('student.assignments.file', $assignment->id))
            ->assertStatus(200);

        $this->actingAs($this->otherStudent)
            ->get(route('student.assignments.file', $assignment->id))
            ->assertStatus(403);

        // 2. Manual Mark as Done toggle on unsubmitted assignment
        $this->actingAs($this->otherStudent)
            ->post(route('student.assignments.toggle-complete', $assignment->id))
            ->assertStatus(403);

        $this->actingAs($this->student)
            ->post(route('student.assignments.toggle-complete', $assignment->id))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('assignment_completions', [
            'assignment_id' => $assignment->id,
            'student_id' => $this->student->id,
        ]);

        $this->actingAs($this->student)
            ->get(route('student.courses.show', $this->course->id))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->where('topics.0.assignments.0.is_done', true)
                ->where('topics.0.assignments.0.is_submitted', false)
            );

        // Toggle off
        $this->actingAs($this->student)
            ->post(route('student.assignments.toggle-complete', $assignment->id))
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('assignment_completions', [
            'assignment_id' => $assignment->id,
            'student_id' => $this->student->id,
        ]);

        // 3. Submitting assignment automatically marks as done and prevents unmarking
        $this->actingAs($this->student)->post(route('student.assignments.submit', $assignment->id), [
            'student_notes' => 'Jawaban selesai',
        ])->assertSessionHas('success');

        $this->assertDatabaseHas('assignment_completions', [
            'assignment_id' => $assignment->id,
            'student_id' => $this->student->id,
        ]);

        $this->actingAs($this->student)
            ->post(route('student.assignments.toggle-complete', $assignment->id))
            ->assertSessionHas('info');

        $this->actingAs($this->student)
            ->get(route('student.courses.show', $this->course->id))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->where('topics.0.assignments.0.is_done', true)
                ->where('topics.0.assignments.0.is_submitted', true)
            );
    }
}
