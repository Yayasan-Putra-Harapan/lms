<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response|RedirectResponse
    {
        if (Auth::check()) {
            $user = Auth::user();

            $targetRoute = match ($user->role) {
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
     * Handle an incoming authentication request.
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

        $isEmail = filter_var($login, FILTER_VALIDATE_EMAIL);
        $credentials = $isEmail
            ? ['email' => $login, 'password' => $password]
            : ['identifier' => $login, 'password' => $password];

        if (! Auth::attempt($credentials, $remember)) {
            RateLimiter::hit($throttleKey);

            throw ValidationException::withMessages([
                'login' => 'Email/NISN/NIP atau password yang dimasukkan salah.',
            ]);
        }

        RateLimiter::clear($throttleKey);
        $request->session()->regenerate();

        $user = Auth::user();

        $targetRoute = match ($user->role) {
            UserRole::YayasanAdmin, UserRole::SchoolAdmin => 'admin.dashboard',
            UserRole::Teacher => 'teacher.dashboard',
            UserRole::Student => 'student.dashboard',
            default => 'admin.dashboard',
        };

        return redirect()->intended(route($targetRoute))->with('success', 'Selamat datang kembali, '.$user->name.'!');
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
}
