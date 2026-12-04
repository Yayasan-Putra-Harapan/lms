<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\School;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MdmHybridAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.mdm.base_url' => 'https://mdm.putraharapan.my.id/api',
            'services.mdm.auth_enabled' => true,
            'services.mdm.timeout' => 5,
            'services.mdm.verify_ssl' => true,
        ]);
    }

    public function test_user_can_login_via_mdm_hybrid_auth_and_syncs_profile(): void
    {
        $school = School::create([
            'mdm_id' => 101,
            'kode_unit' => 'SMP-01',
            'nama_unit' => 'SMP Putra Harapan',
            'is_aktif' => true,
        ]);

        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/auth/login' => Http::response([
                'status' => 'success',
                'message' => 'Autentikasi berhasil.',
                'data' => [
                    'token' => 'sk-test-user-token',
                    'token_type' => 'Bearer',
                    'user' => [
                        'id' => 910,
                        'name' => 'Siti Guru',
                        'username' => 'siti.guru',
                        'email' => 'siti.guru@putraharapan.sch.id',
                        'role' => 'guru',
                        'unit_id' => 101,
                        'is_aktif' => true,
                        'karyawan_id' => 210,
                        'karyawan' => ['nip' => '199002022018012001'],
                        'siswa_id' => null,
                        'orang_tua_id' => null,
                    ],
                ],
            ], 200),
        ]);

        $response = $this->post('/login', [
            'login' => 'siti.guru@putraharapan.sch.id',
            'password' => 'secret-mdm-pass',
        ]);

        $response->assertRedirect(route('teacher.dashboard'));
        $this->assertAuthenticated();

        $user = User::where('mdm_id', 910)->firstOrFail();
        $this->assertSame(UserRole::Teacher, $user->role);
        $this->assertSame($school->id, $user->school_id);
        $this->assertSame('199002022018012001', $user->identifier);
    }

    public function test_mdm_invalid_credentials_fail_login(): void
    {
        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/auth/login' => Http::response([
                'status' => 'error',
                'message' => 'Kredensial yang diberikan tidak cocok dengan data kami.',
            ], 401),
        ]);

        $response = $this->post('/login', [
            'login' => 'siti.guru@putraharapan.sch.id',
            'password' => 'wrong-password',
        ]);

        $response->assertSessionHasErrors('login');
        $this->assertGuest();
    }

    public function test_local_only_user_without_mdm_id_can_still_login_locally(): void
    {
        User::create([
            'name' => 'Admin Lokal',
            'email' => 'lokal@putraharapan.sch.id',
            'password' => Hash::make('password'),
            'role' => UserRole::YayasanAdmin,
            'mdm_id' => null,
            'is_aktif' => true,
        ]);

        Http::fake();

        $response = $this->post('/login', [
            'login' => 'lokal@putraharapan.sch.id',
            'password' => 'password',
        ]);

        $response->assertRedirect(route('admin.dashboard'));
        $this->assertAuthenticated();
        Http::assertNothingSent();
    }

    public function test_inactive_mdm_user_is_blocked_from_login(): void
    {
        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/auth/login' => Http::response([
                'status' => 'success',
                'data' => [
                    'token' => 'sk-test-inactive',
                    'token_type' => 'Bearer',
                    'user' => [
                        'id' => 911,
                        'name' => 'Nonaktif User',
                        'username' => 'nonaktif',
                        'email' => 'nonaktif@putraharapan.sch.id',
                        'role' => 'siswa',
                        'unit_id' => null,
                        'is_aktif' => false,
                        'karyawan_id' => null,
                        'siswa_id' => 311,
                        'orang_tua_id' => null,
                    ],
                ],
            ], 200),
        ]);

        $response = $this->post('/login', [
            'login' => 'nonaktif@putraharapan.sch.id',
            'password' => 'password',
        ]);

        $response->assertSessionHasErrors('login');
        $this->assertGuest();
    }

    public function test_cached_mdm_user_can_login_via_local_fallback_when_mdm_is_down(): void
    {
        $school = School::create([
            'mdm_id' => 101,
            'kode_unit' => 'SMP-01',
            'nama_unit' => 'SMP Putra Harapan',
            'is_aktif' => true,
        ]);

        // 1. Login pertama saat MDM normal -> password lokal tersimpan sebagai hash
        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/auth/login' => Http::response([
                'status' => 'success',
                'data' => [
                    'token' => 'sk-test-token',
                    'token_type' => 'Bearer',
                    'user' => [
                        'id' => 920,
                        'name' => 'Kepala SMP',
                        'username' => 'kepala.smp',
                        'email' => 'kepala.smp@putraharapan.sch.id',
                        'role' => 'kepala_sekolah',
                        'unit_id' => 101,
                        'is_aktif' => true,
                        'karyawan_id' => 220,
                        'karyawan' => ['nip' => '198001012010011001'],
                        'siswa_id' => null,
                        'orang_tua_id' => null,
                    ],
                ],
            ], 200),
        ]);

        $this->post('/login', [
            'login' => 'kepala.smp@putraharapan.sch.id',
            'password' => 'mdm-password-123',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertSame(UserRole::SchoolAdmin, User::where('mdm_id', 920)->value('role'));
        $this->post('/logout');

        // 2. Saat MDM gangguan (500), user tetap bisa masuk dengan password yang sama via fallback lokal
        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/auth/login' => Http::response(['message' => 'Server Error'], 500),
        ]);

        $this->post('/login', [
            'login' => 'kepala.smp@putraharapan.sch.id',
            'password' => 'mdm-password-123',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticated();
    }
}
