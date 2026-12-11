<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
    }

    public function test_unauthenticated_user_is_redirected_to_login(): void
    {
        $response = $this->get('/admin/dashboard');

        $response->assertRedirect(route('login'));
    }

    public function test_admin_is_redirected_to_admin_dashboard_from_home(): void
    {
        $admin = User::factory()->create([
            'email' => 'admin.yayasan@putraharapan.sch.id',
            'role' => 'yayasan_admin',
        ]);

        $response = $this->actingAs($admin)->get('/');

        $response->assertRedirect(route('admin.dashboard'));
    }

    public function test_teacher_is_redirected_to_teacher_dashboard_from_home(): void
    {
        $teacher = User::factory()->create([
            'email' => 'guru@putraharapan.sch.id',
            'role' => 'teacher',
        ]);

        $response = $this->actingAs($teacher)->get('/');

        $response->assertRedirect(route('teacher.dashboard'));
    }

    public function test_student_is_redirected_to_student_dashboard_from_home(): void
    {
        $student = User::factory()->create([
            'identifier' => '0071234501',
            'role' => 'student',
        ]);

        $response = $this->actingAs($student)->get('/');

        $response->assertRedirect(route('student.dashboard'));
    }

    public function test_student_is_redirected_when_attempting_to_access_admin_dashboard(): void
    {
        $student = User::factory()->create([
            'role' => 'student',
        ]);

        $response = $this->actingAs($student)->get('/admin/dashboard');

        $response->assertRedirect(route('student.dashboard'));
    }

    public function test_authenticated_user_can_logout(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/logout');

        $this->assertGuest();
        $response->assertRedirect(route('login'));
    }
}
