<?php

namespace Tests\Feature;

use App\Models\ClassSubjectTeacher;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminClassManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_school_admin_can_view_classes_index_filtered_by_their_school(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($adminSmp)->get('/admin/classes');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Classes/Index')
            ->where('isYayasanAdmin', false)
            ->has('classes', 3) // 3 rombel SMP (7-A, 7-B, 8-A)
            ->where('classes.0.name', 'Kelas 7-A')
            ->where('classes.0.homeroom_teacher_name', 'Budi Santoso, S.Pd.')
            ->where('classes.0.students_count', 20)
            ->where('summary.total_classes', 3)
            ->where('summary.total_students', 20)
        );
    }

    public function test_yayasan_admin_can_view_all_classes_across_schools(): void
    {
        $adminYayasan = User::where('email', 'admin.yayasan@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($adminYayasan)->get('/admin/classes');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Classes/Index')
            ->where('isYayasanAdmin', true)
            ->has('classes', 6) // 3 SMP + 3 SMA
            ->where('summary.total_classes', 6)
        );
    }

    public function test_admin_can_create_new_class_and_assign_homeroom_teacher(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $teacher = User::where('email', 'ahmad.guru@putraharapan.sch.id')->firstOrFail();

        $payload = [
            'name' => 'Kelas 9-A',
            'level' => '9',
            'homeroom_teacher_id' => $teacher->id,
        ];

        $response = $this->actingAs($adminSmp)->post('/admin/classes', $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('student_classes', [
            'name' => 'Kelas 9-A',
            'level' => '9',
            'school_id' => $adminSmp->school_id,
            'homeroom_teacher_id' => $teacher->id,
        ]);

        // Ahmad Fauzi sebelumnya wali 7-B, setelah dipindah jadi wali 9-A, 7-B homeroom_teacher_id harus dilepas
        $oldClass = StudentClass::where('name', 'Kelas 7-B')->firstOrFail();
        $this->assertNull($oldClass->fresh()->homeroom_teacher_id);
    }

    public function test_admin_can_view_class_details_including_enrolled_students_and_subjects(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $class7A = StudentClass::where('name', 'Kelas 7-A')->firstOrFail();

        $response = $this->actingAs($adminSmp)->get("/admin/classes/{$class7A->id}");

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Classes/Show')
            ->where('classData.name', 'Kelas 7-A')
            ->where('classData.students_count', 20)
            ->has('students', 20)
            ->where('students.0.name', 'Andi Pratama')
            ->has('teachingSubjects')
            ->has('availableStudents')
            ->has('availableTeachers')
            ->has('availableSubjects')
        );
    }

    public function test_admin_can_update_class_and_release_homeroom_teacher(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $class7A = StudentClass::where('name', 'Kelas 7-A')->firstOrFail();

        $payload = [
            'name' => 'Kelas 7-A Unggulan',
            'level' => '7',
            'homeroom_teacher_id' => 'none', // Lepas wali kelas
        ];

        $response = $this->actingAs($adminSmp)->put("/admin/classes/{$class7A->id}", $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $class7A->refresh();
        $this->assertEquals('Kelas 7-A Unggulan', $class7A->name);
        $this->assertNull($class7A->homeroom_teacher_id);
    }

    public function test_admin_can_enroll_and_remove_student_from_class(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $class8A = StudentClass::where('name', 'Kelas 8-A')->firstOrFail();
        $studentAndi = User::where('email', 'andi.siswa@putraharapan.sch.id')->firstOrFail();

        // Enrol Andi ke Kelas 8-A
        $responseAdd = $this->actingAs($adminSmp)->post("/admin/classes/{$class8A->id}/students", [
            'student_id' => $studentAndi->id,
        ]);

        $responseAdd->assertRedirect();
        $responseAdd->assertSessionHas('success');

        $this->assertDatabaseHas('class_student', [
            'student_class_id' => $class8A->id,
            'student_id' => $studentAndi->id,
        ]);

        // Hapus Andi dari Kelas 8-A
        $responseRemove = $this->actingAs($adminSmp)->delete("/admin/classes/{$class8A->id}/students/{$studentAndi->id}");

        $responseRemove->assertRedirect();
        $responseRemove->assertSessionHas('success');

        $this->assertDatabaseMissing('class_student', [
            'student_class_id' => $class8A->id,
            'student_id' => $studentAndi->id,
        ]);
    }

    public function test_admin_can_assign_and_update_subject_teacher_for_class(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $class7A = StudentClass::where('name', 'Kelas 7-A')->firstOrFail();
        $subjectBin = Subject::where('code', 'BIN-SMP')->firstOrFail();
        $guruSiti = User::where('email', 'siti.guru@putraharapan.sch.id')->firstOrFail();
        $guruAhmad = User::where('email', 'ahmad.guru@putraharapan.sch.id')->firstOrFail();

        // 1. Tetapkan mapel Bahasa Indonesia di Kelas 7-A diampu oleh Guru Siti
        $responseAssign = $this->actingAs($adminSmp)->post("/admin/classes/{$class7A->id}/assignments", [
            'subject_id' => $subjectBin->id,
            'teacher_id' => $guruSiti->id,
        ]);

        $responseAssign->assertRedirect();
        $responseAssign->assertSessionHas('success');

        $this->assertDatabaseHas('class_subject_teacher', [
            'student_class_id' => $class7A->id,
            'subject_id' => $subjectBin->id,
            'teacher_id' => $guruSiti->id,
        ]);

        // 2. Ganti guru pengampu Bahasa Indonesia menjadi Guru Ahmad
        $responseUpdate = $this->actingAs($adminSmp)->post("/admin/classes/{$class7A->id}/assignments", [
            'subject_id' => $subjectBin->id,
            'teacher_id' => $guruAhmad->id,
        ]);

        $responseUpdate->assertRedirect();
        $responseUpdate->assertSessionHas('success');

        $this->assertDatabaseHas('class_subject_teacher', [
            'student_class_id' => $class7A->id,
            'subject_id' => $subjectBin->id,
            'teacher_id' => $guruAhmad->id,
        ]);
    }

    public function test_admin_can_remove_subject_assignment_from_class(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $class7A = StudentClass::where('name', 'Kelas 7-A')->firstOrFail();
        $subjectMtk = Subject::where('code', 'MTK-SMP')->firstOrFail();

        $assignment = ClassSubjectTeacher::where('student_class_id', $class7A->id)
            ->where('subject_id', $subjectMtk->id)
            ->firstOrFail();

        $response = $this->actingAs($adminSmp)->delete("/admin/classes/{$class7A->id}/assignments/{$assignment->id}");

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('class_subject_teacher', [
            'id' => $assignment->id,
        ]);
    }

    public function test_school_admin_cannot_access_or_modify_class_from_another_school(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $classSma = StudentClass::where('name', 'Kelas 10-MIPA-1')->firstOrFail();
        $studentSma = User::where('email', 'fajar.siswa@putraharapan.sch.id')->firstOrFail();
        $subjectSma = Subject::where('code', 'FIS-SMA')->firstOrFail();
        $teacherSma = User::where('email', 'hendro.guru@putraharapan.sch.id')->firstOrFail();

        // Coba GET kelas SMA
        $this->actingAs($adminSmp)
            ->get("/admin/classes/{$classSma->id}")
            ->assertStatus(403);

        // Coba PUT kelas SMA
        $this->actingAs($adminSmp)
            ->put("/admin/classes/{$classSma->id}", [
                'name' => 'Hacked Class',
                'level' => '10',
            ])
            ->assertStatus(403);

        // Coba Add Student ke kelas SMA
        $this->actingAs($adminSmp)
            ->post("/admin/classes/{$classSma->id}/students", [
                'student_id' => $studentSma->id,
            ])
            ->assertStatus(403);

        // Coba Remove Student dari kelas SMA
        $this->actingAs($adminSmp)
            ->delete("/admin/classes/{$classSma->id}/students/{$studentSma->id}")
            ->assertStatus(403);

        // Coba Assign Subject ke kelas SMA
        $this->actingAs($adminSmp)
            ->post("/admin/classes/{$classSma->id}/assignments", [
                'subject_id' => $subjectSma->id,
                'teacher_id' => $teacherSma->id,
            ])
            ->assertStatus(403);
    }

    public function test_non_admin_cannot_access_admin_class_management(): void
    {
        $teacher = User::where('email', 'budi.guru@putraharapan.sch.id')->firstOrFail();
        $student = User::where('email', 'andi.siswa@putraharapan.sch.id')->firstOrFail();

        $this->actingAs($teacher)
            ->get('/admin/classes')
            ->assertRedirect(route('teacher.dashboard'));

        $this->actingAs($student)
            ->get('/admin/classes')
            ->assertRedirect(route('student.dashboard'));
    }
}
