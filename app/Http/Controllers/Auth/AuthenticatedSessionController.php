<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the SSO-only login view.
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
     * Redirect legacy POST /login requests to SSO login flow.
     */
    public function store(Request $request): RedirectResponse
    {
        return redirect()->route('sso.redirect');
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
