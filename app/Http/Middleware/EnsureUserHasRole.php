<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        $activeRole = $user->activeRole();
        $roleValue = $activeRole instanceof UserRole ? $activeRole->value : (string) $activeRole;

        if (in_array($roleValue, $roles, true)) {
            return $next($request);
        }

        // Redirect user to their own dashboard based on their active role
        $targetRoute = match ($activeRole) {
            UserRole::YayasanAdmin, UserRole::SchoolAdmin => 'admin.dashboard',
            UserRole::Teacher => 'teacher.dashboard',
            UserRole::Student => 'student.dashboard',
            default => match ($roleValue) {
                'yayasan_admin', 'school_admin' => 'admin.dashboard',
                'teacher' => 'teacher.dashboard',
                'student' => 'student.dashboard',
                default => 'login',
            },
        };

        if ($targetRoute === 'login' || $request->routeIs($targetRoute)) {
            abort(403, 'Anda tidak memiliki hak akses ke halaman ini.');
        }

        return redirect()->route($targetRoute)->with('warning', 'Halaman tersebut tidak dapat diakses dengan peran Anda.');
    }
}
