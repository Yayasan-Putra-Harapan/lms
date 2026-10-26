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

    public function test_admin_can_authenticate_and_is_redirected_to_admin_dashboard(): void
    {
        $admin = User::factory()->create([
            'email' => 'admin.yayasan@putraharapan.sch.id',
            'role' => 'yayasan_admin',
            'password' => bcrypt('password'),
        ]);

        $response = $this->post('/login', [
            'login' => 'admin.yayasan@putraharapan.sch.id',
            'password' => 'password',
        ]);

        $this->assertAuthenticatedAs($admin);
        $response->assertRedirect(route('admin.dashboard'));
    }

    public function test_teacher_can_authenticate_and_is_redirected_to_teacher_dashboard(): void
    {
        $teacher = User::factory()->create([
            'email' => 'guru@putraharapan.sch.id',
            'role' => 'teacher',
            'password' => bcrypt('password'),
        ]);

        $response = $this->post('/login', [
            'login' => 'guru@putraharapan.sch.id',
            'password' => 'password',
        ]);

        $this->assertAuthenticatedAs($teacher);
        $response->assertRedirect(route('teacher.dashboard'));
    }

    public function test_student_can_authenticate_with_identifier_and_is_redirected_to_student_dashboard(): void
    {
        $student = User::factory()->create([
            'identifier' => '0071234501',
            'role' => 'student',
            'password' => bcrypt('password'),
        ]);

        $response = $this->post('/login', [
            'login' => '0071234501',
            'password' => 'password',
        ]);

        $this->assertAuthenticatedAs($student);
        $response->assertRedirect(route('student.dashboard'));
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        $user = User::factory()->create([
            'email' => 'user@example.com',
            'password' => bcrypt('password'),
        ]);

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'wrong-password',
        ]);

        $this->assertGuest();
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
