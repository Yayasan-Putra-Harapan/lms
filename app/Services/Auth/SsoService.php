<?php

namespace App\Services\Auth;

use App\Enums\UserRole;
use App\Models\User;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class SsoService
{
    public function __construct(
        private readonly MdmMasterDataService $mdmMasterData,
    ) {}

    public function isConfigured(): bool
    {
        return filled(config('services.sso.client_id'))
            && filled(config('services.sso.client_secret'));
    }

    public function redirectUri(): string
    {
        $configured = config('services.sso.redirect');

        if (filled($configured)) {
            return (string) $configured;
        }

        return url('/auth/callback');
    }

    /**
     * Build the authorization URL for OIDC Authorization Code Flow.
     */
    public function buildAuthorizationUrl(string $state, string $nonce): string
    {
        $query = http_build_query([
            'response_type' => 'code',
            'client_id' => config('services.sso.client_id'),
            'redirect_uri' => $this->redirectUri(),
            'scope' => config('services.sso.scope', 'openid profile email mdm'),
            'state' => $state,
            'nonce' => $nonce,
        ]);

        return config('services.sso.base_url').'/oauth/authorize?'.$query;
    }

    /**
     * Build the RP-Initiated Logout URL for SSO.
     */
    public function buildLogoutUrl(?string $postLogoutRedirectUri = null): string
    {
        $params = [
            'client_id' => config('services.sso.client_id'),
        ];

        if (filled($postLogoutRedirectUri)) {
            $params['post_logout_redirect_uri'] = $postLogoutRedirectUri;
        }

        return config('services.sso.base_url').'/oauth/logout?'.http_build_query($params);
    }

    /**
     * Exchange authorization code for tokens using server-to-server call.
     *
     * @return array<string, mixed>
     */
    public function exchangeCode(string $code): array
    {
        $response = Http::asForm()
            ->withOptions(['verify' => (bool) config('services.sso.verify_ssl', true)])
            ->timeout(15)
            ->post(config('services.sso.internal_url').'/oauth/token', [
                'grant_type' => 'authorization_code',
                'client_id' => config('services.sso.client_id'),
                'client_secret' => config('services.sso.client_secret'),
                'redirect_uri' => $this->redirectUri(),
                'code' => $code,
            ]);

        $response->throw();

        return $response->json() ?? [];
    }

    /**
     * Fetch user claims from UserInfo endpoint when needed.
     *
     * @return array<string, mixed>
     */
    public function fetchUserInfo(string $accessToken): array
    {
        $response = Http::withToken($accessToken)
            ->withOptions(['verify' => (bool) config('services.sso.verify_ssl', true)])
            ->timeout(15)
            ->get(config('services.sso.internal_url').'/oauth/userinfo');

        $response->throw();

        return $response->json() ?? [];
    }

    /**
     * Verify OIDC ID Token RS256 signature against JWKS and validate standard claims.
     *
     * @return array<string, mixed>
     */
    public function verifyIdToken(string $idToken, ?string $expectedNonce = null): array
    {
        $parts = explode('.', $idToken);
        if (count($parts) !== 3) {
            throw new RuntimeException('Format ID Token tidak valid.');
        }

        [$headerB64, $payloadB64, $signatureB64] = $parts;
        $header = json_decode($this->base64UrlDecode($headerB64), true);
        $claims = json_decode($this->base64UrlDecode($payloadB64), true);
        $signature = $this->base64UrlDecode($signatureB64);

        if (! is_array($header) || ! is_array($claims)) {
            throw new RuntimeException('Payload ID Token tidak dapat dibaca.');
        }

        if (($header['alg'] ?? '') !== 'RS256') {
            throw new RuntimeException('Algoritma ID Token tidak didukung.');
        }

        $signingInput = "{$headerB64}.{$payloadB64}";
        $kid = isset($header['kid']) && is_string($header['kid']) && $header['kid'] !== '' ? $header['kid'] : null;

        if (! $this->verifyWithJwks($signingInput, $signature, $kid, false)) {
            // Refresh JWKS once in case of key rotation
            if (! $this->verifyWithJwks($signingInput, $signature, $kid, true)) {
                throw new RuntimeException('Tanda tangan ID Token tidak valid.');
            }
        }

        $expectedIssuer = rtrim((string) config('services.sso.base_url'), '/');
        $actualIssuer = rtrim((string) ($claims['iss'] ?? ''), '/');
        if ($actualIssuer === '' || $actualIssuer !== $expectedIssuer) {
            throw new RuntimeException('Issuer ID Token tidak cocok.');
        }

        $expectedAudience = (string) config('services.sso.client_id');
        $aud = $claims['aud'] ?? null;
        $audValid = is_array($aud)
            ? in_array($expectedAudience, $aud, true)
            : ((string) $aud === $expectedAudience);

        if (! $audValid) {
            throw new RuntimeException('Audience ID Token tidak cocok.');
        }

        $exp = (int) ($claims['exp'] ?? 0);
        if ($exp < (time() - 60)) {
            throw new RuntimeException('ID Token sudah kedaluwarsa.');
        }

        if ($expectedNonce !== null) {
            $tokenNonce = (string) ($claims['nonce'] ?? '');
            if ($tokenNonce === '' || ! hash_equals($expectedNonce, $tokenNonce)) {
                throw new RuntimeException('Nonce ID Token tidak cocok.');
            }
        }

        if (empty($claims['sub'])) {
            throw new RuntimeException('Klaim sub tidak ditemukan pada ID Token.');
        }

        return $claims;
    }

    /**
     * Map SSO/MDM roles into LMS UserRole values.
     *
     * @param  array<string, mixed>  $claims
     * @return array<int, UserRole>
     */
    public function mapRoles(array $claims): array
    {
        $rawRoles = [];

        if (! empty($claims['role']) && is_string($claims['role'])) {
            $rawRoles[] = $claims['role'];
        }

        if (! empty($claims['roles'])) {
            if (is_array($claims['roles'])) {
                foreach ($claims['roles'] as $r) {
                    if (is_string($r)) {
                        $rawRoles[] = $r;
                    }
                }
            } elseif (is_string($claims['roles'])) {
                $rawRoles[] = $claims['roles'];
            }
        }

        $hasUnit = ! empty($claims['unit_id']);
        $mapped = [];

        foreach ($rawRoles as $raw) {
            $normalized = strtolower(trim($raw));
            $lmsRole = match ($normalized) {
                'superadmin', 'ketua_yayasan', 'yayasan_admin' => UserRole::YayasanAdmin,
                'kepala_sekolah', 'school_admin' => UserRole::SchoolAdmin,
                'admin' => $hasUnit ? UserRole::SchoolAdmin : UserRole::YayasanAdmin,
                'guru', 'teacher' => UserRole::Teacher,
                'siswa', 'student' => UserRole::Student,
                default => null,
            };

            if ($lmsRole !== null && ! in_array($lmsRole, $mapped, true)) {
                $mapped[] = $lmsRole;
            }
        }

        return $mapped;
    }

    /**
     * Upsert local user record from verified SSO claims.
     *
     * @param  array<string, mixed>  $claims
     */
    public function syncUserFromClaims(array $claims): User
    {
        if (array_key_exists('is_aktif', $claims) && $claims['is_aktif'] === false) {
            throw new RuntimeException('Akun Anda berstatus non-aktif. Silakan hubungi administrator.');
        }

        $mappedRoles = $this->mapRoles($claims);
        if ($mappedRoles === []) {
            throw new RuntimeException('Akun Anda tidak memiliki peran yang diizinkan mengakses LMS.');
        }

        $sub = (string) $claims['sub'];
        $email = isset($claims['email']) && is_string($claims['email']) && $claims['email'] !== ''
            ? $claims['email']
            : "{$sub}@sso.local";

        $unitId = isset($claims['unit_id']) ? (int) $claims['unit_id'] : null;

        $mdmUser = is_numeric($sub) ? $this->mdmMasterData->findUserById((int) $sub) : null;
        $karyawanId = $claims['karyawan_id'] ?? $mdmUser['karyawan_id'] ?? null;
        $siswaId = $claims['siswa_id'] ?? $mdmUser['siswa_id'] ?? null;
        $orangTuaId = $claims['orang_tua_id'] ?? $mdmUser['orang_tua_id'] ?? null;
        $identifier = $mdmUser['karyawan']['nip']
            ?? $mdmUser['siswa']['nisn']
            ?? $mdmUser['siswa']['nis']
            ?? null;

        $user = User::where('sso_sub', $sub)->first()
            ?? User::where('email', $email)->first()
            ?? new User;

        $primaryRole = $mappedRoles[0];
        $availableValues = array_map(fn (UserRole $r): string => $r->value, $mappedRoles);

        $user->fill([
            'sso_sub' => $sub,
            'name' => (string) ($claims['name'] ?? $claims['nickname'] ?? 'Pengguna LMS'),
            'username' => isset($claims['username']) && is_string($claims['username']) ? $claims['username'] : $user->username,
            'email' => $email,
            'role' => $primaryRole,
            'available_roles' => $availableValues,
            'school_id' => $primaryRole === UserRole::YayasanAdmin ? null : ($unitId ?? $user->school_id),
            'mdm_karyawan_id' => $karyawanId !== null ? (int) $karyawanId : $user->mdm_karyawan_id,
            'mdm_siswa_id' => $siswaId !== null ? (int) $siswaId : $user->mdm_siswa_id,
            'mdm_orang_tua_id' => $orangTuaId !== null ? (int) $orangTuaId : $user->mdm_orang_tua_id,
            'identifier' => $identifier !== null ? (string) $identifier : $user->identifier,
            'is_aktif' => (bool) ($claims['is_aktif'] ?? true),
        ]);

        $user->save();

        return $user;
    }

    protected function verifyWithJwks(string $signingInput, string $signature, ?string $kid, bool $forceRefresh): bool
    {
        if ($forceRefresh) {
            Cache::forget('sso:jwks');
        }

        $jwks = Cache::remember('sso:jwks', 3600, function (): array {
            $response = Http::withOptions(['verify' => (bool) config('services.sso.verify_ssl', true)])
                ->timeout(10)
                ->get(config('services.sso.internal_url').'/.well-known/jwks.json');

            $response->throw();

            return $response->json() ?? [];
        });

        $keys = $jwks['keys'] ?? [];
        if (! is_array($keys) || $keys === []) {
            return false;
        }

        $selectedJwk = null;
        if ($kid !== null) {
            foreach ($keys as $jwk) {
                if (($jwk['kid'] ?? null) === $kid) {
                    $selectedJwk = $jwk;
                    break;
                }
            }
        }

        // Fallback to first key when id_token header has no kid (documented SSO behavior)
        $selectedJwk ??= reset($keys);

        if (! is_array($selectedJwk) || ($selectedJwk['kty'] ?? '') !== 'RSA' || empty($selectedJwk['n']) || empty($selectedJwk['e'])) {
            return false;
        }

        $pem = $this->jwkToPem($selectedJwk['n'], $selectedJwk['e']);
        $publicKey = openssl_pkey_get_public($pem);

        if ($publicKey === false) {
            return false;
        }

        return openssl_verify($signingInput, $signature, $publicKey, OPENSSL_ALGO_SHA256) === 1;
    }

    /**
     * Convert RSA JWK modulus (n) and exponent (e) into X.509 PEM public key.
     */
    protected function jwkToPem(string $nB64, string $eB64): string
    {
        $modulus = $this->base64UrlDecode($nB64);
        $exponent = $this->base64UrlDecode($eB64);

        // Prepend 0x00 if MSB is set so ASN.1 INTEGER stays positive
        if (ord($modulus[0]) > 0x7F) {
            $modulus = "\x00".$modulus;
        }
        if (ord($exponent[0]) > 0x7F) {
            $exponent = "\x00".$exponent;
        }

        $modulusDer = "\x02".$this->asn1Length(strlen($modulus)).$modulus;
        $exponentDer = "\x02".$this->asn1Length(strlen($exponent)).$exponent;
        $rsaPubKey = "\x30".$this->asn1Length(strlen($modulusDer.$exponentDer)).$modulusDer.$exponentDer;

        // rsaEncryption OID: 1.2.840.113549.1.1.1 + NULL
        $algorithmIdentifier = "\x30\x0d\x06\x09\x2a\x86\x48\x86\xf7\x0d\x01\x01\x01\x05\x00";
        $bitString = "\x03".$this->asn1Length(strlen($rsaPubKey) + 1)."\x00".$rsaPubKey;
        $subjectPublicKeyInfo = "\x30".$this->asn1Length(strlen($algorithmIdentifier.$bitString)).$algorithmIdentifier.$bitString;

        return "-----BEGIN PUBLIC KEY-----\n".chunk_split(base64_encode($subjectPublicKeyInfo), 64, "\n")."-----END PUBLIC KEY-----\n";
    }

    protected function asn1Length(int $length): string
    {
        if ($length < 128) {
            return chr($length);
        }

        $temp = ltrim(pack('N', $length), "\x00");

        return chr(0x80 | strlen($temp)).$temp;
    }

    protected function base64UrlDecode(string $data): string
    {
        $remainder = strlen($data) % 4;
        if ($remainder > 0) {
            $data .= str_repeat('=', 4 - $remainder);
        }

        return base64_decode(strtr($data, '-_', '+/')) ?: '';
    }
}
