<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\ClassSubjectTeacher;
use App\Models\CourseTopic;
use App\Models\LearningMaterial;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TeacherLearningManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $teacher;

    protected User $otherTeacher;

    protected User $student;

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
            'name' => 'Guru Pengampu',
            'email' => 'guru@putraharapan.sch.id',
            'role' => 'teacher',
            'school_id' => $school->id,
        ]);

        $this->otherTeacher = User::factory()->create([
            'name' => 'Guru Lain',
            'email' => 'gurulain@putraharapan.sch.id',
            'role' => 'teacher',
            'school_id' => $school->id,
        ]);

        $this->student = User::factory()->create([
            'name' => 'Siswa Kelas',
            'email' => 'siswa@putraharapan.sch.id',
            'role' => 'student',
            'identifier' => 'NIS001',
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
            'code' => 'MTK-SMP',
            'school_id' => $school->id,
        ]);

        $this->course = ClassSubjectTeacher::create([
            'student_class_id' => $studentClass->id,
            'subject_id' => $subject->id,
            'teacher_id' => $this->teacher->id,
        ]);
    }

    public function test_teacher_can_access_learning_index(): void
    {
        $response = $this->actingAs($this->teacher)->get(route('teacher.learning.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Teacher/Learning/Index')
            ->has('courses', 1)
        );
    }

    public function test_teacher_can_view_course_room(): void
    {
        $response = $this->actingAs($this->teacher)->get(route('teacher.learning.show', $this->course->id));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Teacher/Learning/Show')
            ->has('course')
            ->has('topics')
            ->has('students')
        );
    }

    public function test_teacher_cannot_access_another_teachers_course(): void
    {
        $response = $this->actingAs($this->otherTeacher)->get(route('teacher.learning.show', $this->course->id));

        $response->assertStatus(403);
    }

    public function test_teacher_can_create_update_and_delete_topic(): void
    {
        // 1. Create Topic
        $response = $this->actingAs($this->teacher)->post(route('teacher.learning.topics.store', $this->course->id), [
            'title' => 'Pertemuan 1: Bilangan Bulat',
            'order' => 1,
            'date' => '2026-08-01',
            'description' => 'Membahas bilangan bulat',
            'is_published' => true,
        ]);

        $response->assertSessionHas('success');
        $this->assertDatabaseHas('course_topics', [
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Pertemuan 1: Bilangan Bulat',
        ]);

        $topic = CourseTopic::where('class_subject_teacher_id', $this->course->id)->first();

        // 2. Update Topic
        $updateResponse = $this->actingAs($this->teacher)->put(route('teacher.learning.topics.update', $topic->id), [
            'title' => 'Pertemuan 1: Bilangan Bulat Revisi',
            'order' => 1,
            'date' => '2026-08-02',
            'description' => 'Membahas bilangan bulat dan pecahan',
            'is_published' => true,
        ]);

        $updateResponse->assertSessionHas('success');
        $this->assertDatabaseHas('course_topics', [
            'id' => $topic->id,
            'title' => 'Pertemuan 1: Bilangan Bulat Revisi',
        ]);

        // 3. Delete Topic
        $deleteResponse = $this->actingAs($this->teacher)->delete(route('teacher.learning.topics.destroy', $topic->id));
        $deleteResponse->assertSessionHas('success');
        $this->assertDatabaseMissing('course_topics', ['id' => $topic->id]);
    }

    public function test_teacher_can_create_learning_material(): void
    {
        $topic = CourseTopic::create([
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Pertemuan 1: Pendahuluan',
            'order' => 1,
            'is_published' => true,
        ]);

        $response = $this->actingAs($this->teacher)->post(route('teacher.learning.materials.store', $topic->id), [
            'title' => 'Ringkasan Materi',
            'type' => 'link',
            'link_url' => 'https://example.com/modul',
            'content' => 'Pelajari materi ini dengan saksama.',
        ]);

        $response->assertSessionHas('success');
        $this->assertDatabaseHas('learning_materials', [
            'course_topic_id' => $topic->id,
            'title' => 'Ringkasan Materi',
            'type' => 'link',
            'content' => 'Pelajari materi ini dengan saksama.',
        ]);

        $material = LearningMaterial::where('course_topic_id', $topic->id)->first();

        // Update Material
        $updateResponse = $this->actingAs($this->teacher)->put(route('teacher.learning.materials.update', $material->id), [
            'title' => 'Ringkasan Materi Update',
            'type' => 'link',
            'link_url' => 'https://example.com/modul-revisi',
            'content' => 'Konten teks diperbarui.',
        ]);

        $updateResponse->assertSessionHas('success');
        $this->assertDatabaseHas('learning_materials', [
            'id' => $material->id,
            'title' => 'Ringkasan Materi Update',
            'content' => 'Konten teks diperbarui.',
        ]);

        // Delete Material
        $deleteResponse = $this->actingAs($this->teacher)->delete(route('teacher.learning.materials.destroy', $material->id));
        $deleteResponse->assertSessionHas('success');
        $this->assertDatabaseMissing('learning_materials', ['id' => $material->id]);
    }

    public function test_teacher_can_upload_update_and_delete_file_material(): void
    {
        Storage::fake('public');

        $topic = CourseTopic::create([
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Bilangan Bulat',
            'order' => 1,
            'is_published' => true,
        ]);

        $file = UploadedFile::fake()->create('modul-bab-1.pdf', 500, 'application/pdf');

        $storeResponse = $this->actingAs($this->teacher)->post(route('teacher.learning.materials.store', $topic->id), [
            'title' => 'Modul Ajar PDF',
            'type' => 'file',
            'file' => $file,
        ]);

        $storeResponse->assertSessionHas('success');
        $material = LearningMaterial::where('course_topic_id', $topic->id)->first();
        $this->assertNotNull($material);
        $this->assertSame('modul-bab-1.pdf', $material->file_name);
        Storage::disk('public')->assertExists($material->file_path);

        // Update via POST + _method=PUT (mirrors Inertia FormData update)
        $newFile = UploadedFile::fake()->create('modul-bab-1-revisi.pdf', 600, 'application/pdf');
        $oldPath = $material->file_path;

        $updateResponse = $this->actingAs($this->teacher)->post(route('teacher.learning.materials.update', $material->id), [
            '_method' => 'PUT',
            'title' => 'Modul Ajar PDF Revisi',
            'type' => 'file',
            'file' => $newFile,
        ]);

        $updateResponse->assertSessionHas('success');
        $material->refresh();
        $this->assertSame('Modul Ajar PDF Revisi', $material->title);
        $this->assertSame('modul-bab-1-revisi.pdf', $material->file_name);
        Storage::disk('public')->assertMissing($oldPath);
        Storage::disk('public')->assertExists($material->file_path);

        // Delete material cleans up file
        $newPath = $material->file_path;
        $deleteResponse = $this->actingAs($this->teacher)->delete(route('teacher.learning.materials.destroy', $material->id));
        $deleteResponse->assertSessionHas('success');
        $this->assertDatabaseMissing('learning_materials', ['id' => $material->id]);
        Storage::disk('public')->assertMissing($newPath);
    }

    public function test_teacher_can_create_assignment_and_grade_submission(): void
    {
        $topic = CourseTopic::create([
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Pertemuan 1: Pendahuluan',
            'order' => 1,
            'is_published' => true,
        ]);

        // 1. Create Assignment with multi-line numbered instructions
        $instructions = "Kerjakan ketentuan berikut:\n1. Tulis di buku tugas.\n2. Foto dengan jelas.\n3. Kumpulkan tepat waktu.";
        $createAssignmentResponse = $this->actingAs($this->teacher)->post(route('teacher.assignments.store', $topic->id), [
            'title' => 'Tugas 1: Aljabar',
            'instructions' => $instructions,
            'due_date' => now()->addDays(3)->toDateTimeString(),
            'max_score' => 100,
            'allow_late_submission' => true,
        ]);

        $createAssignmentResponse->assertSessionHas('success');
        $assignment = Assignment::where('course_topic_id', $topic->id)->first();
        $this->assertNotNull($assignment);
        $this->assertSame($instructions, $assignment->instructions);

        // 2. Update Assignment via POST + _method=PUT
        $updateAssignmentResponse = $this->actingAs($this->teacher)->post(route('teacher.assignments.update', $assignment->id), [
            '_method' => 'PUT',
            'title' => 'Tugas 1: Aljabar Revisi',
            'instructions' => "1. Revisi soal nomor 1\n2. Kirim PDF",
            'due_date' => now()->addDays(5)->toDateTimeString(),
            'max_score' => 100,
            'allow_late_submission' => false,
        ]);

        $updateAssignmentResponse->assertSessionHas('success');
        $this->assertDatabaseHas('assignments', [
            'id' => $assignment->id,
            'title' => 'Tugas 1: Aljabar Revisi',
            'allow_late_submission' => false,
        ]);

        // 3. View Assignment detail page (including topics prop for switcher)
        $viewAssignmentResponse = $this->actingAs($this->teacher)->get(route('teacher.assignments.show', $assignment->id));
        $viewAssignmentResponse->assertStatus(200);
        $viewAssignmentResponse->assertInertia(fn ($page) => $page
            ->component('Teacher/Assignments/Show')
            ->has('assignment')
            ->has('stats')
            ->has('submissions')
            ->has('topics', 1)
        );

        // 4. Create a student submission
        $submission = AssignmentSubmission::create([
            'assignment_id' => $assignment->id,
            'student_id' => $this->student->id,
            'submitted_at' => now(),
            'status' => 'submitted',
            'student_notes' => 'Jawaban terlampir',
        ]);

        // 5. Grade the submission (Beri Nilai)
        $gradeResponse = $this->actingAs($this->teacher)->post(route('teacher.submissions.grade', $submission->id), [
            'score' => 90,
            'feedback' => 'Kerja bagus!',
        ]);

        $gradeResponse->assertSessionHas('success');
        $this->assertDatabaseHas('assignment_submissions', [
            'id' => $submission->id,
            'score' => 90,
            'status' => 'graded',
            'graded_by' => $this->teacher->id,
            'feedback' => 'Kerja bagus!',
        ]);

        // 6. Update existing grade (Ubah Nilai)
        $regradeResponse = $this->actingAs($this->teacher)->post(route('teacher.submissions.grade', $submission->id), [
            'score' => 95,
            'feedback' => 'Sangat bagus setelah dicek ulang!',
        ]);
        $regradeResponse->assertSessionHas('success');
        $this->assertDatabaseHas('assignment_submissions', [
            'id' => $submission->id,
            'score' => 95,
            'feedback' => 'Sangat bagus setelah dicek ulang!',
        ]);

        // 7. Reject invalid score > max_score
        $invalidGradeResponse = $this->actingAs($this->teacher)->post(route('teacher.submissions.grade', $submission->id), [
            'score' => 150,
            'feedback' => 'Invalid',
        ]);
        $invalidGradeResponse->assertSessionHasErrors('score');

        // 8. Delete Assignment
        $deleteResponse = $this->actingAs($this->teacher)->delete(route('teacher.assignments.destroy', $assignment->id));
        $deleteResponse->assertSessionHas('success');
        $this->assertDatabaseMissing('assignments', ['id' => $assignment->id]);
    }

    public function test_other_teacher_cannot_modify_or_grade_another_teachers_learning_resources(): void
    {
        $topic = CourseTopic::create([
            'class_subject_teacher_id' => $this->course->id,
            'title' => 'Topik Rahasia',
            'order' => 1,
            'is_published' => true,
        ]);

        $material = LearningMaterial::create([
            'course_topic_id' => $topic->id,
            'title' => 'Materi Privat',
            'type' => 'link',
            'link_url' => 'https://example.com',
        ]);

        $assignment = Assignment::create([
            'course_topic_id' => $topic->id,
            'title' => 'Tugas Privat',
            'due_date' => now()->addDays(2),
            'max_score' => 100,
        ]);

        $submission = AssignmentSubmission::create([
            'assignment_id' => $assignment->id,
            'student_id' => $this->student->id,
            'submitted_at' => now(),
            'status' => 'submitted',
        ]);

        $this->actingAs($this->otherTeacher)->post(route('teacher.learning.topics.store', $this->course->id), ['title' => 'Hack', 'order' => 2])->assertStatus(403);
        $this->actingAs($this->otherTeacher)->put(route('teacher.learning.topics.update', $topic->id), ['title' => 'Hack', 'order' => 1])->assertStatus(403);
        $this->actingAs($this->otherTeacher)->delete(route('teacher.learning.topics.destroy', $topic->id))->assertStatus(403);
        $this->actingAs($this->otherTeacher)->post(route('teacher.learning.materials.store', $topic->id), ['title' => 'Hack', 'type' => 'link', 'link_url' => 'https://example.com'])->assertStatus(403);
        $this->actingAs($this->otherTeacher)->delete(route('teacher.learning.materials.destroy', $material->id))->assertStatus(403);
        $this->actingAs($this->otherTeacher)->get(route('teacher.assignments.show', $assignment->id))->assertStatus(403);
        $this->actingAs($this->otherTeacher)->delete(route('teacher.assignments.destroy', $assignment->id))->assertStatus(403);
        $this->actingAs($this->otherTeacher)->post(route('teacher.submissions.grade', $submission->id), ['score' => 100])->assertStatus(403);

        // Submission file download authorization & response
        Storage::fake('public');
        $filePath = UploadedFile::fake()->create('jawaban-siswa.pdf', 100)->store('assignment-submissions', 'public');
        $submission->update(['file_path' => $filePath, 'file_name' => 'jawaban-siswa.pdf']);

        $this->actingAs($this->teacher)
            ->get(route('teacher.assignments.submissions.file', [$assignment->id, $submission->id]))
            ->assertStatus(200);

        $this->actingAs($this->otherTeacher)
            ->get(route('teacher.assignments.submissions.file', [$assignment->id, $submission->id]))
            ->assertStatus(403);
    }
}
