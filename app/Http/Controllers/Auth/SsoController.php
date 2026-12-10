<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Auth\SsoService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class SsoController extends Controller
{
    public function __construct(
        private readonly SsoService $ssoService,
    ) {}

    /**
     * Redirect the user to the SSO authorization endpoint.
     */
    public function redirect(Request $request): RedirectResponse
    {
        if (! $this->ssoService->isConfigured()) {
            return redirect()->route('login')->with('warning', 'SSO belum diaktifkan atau dikonfigurasi di server ini.');
        }

        $state = Str::random(40);
        $nonce = Str::random(40);

        $request->session()->put('sso_state', $state);
        $request->session()->put('sso_nonce', $nonce);
        $request->session()->save();

        return redirect()->away($this->ssoService->buildAuthorizationUrl($state, $nonce));
    }

    /**
     * Handle the OIDC callback from the SSO portal.
     */
    public function callback(Request $request): RedirectResponse
    {
        if ($request->filled('error')) {
            return redirect()->route('login')->with(
                'error',
                $request->string('error_description')->value() ?: 'Autentikasi SSO dibatalkan atau ditolak.'
            );
        }

        // Handle post-logout redirect from SSO back to /auth/callback
        if (! $request->filled('code') && ! $request->session()->has('sso_state')) {
            return redirect()->route('login')->with('info', 'Anda telah berhasil keluar dari sistem.');
        }

        $expectedState = $request->session()->pull('sso_state');
        $expectedNonce = $request->session()->pull('sso_nonce');
        $incomingState = $request->string('state')->value();

        if (! is_string($expectedState) || $expectedState === '' || ! hash_equals($expectedState, $incomingState)) {
            return redirect()->route('login')->with('error', 'Sesi login SSO tidak valid atau kedaluwarsa. Silakan coba lagi.');
        }

        $code = $request->string('code')->value();
        if ($code === '') {
            return redirect()->route('login')->with('error', 'Kode otorisasi SSO tidak ditemukan.');
        }

        try {
            $tokenResponse = $this->ssoService->exchangeCode($code);

            if (empty($tokenResponse['id_token'])) {
                return redirect()->route('login')->with('error', 'ID Token tidak diterima dari server SSO.');
            }

            $claims = $this->ssoService->verifyIdToken((string) $tokenResponse['id_token'], is_string($expectedNonce) ? $expectedNonce : null);

            // Merge UserInfo claims if role/mdm claims were not included in id_token
            if (empty($claims['role']) && empty($claims['roles']) && ! empty($tokenResponse['access_token'])) {
                $userInfo = $this->ssoService->fetchUserInfo((string) $tokenResponse['access_token']);
                $claims = array_merge($userInfo, $claims);
            }

            $user = $this->ssoService->syncUserFromClaims($claims);

            Auth::login($user, true);
            $request->session()->regenerate();
            $request->session()->put('active_role', $user->role instanceof UserRole ? $user->role->value : (string) $user->role);
            $request->session()->put('logged_in_via_sso', true);

            return redirect()->intended(route($this->dashboardRouteFor($user->activeRole())));
        } catch (Throwable $e) {
            Log::error('Gagal memproses callback SSO.', [
                'error' => $e->getMessage(),
            ]);

            return redirect()->route('login')->with('error', $e->getMessage() ?: 'Gagal masuk melalui SSO.');
        }
    }

    /**
     * Switch the active LMS role for multi-role users without logging out.
     */
    public function switchRole(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (! $user) {
            return redirect()->route('login');
        }

        $targetRole = $request->string('role')->value();
        $allowedRoles = $user->availableLmsRoles();

        if (! in_array($targetRole, $allowedRoles, true)) {
            return back()->with('error', 'Anda tidak memiliki izin untuk beralih ke peran tersebut.');
        }

        $request->session()->put('active_role', $targetRole);
        $roleEnum = UserRole::tryFrom($targetRole);

        return redirect()->route($this->dashboardRouteFor($roleEnum))
            ->with('success', 'Berhasil beralih ke peran '.$roleEnum?->label().'.');
    }

    /**
     * Local-only development login bypass (never active in production).
     */
    public function devLogin(Request $request): RedirectResponse
    {
        abort_unless(app()->isLocal(), 404);

        $email = $request->string('email')->value();
        $user = User::where('email', $email)->first();

        if (! $user) {
            return redirect()->route('login')->with('error', 'Akun dev tidak ditemukan.');
        }

        Auth::login($user, true);
        $request->session()->regenerate();
        $request->session()->put('active_role', $user->role instanceof UserRole ? $user->role->value : (string) $user->role);

        return redirect()->route($this->dashboardRouteFor($user->activeRole()));
    }

    /**
     * Log out locally and optionally redirect to SSO RP-Initiated Logout.
     */
    public function logout(Request $request): Response
    {
        $viaSso = (bool) $request->session()->get('logged_in_via_sso', false);

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        if ($viaSso && $this->ssoService->isConfigured()) {
            $logoutUrl = $this->ssoService->buildLogoutUrl($this->ssoService->redirectUri());

            if ($request->header('X-Inertia')) {
                return Inertia::location($logoutUrl);
            }

            return redirect()->away($logoutUrl);
        }

        return redirect()->route('login')->with('info', 'Anda telah berhasil keluar dari sistem.');
    }

    protected function dashboardRouteFor(?UserRole $role): string
    {
        return match ($role) {
            UserRole::YayasanAdmin, UserRole::SchoolAdmin => 'admin.dashboard',
            UserRole::Teacher => 'teacher.dashboard',
            UserRole::Student => 'student.dashboard',
            default => 'login',
        };
    }
}
