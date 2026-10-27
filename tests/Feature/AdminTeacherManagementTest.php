<?php

namespace Tests\Feature;

use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminTeacherManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_school_admin_sees_teachers_of_their_school_on_dashboard(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($adminSmp)->get('/admin/dashboard');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', false)
            ->has('teachers', 3) // 3 guru SMP
            ->where('teachers.0.name', 'Budi Santoso, S.Pd.')
            ->where('teachers.0.is_homeroom', true)
            ->where('teachers.0.homeroom_class.name', 'Kelas 7-A')
            ->where('teachers.0.teaching_subjects.0', 'Matematika')
        );
    }

    public function test_yayasan_admin_sees_all_teachers_across_schools_on_dashboard(): void
    {
        $adminYayasan = User::where('email', 'admin.yayasan@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($adminYayasan)->get('/admin/dashboard');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('isYayasanAdmin', true)
            ->has('teachers', 6) // 3 SMP + 3 SMA
        );
    }

    public function test_admin_can_access_teacher_management_index_page(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($adminSmp)->get('/admin/teachers');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Teachers/Index')
            ->where('isYayasanAdmin', false)
            ->has('teachers', 3)
            ->has('availableClasses')
            ->has('availableSubjects')
            ->where('summary.total_teachers', 3)
            ->where('summary.total_homeroom', 3)
            ->where('summary.total_subject_only', 0)
        );
    }

    public function test_admin_can_store_new_teacher_with_homeroom_and_teaching_assignments(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $class8A = StudentClass::where('name', 'Kelas 8-A')->firstOrFail();
        $subjectBin = Subject::where('code', 'BIN-SMP')->firstOrFail();

        $payload = [
            'name' => 'Bambang Pamungkas, M.Pd.',
            'email' => 'bambang.guru@putraharapan.sch.id',
            'identifier' => '199201012019011007',
            'password' => 'secret123',
            'homeroom_class_id' => $class8A->id,
            'assignments' => [
                [
                    'subject_id' => $subjectBin->id,
                    'class_id' => $class8A->id,
                ],
            ],
        ];

        $response = $this->actingAs($adminSmp)->post('/admin/teachers', $payload);

        $response->assertRedirect(route('admin.teachers.index'));
        $response->assertSessionHas('success');

        $newTeacher = User::where('email', 'bambang.guru@putraharapan.sch.id')->firstOrFail();
        $this->assertEquals('Bambang Pamungkas, M.Pd.', $newTeacher->name);
        $this->assertEquals($adminSmp->school_id, $newTeacher->school_id);

        // Assert wali kelas 8-A updated
        $this->assertEquals($newTeacher->id, $class8A->fresh()->homeroom_teacher_id);

        // Assert teaching assignments created
        $this->assertDatabaseHas('class_subject_teacher', [
            'teacher_id' => $newTeacher->id,
            'subject_id' => $subjectBin->id,
            'student_class_id' => $class8A->id,
        ]);
    }

    public function test_admin_can_update_teacher_identity_and_responsibilities(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $guruBudi = User::where('email', 'budi.guru@putraharapan.sch.id')->firstOrFail();
        $class7B = StudentClass::where('name', 'Kelas 7-B')->firstOrFail();
        $subjectMtk = Subject::where('code', 'MTK-SMP')->firstOrFail();

        $payload = [
            'name' => 'Budi Santoso, M.Pd.', // Update gelar
            'email' => 'budi.guru@putraharapan.sch.id',
            'identifier' => $guruBudi->identifier,
            'homeroom_class_id' => '', // Lepas peran wali kelas (hanya guru mapel)
            'assignments' => [
                [
                    'subject_id' => $subjectMtk->id,
                    'class_id' => $class7B->id,
                ],
            ],
        ];

        $response = $this->actingAs($adminSmp)->put("/admin/teachers/{$guruBudi->id}", $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertEquals('Budi Santoso, M.Pd.', $guruBudi->fresh()->name);

        // Assert bekas kelas binaan 7-A sudah tidak memiliki guruBudi sebagai wali
        $class7A = StudentClass::where('name', 'Kelas 7-A')->firstOrFail();
        $this->assertNull($class7A->fresh()->homeroom_teacher_id);

        // Assert penugasan mengajar diperbarui ke 7-B saja
        $this->assertDatabaseHas('class_subject_teacher', [
            'teacher_id' => $guruBudi->id,
            'subject_id' => $subjectMtk->id,
            'student_class_id' => $class7B->id,
        ]);
    }

    public function test_school_admin_cannot_update_teacher_from_another_school(): void
    {
        $adminSmp = User::where('email', 'admin.smp@putraharapan.sch.id')->firstOrFail();
        $guruHendroSma = User::where('email', 'hendro.guru@putraharapan.sch.id')->firstOrFail();

        $payload = [
            'name' => 'Hendro Kusumo Pembajakan',
            'email' => 'hendro.guru@putraharapan.sch.id',
            'identifier' => $guruHendroSma->identifier,
            'homeroom_class_id' => '',
            'assignments' => [],
        ];

        // Admin SMP mencoba update guru SMA
        $response = $this->actingAs($adminSmp)->put("/admin/teachers/{$guruHendroSma->id}", $payload);

        $response->assertStatus(403);
    }

    public function test_non_admin_cannot_access_admin_teacher_management(): void
    {
        $teacher = User::where('email', 'budi.guru@putraharapan.sch.id')->firstOrFail();
        $student = User::where('email', 'andi.siswa@putraharapan.sch.id')->firstOrFail();

        // Guru redirect ke teacher dashboard
        $responseTeacher = $this->actingAs($teacher)->get('/admin/teachers');
        $responseTeacher->assertRedirect(route('teacher.dashboard'));

        // Siswa redirect ke student dashboard
        $responseStudent = $this->actingAs($student)->get('/admin/teachers');
        $responseStudent->assertRedirect(route('student.dashboard'));
    }
}
