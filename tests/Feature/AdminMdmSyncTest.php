<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\School;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AdminMdmSyncTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.mdm.base_url' => 'https://mdm.putraharapan.my.id/api',
            'services.mdm.token' => 'sk-yayasan-ph-test-token',
            'services.mdm.timeout' => 5,
            'services.mdm.verify_ssl' => true,
        ]);
    }

    public function test_yayasan_admin_can_view_mdm_sync_page(): void
    {
        $admin = User::factory()->create(['role' => UserRole::YayasanAdmin]);

        $response = $this->actingAs($admin)->get('/admin/mdm-sync');

        $response->assertOk();
    }

    public function test_non_yayasan_admin_cannot_access_mdm_sync_page(): void
    {
        $school = School::create(['kode_unit' => 'SMP-01', 'nama_unit' => 'SMP Putra Harapan']);
        $schoolAdmin = User::factory()->create(['role' => UserRole::SchoolAdmin, 'school_id' => $school->id]);
        $teacher = User::factory()->create(['role' => UserRole::Teacher, 'school_id' => $school->id]);

        $this->actingAs($schoolAdmin)->get('/admin/mdm-sync')->assertForbidden();
        $this->actingAs($teacher)->get('/admin/mdm-sync')->assertRedirect();
    }

    public function test_yayasan_admin_can_check_connection_and_run_entity_sync(): void
    {
        $admin = User::factory()->create(['role' => UserRole::YayasanAdmin]);

        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/auth/me' => Http::response([
                'status' => 'success',
                'data' => ['id' => 1, 'name' => 'Administrator Yayasan'],
            ], 200),
            'https://mdm.putraharapan.my.id/api/v1/units*' => Http::response([
                'data' => [[
                    'id' => 101,
                    'kode_unit' => 'SMP-01',
                    'nama_unit' => 'SMP Putra Harapan',
                    'jenjang' => 'SMP',
                    'is_aktif' => true,
                ]],
                'meta' => ['current_page' => 1, 'last_page' => 1],
            ], 200),
        ]);

        $this->actingAs($admin)
            ->post('/admin/mdm-sync/check')
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->actingAs($admin)
            ->post('/admin/mdm-sync/run', ['entity' => 'units'])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('schools', ['mdm_id' => 101, 'kode_unit' => 'SMP-01']);
        $this->assertDatabaseHas('mdm_sync_logs', [
            'entity' => 'units',
            'triggered_by' => $admin->id,
            'trigger_type' => 'manual',
            'status' => 'success',
        ]);
    }
}
