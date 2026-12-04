<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\MdmSyncLog;
use App\Models\ParentProfile;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\StudentProfile;
use App\Models\Subject;
use App\Models\TeacherProfile;
use App\Models\User;
use App\Services\Mdm\MdmApiClient;
use App\Services\Mdm\MdmSyncService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class MdmSyncController extends Controller
{
    public function index(Request $request): Response
    {
        abort_unless($request->user()->isYayasanAdmin(), 403);

        $entities = [
            [
                'key' => 'units',
                'label' => 'Unit Pendidikan',
                'endpoint' => '/v1/units',
                'local_count' => School::whereNotNull('mdm_id')->count(),
                'last_synced_at' => School::max('mdm_synced_at'),
            ],
            [
                'key' => 'academic_years',
                'label' => 'Tahun Ajaran',
                'endpoint' => '/v1/tahun-ajaran',
                'local_count' => AcademicYear::whereNotNull('mdm_id')->count(),
                'last_synced_at' => AcademicYear::max('mdm_synced_at'),
            ],
            [
                'key' => 'subjects',
                'label' => 'Mata Pelajaran',
                'endpoint' => '/v1/mata-pelajaran',
                'local_count' => Subject::whereNotNull('mdm_id')->count(),
                'last_synced_at' => Subject::max('mdm_synced_at'),
            ],
            [
                'key' => 'parents',
                'label' => 'Orang Tua / Wali',
                'endpoint' => '/v1/orang-tua',
                'local_count' => ParentProfile::count(),
                'last_synced_at' => ParentProfile::max('mdm_synced_at'),
            ],
            [
                'key' => 'teachers',
                'label' => 'Karyawan & Guru',
                'endpoint' => '/v1/karyawan',
                'local_count' => TeacherProfile::count(),
                'last_synced_at' => TeacherProfile::max('mdm_synced_at'),
            ],
            [
                'key' => 'students',
                'label' => 'Biodata Siswa',
                'endpoint' => '/v1/siswa',
                'local_count' => StudentProfile::count(),
                'last_synced_at' => StudentProfile::max('mdm_synced_at'),
            ],
            [
                'key' => 'users',
                'label' => 'Akun Pengguna',
                'endpoint' => '/v1/users',
                'local_count' => User::whereNotNull('mdm_id')->count(),
                'last_synced_at' => User::max('mdm_synced_at'),
            ],
            [
                'key' => 'classes',
                'label' => 'Rombongan Belajar',
                'endpoint' => '/v1/kelas',
                'local_count' => StudentClass::whereNotNull('mdm_id')->count(),
                'last_synced_at' => StudentClass::max('mdm_synced_at'),
            ],
            [
                'key' => 'class_members',
                'label' => 'Anggota Kelas',
                'endpoint' => '/v1/kelas/{id}/siswa',
                'local_count' => DB::table('class_student')->whereNotNull('mdm_id')->count(),
                'last_synced_at' => MdmSyncLog::where('entity', 'class_members')
                    ->where('status', 'success')
                    ->max('finished_at'),
            ],
        ];

        $logs = MdmSyncLog::with('triggeredBy:id,name')
            ->latest('id')
            ->limit(25)
            ->get()
            ->map(fn (MdmSyncLog $log): array => [
                'id' => $log->id,
                'entity' => $log->entity,
                'trigger_type' => $log->trigger_type,
                'triggered_by_name' => $log->triggeredBy?->name ?? 'CLI / Scheduler',
                'status' => $log->status,
                'total_fetched' => $log->total_fetched,
                'created_count' => $log->created_count,
                'updated_count' => $log->updated_count,
                'error_message' => $log->error_message,
                'started_at' => $log->started_at?->format('d M Y H:i:s'),
                'finished_at' => $log->finished_at?->format('d M Y H:i:s'),
            ]);

        return Inertia::render('Admin/MdmSync/Index', [
            'config' => [
                'base_url' => (string) config('services.mdm.base_url'),
                'has_token' => ! empty(config('services.mdm.token')),
                'auth_enabled' => (bool) config('services.mdm.auth_enabled'),
            ],
            'entities' => $entities,
            'logs' => $logs,
        ]);
    }

    public function check(Request $request, MdmApiClient $client): RedirectResponse
    {
        abort_unless($request->user()->isYayasanAdmin(), 403);

        $result = $client->checkConnection();

        if (! $result['ok']) {
            return back()->with('error', 'Gagal terhubung ke API MDM: '.$result['message']);
        }

        $accountName = $result['user']['name'] ?? 'Token API Aktif';

        return back()->with('success', "Koneksi ke API Master Data berhasil ({$accountName}).");
    }

    public function sync(Request $request, MdmSyncService $syncService): RedirectResponse
    {
        abort_unless($request->user()->isYayasanAdmin(), 403);

        $validated = $request->validate([
            'entity' => [
                'required',
                'string',
                Rule::in(array_merge(['all'], MdmSyncService::ENTITIES)),
            ],
        ]);

        if (function_exists('set_time_limit')) {
            @set_time_limit(180);
        }

        $entity = $validated['entity'];

        try {
            $results = $syncService->sync($entity, $request->user()->id, 'manual');
        } catch (Throwable $e) {
            return back()->with('error', 'Sinkronisasi MDM gagal: '.$e->getMessage());
        }

        $totalFetched = collect($results)->sum('fetched');
        $totalCreated = collect($results)->sum('created');
        $totalUpdated = collect($results)->sum('updated');

        $label = $entity === 'all' ? 'seluruh entitas' : $entity;

        return back()->with(
            'success',
            "Sinkronisasi {$label} selesai: {$totalFetched} diambil, {$totalCreated} dibuat, {$totalUpdated} diperbarui."
        );
    }
}
