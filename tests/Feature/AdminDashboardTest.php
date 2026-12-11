<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ClassSubjectTeacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MocksMdmMasterData;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use MocksMdmMasterData;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->mockMdmMasterData();
    }

    public function test_yayasan_admin_can_access_dashboard_with_all_schools_overview(): void
    {
        $adminYayasan = User::factory()->create([
            'role' => UserRole::YayasanAdmin,
            'email' => 'admin.yayasan@putraharapan.sch.id',
        ]);

        ClassSubjectTeacher::create([
            'student_class_id' => 300,
            'subject_id' => 10,
            'teacher_id' => 100,
        ]);

        $response = $this->actingAs($adminYayasan)->get('/admin/dashboard');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', true)
            ->where('stats.total_schools', 2)
            ->has('schools', 2)
            ->has('teachers', 2)
            ->has('recentClasses', 2)
            ->where('selectedSchoolId', null)
        );
    }

    public function test_yayasan_admin_can_filter_dashboard_by_specific_school(): void
    {
        $adminYayasan = User::factory()->create([
            'role' => UserRole::YayasanAdmin,
            'email' => 'admin.yayasan@putraharapan.sch.id',
        ]);

        $response = $this->actingAs($adminYayasan)->get('/admin/dashboard?school_id=2');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', true)
            ->where('selectedSchoolId', 2)
            ->has('schools', 2)
            ->where('recentClasses.0.school_name', 'SMP Putra Harapan')
        );
    }

    public function test_school_admin_can_only_access_their_own_school_dashboard(): void
    {
        $adminSmp = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 2,
            'email' => 'admin.smp@putraharapan.sch.id',
        ]);

        $response = $this->actingAs($adminSmp)->get('/admin/dashboard');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', false)
            ->where('stats.total_schools', 1)
            ->has('schools', 1)
            ->where('schools.0.kode_unit', 'SMP-01')
        );
    }

    public function test_admin_can_refresh_mdm_cache(): void
    {
        $adminYayasan = User::factory()->create([
            'role' => UserRole::YayasanAdmin,
        ]);

        $response = $this->actingAs($adminYayasan)->post('/admin/mdm-cache/refresh');

        $response->assertRedirect();
        $response->assertSessionHas('success');
    }

    public function test_unauthenticated_user_cannot_access_admin_dashboard(): void
    {
        $response = $this->get('/admin/dashboard');

        $response->assertRedirect('/login');
    }

    public function test_teacher_cannot_access_admin_dashboard(): void
    {
        $teacher = User::factory()->create([
            'role' => UserRole::Teacher,
        ]);

        $response = $this->actingAs($teacher)->get('/admin/dashboard');

        $response->assertRedirect(route('teacher.dashboard'));
    }
}
