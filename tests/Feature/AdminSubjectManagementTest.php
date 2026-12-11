<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ClassSubjectTeacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MocksMdmMasterData;
use Tests\TestCase;

class AdminSubjectManagementTest extends TestCase
{
    use MocksMdmMasterData;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->mockMdmMasterData();
    }

    public function test_school_admin_can_view_subjects_index_filtered_by_their_school(): void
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

        $response = $this->actingAs($adminSmp)->get('/admin/subjects');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Subjects/Index')
            ->where('isYayasanAdmin', false)
            ->has('subjects', 2)
            ->where('summary.total_subjects', 2)
            ->has('subjects.0.teachers')
            ->has('subjects.0.classes')
            ->has('subjects.0.assignments')
        );
    }

    public function test_yayasan_admin_can_view_all_subjects_across_schools(): void
    {
        $adminYayasan = User::factory()->create([
            'role' => UserRole::YayasanAdmin,
        ]);

        $response = $this->actingAs($adminYayasan)->get('/admin/subjects');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Subjects/Index')
            ->where('isYayasanAdmin', true)
            ->has('subjects', 2)
            ->where('summary.total_subjects', 2)
        );
    }

    public function test_subject_creation_route_is_disabled_because_subjects_come_from_mdm(): void
    {
        $adminSmp = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 2,
        ]);

        $this->actingAs($adminSmp)
            ->post('/admin/subjects', [
                'name' => 'Pendidikan Jasmani',
                'code' => 'PJOK',
            ])
            ->assertStatus(405);
    }
}
