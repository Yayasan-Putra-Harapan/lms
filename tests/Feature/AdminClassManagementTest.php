<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ClassSubjectTeacher;
use App\Models\User;
use App\Services\Mdm\MdmApiClient;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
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

    public function test_admin_plotting_routes_are_disabled_because_plotting_comes_from_mdm(): void
    {
        $adminSmp = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 2,
        ]);

        $this->actingAs($adminSmp)
            ->post('/admin/classes/300/assignments', [
                'subject_id' => 10,
                'teacher_id' => 100,
            ])
            ->assertStatus(404);
    }

    public function test_mdm_guru_mapel_syncs_non_destructively_to_class_subject_teacher(): void
    {
        config([
            'services.mdm.base_url' => 'https://mdm.example.test/api',
            'services.mdm.token' => 'test-token',
        ]);

        Http::fake([
            'https://mdm.example.test/api/v1/tahun-ajaran*' => Http::response([
                'data' => [
                    ['id' => 5, 'kode' => '2026', 'nama' => '2026/2027', 'semester' => 'ganjil', 'is_aktif' => true],
                ],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/guru-mapel*' => Http::response([
                'data' => [
                    [
                        'id' => 1,
                        'kelas_id' => 163,
                        'mata_pelajaran_id' => 27,
                        'guru_id' => 23,
                        'tahun_ajaran_id' => 5,
                        'is_aktif' => true,
                        'kelas' => ['unit_id' => 4],
                    ],
                    [
                        'id' => 2,
                        'kelas_id' => 163,
                        'mata_pelajaran_id' => 28,
                        'guru_id' => 23,
                        'tahun_ajaran_id' => 5,
                        'is_aktif' => false,
                        'kelas' => ['unit_id' => 4],
                    ],
                ],
                'meta' => ['last_page' => 1],
            ], 200),
        ]);

        $mdm = new MdmMasterDataService(app(MdmApiClient::class));
        $mdm->clearCache();
        $mdm->syncClassSubjectTeachers();

        $this->assertDatabaseHas('class_subject_teacher', [
            'student_class_id' => 163,
            'subject_id' => 27,
            'teacher_id' => 23,
        ]);

        $this->assertDatabaseMissing('class_subject_teacher', [
            'student_class_id' => 163,
            'subject_id' => 28,
            'teacher_id' => 23,
        ]);
    }
}
