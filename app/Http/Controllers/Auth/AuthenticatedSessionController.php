<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Mdm\MdmApiClient;
use App\Services\Mdm\MdmSyncService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class AuthenticatedSessionController extends Controller
{
    public function __construct(
        private readonly MdmApiClient $mdmClient,
        private readonly MdmSyncService $mdmSyncService,
    ) {}

    /**
     * Display the login view.
     */
    public function create(): Response|RedirectResponse
    {
        if (Auth::check()) {
            $user = Auth::user();

            $targetRoute = match ($user->activeRole()) {
                UserRole::YayasanAdmin, UserRole::SchoolAdmin => 'admin.dashboard',
                UserRole::Teacher => 'teacher.dashboard',
                UserRole::Student => 'student.dashboard',
                default => 'login',
            };

            if ($targetRoute !== 'login') {
                return redirect()->route($targetRoute);
            }
        }

        return Inertia::render('Auth/Login', [
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request (supports Hybrid Auth via MDM).
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ], [
            'login.required' => 'Email atau NISN / NIP wajib diisi.',
            'password.required' => 'Password wajib diisi.',
        ]);

        $login = $request->string('login')->trim()->value();
        $password = $request->string('password')->value();
        $remember = $request->boolean('remember');

        $throttleKey = Str::transliterate(Str::lower($login).'|'.$request->ip());

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            throw ValidationException::withMessages([
                'login' => "Terlalu banyak percobaan masuk. Silakan coba lagi dalam {$seconds} detik.",
            ]);
        }

        $localUser = $this->findLocalUser($login);
        $shouldUseMdm = (bool) config('services.mdm.auth_enabled')
            && ($localUser === null || $localUser->mdm_id !== null);

        $authenticatedUser = null;

        if ($shouldUseMdm) {
            $authenticatedUser = $this->attemptMdmLogin($login, $password, $remember, $request->userAgent());
        } else {
            $authenticatedUser = $this->attemptLocalLogin($localUser, $password, $remember);
        }

        if ($authenticatedUser === null) {
            RateLimiter::hit($throttleKey);

            throw ValidationException::withMessages([
                'login' => 'Email/NISN/NIP atau password yang dimasukkan salah.',
            ]);
        }

        if (! $authenticatedUser->is_aktif) {
            Auth::guard('web')->logout();
            RateLimiter::hit($throttleKey);

            throw ValidationException::withMessages([
                'login' => 'Akun Anda berstatus non-aktif. Silakan hubungi administrator.',
            ]);
        }

        RateLimiter::clear($throttleKey);
        $request->session()->regenerate();
        $request->session()->put('active_role', $authenticatedUser->role instanceof UserRole ? $authenticatedUser->role->value : (string) $authenticatedUser->role);

        $targetRoute = match ($authenticatedUser->activeRole()) {
            UserRole::YayasanAdmin, UserRole::SchoolAdmin => 'admin.dashboard',
            UserRole::Teacher => 'teacher.dashboard',
            UserRole::Student => 'student.dashboard',
            default => 'admin.dashboard',
        };

        return redirect()->intended(route($targetRoute))->with('success', 'Selamat datang kembali, '.$authenticatedUser->name.'!');
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('info', 'Anda telah berhasil keluar dari sistem.');
    }

    protected function findLocalUser(string $login): ?User
    {
        return User::where('email', $login)
            ->orWhere('username', $login)
            ->orWhere('identifier', $login)
            ->first();
    }

    protected function attemptMdmLogin(string $login, string $password, bool $remember, ?string $deviceName): ?User
    {
        try {
            $response = $this->mdmClient->authenticate($login, $password, $deviceName);

            if ($response === null || empty($response['data']['user'])) {
                return null;
            }

            $synced = $this->mdmSyncService->upsertUserFromMdm($response['data']['user']);

            if ($synced === null) {
                throw ValidationException::withMessages([
                    'login' => 'Akun Anda tidak memiliki akses ke portal LMS.',
                ]);
            }

            $user = $synced['user'];
            $user->update(['password' => Hash::make($password)]);
            Auth::login($user, $remember);

            return $user;
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            Log::warning('Gagal menghubungi API Auth MDM, mencoba fallback lokal.', [
                'login' => $login,
                'error' => $e->getMessage(),
            ]);

            return $this->attemptLocalLogin($this->findLocalUser($login), $password, $remember);
        }
    }

    protected function attemptLocalLogin(?User $user, string $password, bool $remember): ?User
    {
        if ($user === null) {
            return null;
        }

        if (! Auth::attempt(['email' => $user->email, 'password' => $password], $remember)) {
            return null;
        }

        return Auth::user();
    }
}
