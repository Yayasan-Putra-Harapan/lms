<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ClassSubjectTeacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MocksMdmMasterData;
use Tests\TestCase;

class AdminTeacherManagementTest extends TestCase
{
    use MocksMdmMasterData;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->mockMdmMasterData();
    }

    public function test_school_admin_sees_teachers_of_their_school_on_dashboard(): void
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

        $response = $this->actingAs($adminSmp)->get('/admin/dashboard');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', false)
            ->has('teachers', 1)
            ->where('teachers.0.name', 'Budi Santoso, S.Pd')
            ->where('teachers.0.is_homeroom', true)
            ->where('teachers.0.homeroom_class.name', '7A')
            ->where('teachers.0.teaching_subjects.0', 'Matematika')
        );
    }

    public function test_yayasan_admin_sees_all_teachers_across_schools_on_dashboard(): void
    {
        $adminYayasan = User::factory()->create([
            'role' => UserRole::YayasanAdmin,
        ]);

        $response = $this->actingAs($adminYayasan)->get('/admin/dashboard');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', true)
            ->has('teachers', 2)
        );
    }

    public function test_admin_can_access_teacher_management_index_page(): void
    {
        $adminSmp = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 2,
        ]);

        $response = $this->actingAs($adminSmp)->get('/admin/teachers');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Teachers/Index')
            ->where('isYayasanAdmin', false)
            ->has('teachers', 1)
            ->where('summary.total_teachers', 1)
            ->where('summary.total_homeroom', 1)
        );
    }
}
