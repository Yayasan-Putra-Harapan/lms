<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ClassSubjectTeacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MocksMdmMasterData;
use Tests\TestCase;

class AdminClassManagementTest extends TestCase
{
    use MocksMdmMasterData;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->mockMdmMasterData();
    }

    public function test_school_admin_can_view_classes_index_filtered_by_their_school(): void
    {
        $adminSmp = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 2,
        ]);

        $response = $this->actingAs($adminSmp)->get('/admin/classes');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Classes/Index')
            ->where('isYayasanAdmin', false)
            ->has('classes', 1)
            ->where('classes.0.name', '7A')
            ->where('classes.0.homeroom_teacher_name', 'Budi Santoso, S.Pd')
            ->where('classes.0.students_count', 2)
            ->where('summary.total_classes', 1)
            ->where('summary.total_students', 2)
        );
    }

    public function test_yayasan_admin_can_view_all_classes_across_schools(): void
    {
        $adminYayasan = User::factory()->create([
            'role' => UserRole::YayasanAdmin,
        ]);

        $response = $this->actingAs($adminYayasan)->get('/admin/classes');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Classes/Index')
            ->where('isYayasanAdmin', true)
            ->has('classes', 2)
            ->where('summary.total_classes', 2)
        );
    }

    public function test_admin_can_view_class_details_including_mdm_students_and_subjects(): void
    {
        $adminSmp = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 2,
        ]);

        ClassSubjectTeacher::create([
            'student_class_id' => 300,
            'subject_id' => 10,
            'teacher_id' => 100,
        ]);

        $response = $this->actingAs($adminSmp)->get('/admin/classes/300');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Classes/Show')
            ->where('classData.name', '7A')
            ->has('students', 2)
            ->has('teachingSubjects', 1)
            ->has('availableSubjects', 2)
            ->has('availableTeachers', 1)
        );
    }

    public function test_admin_can_assign_and_remove_subject_teacher_for_class(): void
    {
        $adminSmp = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 2,
        ]);

        $response = $this->actingAs($adminSmp)->post('/admin/classes/300/assignments', [
            'subject_id' => 10,
            'teacher_id' => 100,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $assignment = ClassSubjectTeacher::where('student_class_id', 300)
            ->where('subject_id', 10)
            ->firstOrFail();

        $this->assertEquals(100, $assignment->teacher_id);

        $deleteResponse = $this->actingAs($adminSmp)->delete("/admin/classes/300/assignments/{$assignment->id}");
        $deleteResponse->assertRedirect();
        $this->assertDatabaseMissing('class_subject_teacher', ['id' => $assignment->id]);
    }
}
