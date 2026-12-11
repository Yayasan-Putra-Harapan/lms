<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SsoAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.sso.base_url' => 'https://sso.putraharapan.my.id',
            'services.sso.internal_url' => 'https://sso.putraharapan.my.id',
            'services.sso.client_id' => 'lms-client-id',
            'services.sso.client_secret' => 'lms-client-secret',
            'services.sso.redirect' => 'https://lms.putraharapan.my.id/auth/callback',
            'services.sso.scope' => 'openid profile email mdm',
        ]);
    }

    public function test_sso_redirect_sends_user_to_authorize_endpoint_with_state_and_nonce(): void
    {
        $response = $this->get(route('sso.redirect'));

        $response->assertRedirect();
        $location = $response->headers->get('Location');

        $this->assertNotNull($location);
        $this->assertStringStartsWith('https://sso.putraharapan.my.id/oauth/authorize?', $location);
        $this->assertStringContainsString('client_id=lms-client-id', $location);
        $this->assertStringContainsString('scope=openid+profile+email+mdm', $location);
        $this->assertNotEmpty(session('sso_state'));
        $this->assertNotEmpty(session('sso_nonce'));
    }

    public function test_sso_callback_verifies_id_token_without_kid_maps_multi_roles_and_logs_in(): void
    {
        Cache::forget('sso:jwks');

        $this->mock(MdmMasterDataService::class, function ($mock): void {
            $mock->shouldReceive('findUserById')->with(42)->andReturn([
                'id' => 42,
                'karyawan_id' => 101,
                'siswa_id' => null,
            ]);
            $mock->shouldReceive('findUnit')->with(3)->andReturn([
                'id' => 3,
                'nama_unit' => 'SMP Putra Harapan',
                'jenjang' => 'SMP',
            ]);
        });

        [$privateKey, $jwk] = $this->generateRsaKeyPairAndJwk();
        $nonce = 'test-nonce-123';
        $state = 'test-state-456';

        $idToken = $this->signJwt([
            'alg' => 'RS256',
            'typ' => 'JWT',
            // Intentionally omit 'kid' to match SSO docs behavior
        ], [
            'iss' => 'https://sso.putraharapan.my.id',
            'aud' => 'lms-client-id',
            'sub' => '42',
            'name' => 'Drs. Ahmad Kepala',
            'email' => 'ahmad@putraharapan.sch.id',
            'role' => 'kepala_sekolah',
            'roles' => ['kepala_sekolah', 'guru'],
            'unit_id' => 3,
            'is_aktif' => true,
            'nonce' => $nonce,
            'iat' => time(),
            'exp' => time() + 300,
        ], $privateKey);

        Http::fake([
            'https://sso.putraharapan.my.id/oauth/token' => Http::response([
                'token_type' => 'Bearer',
                'expires_in' => 900,
                'access_token' => 'fake-access-token',
                'id_token' => $idToken,
            ], 200),
            'https://sso.putraharapan.my.id/.well-known/jwks.json' => Http::response([
                'keys' => [$jwk],
            ], 200),
        ]);

        $response = $this->withSession([
            'sso_state' => $state,
            'sso_nonce' => $nonce,
        ])->get(route('sso.callback', [
            'code' => 'auth-code-123',
            'state' => $state,
        ]));

        $response->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticated();
        /** @var User $user */
        $user = User::where('sso_sub', '42')->firstOrFail();
        $this->assertSame(UserRole::SchoolAdmin, $user->role);
        $this->assertSame(['school_admin', 'teacher'], $user->availableLmsRoles());
        $this->assertSame(3, $user->school_id);
        $this->assertSame(101, $user->mdm_karyawan_id);
        $this->assertSame('school_admin', session('active_role'));
    }

    public function test_multi_role_user_can_switch_role_and_access_corresponding_portal(): void
    {
        $user = User::factory()->create([
            'sso_sub' => '99',
            'role' => UserRole::SchoolAdmin,
            'available_roles' => ['school_admin', 'teacher'],
            'is_aktif' => true,
        ]);

        $this->actingAs($user)
            ->withSession(['active_role' => 'school_admin'])
            ->post(route('auth.switch-role'), ['role' => 'teacher'])
            ->assertRedirect(route('teacher.dashboard'));

        $this->assertSame('teacher', session('active_role'));
        $this->assertSame(UserRole::Teacher, $user->fresh()->activeRole());

        // Switching to an unassigned role is blocked
        $this->actingAs($user)
            ->withSession(['active_role' => 'teacher'])
            ->post(route('auth.switch-role'), ['role' => 'yayasan_admin'])
            ->assertRedirect();

        $this->assertSame('teacher', session('active_role'));
    }

    public function test_sso_logout_redirects_to_end_session_endpoint(): void
    {
        $user = User::factory()->create([
            'sso_sub' => '77',
            'role' => UserRole::Student,
            'is_aktif' => true,
        ]);

        $response = $this->actingAs($user)
            ->withSession(['logged_in_via_sso' => true])
            ->post(route('logout'));

        $this->assertGuest();
        $response->assertRedirect();
        $location = $response->headers->get('Location');
        $this->assertNotNull($location);
        $this->assertStringStartsWith('https://sso.putraharapan.my.id/oauth/logout?', $location);
        $this->assertStringContainsString('client_id=lms-client-id', $location);
    }

    public function test_dev_login_is_disabled_outside_local_environment(): void
    {
        $this->assertSame('testing', app()->environment());

        $this->get('/dev-login?email=budi.guru@putraharapan.sch.id')
            ->assertNotFound();
    }

    /**
     * @return array{0: \OpenSSLAsymmetricKey, 1: array<string, string>}
     */
    private function generateRsaKeyPairAndJwk(): array
    {
        $config = [
            'private_key_bits' => 2048,
            'private_key_type' => OPENSSL_KEYTYPE_RSA,
        ];

        $opensslCnf = dirname(PHP_BINARY).DIRECTORY_SEPARATOR.'extras'.DIRECTORY_SEPARATOR.'ssl'.DIRECTORY_SEPARATOR.'openssl.cnf';
        if (file_exists($opensslCnf)) {
            $config['config'] = $opensslCnf;
        }

        $privateKey = openssl_pkey_new($config);

        $this->assertNotFalse($privateKey, 'OpenSSL failed to generate RSA keypair: '.openssl_error_string());

        $details = openssl_pkey_get_details($privateKey);

        $jwk = [
            'kty' => 'RSA',
            'alg' => 'RS256',
            'use' => 'sig',
            'n' => $this->base64UrlEncode($details['rsa']['n']),
            'e' => $this->base64UrlEncode($details['rsa']['e']),
        ];

        return [$privateKey, $jwk];
    }

    /**
     * @param  array<string, mixed>  $header
     * @param  array<string, mixed>  $payload
     */
    private function signJwt(array $header, array $payload, \OpenSSLAsymmetricKey $privateKey): string
    {
        $segments = [
            $this->base64UrlEncode((string) json_encode($header)),
            $this->base64UrlEncode((string) json_encode($payload)),
        ];

        $signingInput = implode('.', $segments);
        openssl_sign($signingInput, $signature, $privateKey, OPENSSL_ALGO_SHA256);
        $segments[] = $this->base64UrlEncode($signature);

        return implode('.', $segments);
    }

    private function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }
}
