<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\School;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_yayasan_admin_can_access_dashboard_with_all_schools_overview(): void
    {
        $adminYayasan = User::where('email', 'admin.yayasan@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($adminYayasan)->get('/admin/dashboard');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', true)
            ->where('stats.total_schools', 7)
            ->has('schools', 7)
            ->has('teachers')
            ->has('recentClasses')
            ->where('selectedSchoolId', null)
        );
    }

    public function test_yayasan_admin_can_filter_dashboard_by_specific_school(): void
    {
        $adminYayasan = User::where('email', 'admin.yayasan@putraharapan.sch.id')->firstOrFail();
        $smp = School::where('kode_unit', 'SMP-01')->firstOrFail();

        $response = $this->actingAs($adminYayasan)->get('/admin/dashboard?school_id='.$smp->id);

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', true)
            ->where('selectedSchoolId', $smp->id)
            ->has('schools', 7) // All 7 schools still present for comparison matrix
            ->where('recentClasses.0.school_name', 'SMP Reguler Putra Harapan')
        );
    }

    public function test_school_admin_can_only_access_their_own_school_dashboard(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();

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

    public function test_unauthenticated_user_cannot_access_admin_dashboard(): void
    {
        $response = $this->get('/admin/dashboard');

        $response->assertRedirect('/login');
    }

    public function test_teacher_cannot_access_admin_dashboard(): void
    {
        $teacher = User::where('role', UserRole::Teacher)->firstOrFail();

        $response = $this->actingAs($teacher)->get('/admin/dashboard');

        $response->assertRedirect(route('teacher.dashboard'));
    }
}
