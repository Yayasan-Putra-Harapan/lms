<?php

namespace Tests\Feature;

use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminSubjectManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_school_admin_can_view_subjects_index_filtered_by_their_school(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($adminSmp)->get('/admin/subjects');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Subjects/Index')
            ->where('isYayasanAdmin', false)
            ->has('subjects', 6) // 6 mapel SMP
            ->where('summary.total_subjects', 6)
            ->has('subjects.0.teachers')
            ->has('subjects.0.classes')
            ->has('subjects.0.assignments')
        );
    }

    public function test_yayasan_admin_can_view_all_subjects_across_schools(): void
    {
        $adminYayasan = User::where('email', 'admin.yayasan@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($adminYayasan)->get('/admin/subjects');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Subjects/Index')
            ->where('isYayasanAdmin', true)
            ->has('subjects', 13) // 6 SMP + 7 SMA
            ->where('summary.total_subjects', 13)
        );
    }

    public function test_admin_can_create_new_subject(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();

        $payload = [
            'name' => 'Pendidikan Jasmani & Kesehatan',
            'code' => 'pjok-smp',
        ];

        $response = $this->actingAs($adminSmp)->post('/admin/subjects', $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('subjects', [
            'name' => 'Pendidikan Jasmani & Kesehatan',
            'code' => 'PJOK-SMP',
            'school_id' => $adminSmp->school_id,
        ]);
    }

    public function test_admin_cannot_create_subject_with_duplicate_code(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();

        $payload = [
            'name' => 'Matematika Tambahan',
            'code' => 'MTK-SMP', // Sudah ada
        ];

        $response = $this->actingAs($adminSmp)->post('/admin/subjects', $payload);

        $response->assertSessionHasErrors(['code']);
    }

    public function test_admin_can_update_subject_name_and_code(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $subjectMtk = Subject::where('code', 'MTK-SMP')->firstOrFail();

        $payload = [
            'name' => 'Matematika Terapan',
            'code' => 'MTK-SMP-REV',
        ];

        $response = $this->actingAs($adminSmp)->put("/admin/subjects/{$subjectMtk->id}", $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $subjectMtk->refresh();
        $this->assertEquals('Matematika Terapan', $subjectMtk->name);
        $this->assertEquals('MTK-SMP-REV', $subjectMtk->code);
    }

    public function test_school_admin_cannot_update_subject_from_another_school(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $subjectSma = Subject::where('code', 'FIS-SMA')->firstOrFail();

        $payload = [
            'name' => 'Fisika Kuantum',
            'code' => 'FIS-SMA',
        ];

        $response = $this->actingAs($adminSmp)->put("/admin/subjects/{$subjectSma->id}", $payload);

        $response->assertStatus(403);
    }

    public function test_non_admin_cannot_access_admin_subject_management(): void
    {
        $teacher = User::where('email', 'budi.guru@putraharapan.sch.id')->firstOrFail();
        $student = User::where('email', 'andi.siswa@putraharapan.sch.id')->firstOrFail();

        $this->actingAs($teacher)
            ->get('/admin/subjects')
            ->assertRedirect(route('teacher.dashboard'));

        $this->actingAs($student)
            ->get('/admin/subjects')
            ->assertRedirect(route('student.dashboard'));
    }
}
