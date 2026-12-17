<?php

namespace App\Http\Middleware;

use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $mdm = $user ? app(MdmMasterDataService::class) : null;
        $mdmProfile = null;

        if ($user && $mdm) {
            if ($user->isStudent() && $user->mdm_siswa_id) {
                $mdmProfile = $mdm->findStudent((int) $user->mdm_siswa_id);
            } elseif ($user->isTeacher() && $user->mdm_karyawan_id) {
                $mdmProfile = $mdm->findTeacher((int) $user->mdm_karyawan_id);
            }
        }

        $schoolId = $mdmProfile['school_id'] ?? $user?->school_id;
        $school = ($user && $schoolId && $mdm)
            ? $mdm->findUnit((int) $schoolId)
            : null;

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $mdmProfile['name'] ?? $user->name,
                    'username' => $user->username,
                    'email' => $user->email,
                    'role' => $user->activeRole()?->value,
                    'available_roles' => $user->availableLmsRoles(),
                    'identifier' => $mdmProfile['nisn'] ?? $mdmProfile['identifier'] ?? $user->identifier,
                    'foto_url' => $mdmProfile['foto_url'] ?? $user->foto_url,
                    'school_id' => $schoolId,
                    'school_name' => $school['nama_unit'] ?? null,
                    'school' => $school ? [
                        'id' => $school['id'],
                        'nama_unit' => $school['nama_unit'],
                        'jenjang' => $school['jenjang'],
                        'kode_unit' => $school['kode_unit'],
                    ] : null,
                ] : null,
            ],
            'sso_url' => config('services.sso.base_url'),
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
            ],
        ];
    }
}
