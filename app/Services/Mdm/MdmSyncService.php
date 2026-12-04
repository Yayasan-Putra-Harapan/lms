<?php

namespace App\Services\Mdm;

use App\Enums\UserRole;
use App\Models\AcademicYear;
use App\Models\MdmSyncLog;
use App\Models\ParentProfile;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\StudentProfile;
use App\Models\Subject;
use App\Models\TeacherProfile;
use App\Models\User;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Throwable;

class MdmSyncService
{
    public const ENTITIES = [
        'units',
        'academic_years',
        'subjects',
        'parents',
        'teachers',
        'students',
        'users',
        'classes',
        'class_members',
    ];

    public function __construct(
        private readonly MdmApiClient $client,
    ) {}

    /**
     * Run synchronization for a specific entity or all entities in dependency order.
     *
     * @return array<string, array{fetched: int, created: int, updated: int}>
     */
    public function sync(string $entity = 'all', ?int $triggeredBy = null, string $triggerType = 'manual'): array
    {
        if ($entity === 'all') {
            $results = [];
            foreach (self::ENTITIES as $target) {
                $results[$target] = $this->syncSingleEntity($target, $triggeredBy, $triggerType);
            }

            return $results;
        }

        if (! in_array($entity, self::ENTITIES, true)) {
            throw new InvalidArgumentException("Entitas MDM tidak dikenal: {$entity}");
        }

        return [
            $entity => $this->syncSingleEntity($entity, $triggeredBy, $triggerType),
        ];
    }

    /**
     * Execute and log a single entity sync.
     *
     * @return array{fetched: int, created: int, updated: int}
     */
    protected function syncSingleEntity(string $entity, ?int $triggeredBy, string $triggerType): array
    {
        $log = MdmSyncLog::create([
            'entity' => $entity,
            'triggered_by' => $triggeredBy,
            'trigger_type' => $triggerType,
            'status' => 'running',
            'started_at' => now(),
        ]);

        try {
            $summary = match ($entity) {
                'units' => $this->syncUnits(),
                'academic_years' => $this->syncAcademicYears(),
                'subjects' => $this->syncSubjects(),
                'parents' => $this->syncParents(),
                'teachers' => $this->syncTeachers(),
                'students' => $this->syncStudents(),
                'users' => $this->syncUsers(),
                'classes' => $this->syncClasses(),
                'class_members' => $this->syncClassMembers(),
            };

            $log->update([
                'status' => 'success',
                'total_fetched' => $summary['fetched'],
                'created_count' => $summary['created'],
                'updated_count' => $summary['updated'],
                'finished_at' => now(),
            ]);

            return $summary;
        } catch (Throwable $e) {
            $log->update([
                'status' => 'failed',
                'error_message' => $e->getMessage(),
                'finished_at' => now(),
            ]);

            throw $e;
        }
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncUnits(): array
    {
        $items = $this->client->fetchAllPages('/v1/units');
        $created = 0;
        $updated = 0;
        $syncedAt = now();

        foreach ($items as $item) {
            $model = School::updateOrCreate(
                ['mdm_id' => $item['id']],
                [
                    'kode_unit' => $item['kode_unit'] ?? null,
                    'nama_unit' => $item['nama_unit'],
                    'jenjang' => $item['jenjang'] ?? null,
                    'alamat' => $item['alamat'] ?? null,
                    'telepon' => $item['telepon'] ?? null,
                    'email' => $item['email'] ?? null,
                    'kepala_sekolah' => $item['kepala_sekolah'] ?? null,
                    'is_aktif' => (bool) ($item['is_aktif'] ?? true),
                    'total_siswa' => (int) ($item['total_siswa'] ?? 0),
                    'total_karyawan' => (int) ($item['total_karyawan'] ?? 0),
                    'mdm_synced_at' => $syncedAt,
                ]
            );

            if ($model->wasRecentlyCreated) {
                $created++;
            } else {
                $updated++;
            }
        }

        return ['fetched' => count($items), 'created' => $created, 'updated' => $updated];
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncAcademicYears(): array
    {
        $items = $this->client->fetchAllPages('/v1/tahun-ajaran');
        $created = 0;
        $updated = 0;
        $syncedAt = now();

        foreach ($items as $item) {
            $model = AcademicYear::updateOrCreate(
                ['mdm_id' => $item['id']],
                [
                    'kode' => $item['kode'] ?? null,
                    'nama' => $item['nama'],
                    'semester' => $item['semester'] ?? null,
                    'tanggal_mulai' => $this->parseDate($item['tanggal_mulai'] ?? null),
                    'tanggal_selesai' => $this->parseDate($item['tanggal_selesai'] ?? null),
                    'is_aktif' => (bool) ($item['is_aktif'] ?? false),
                    'total_kelas' => (int) ($item['total_kelas'] ?? 0),
                    'mdm_synced_at' => $syncedAt,
                ]
            );

            if ($model->wasRecentlyCreated) {
                $created++;
            } else {
                $updated++;
            }
        }

        return ['fetched' => count($items), 'created' => $created, 'updated' => $updated];
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncSubjects(): array
    {
        $items = $this->client->fetchAllPages('/v1/mata-pelajaran');
        $schoolMap = School::whereNotNull('mdm_id')->pluck('id', 'mdm_id');
        $created = 0;
        $updated = 0;
        $syncedAt = now();

        foreach ($items as $item) {
            $schoolId = isset($item['unit_id']) ? ($schoolMap[$item['unit_id']] ?? null) : null;

            $model = Subject::updateOrCreate(
                ['mdm_id' => $item['id']],
                [
                    'school_id' => $schoolId,
                    'name' => $item['nama_mapel'],
                    'code' => $item['kode_mapel'] ?? null,
                    'kelompok' => $item['kelompok'] ?? null,
                    'beban_jam' => isset($item['beban_jam']) ? (int) $item['beban_jam'] : null,
                    'keterangan' => $item['keterangan'] ?? null,
                    'mdm_synced_at' => $syncedAt,
                ]
            );

            if ($model->wasRecentlyCreated) {
                $created++;
            } else {
                $updated++;
            }
        }

        return ['fetched' => count($items), 'created' => $created, 'updated' => $updated];
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncParents(): array
    {
        $items = $this->client->fetchAllPages('/v1/orang-tua');
        $created = 0;
        $updated = 0;
        $syncedAt = now();

        foreach ($items as $item) {
            $model = $this->upsertParent($item, $syncedAt);

            if ($model->wasRecentlyCreated) {
                $created++;
            } else {
                $updated++;
            }
        }

        return ['fetched' => count($items), 'created' => $created, 'updated' => $updated];
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncTeachers(): array
    {
        $items = $this->client->fetchAllPages('/v1/karyawan');
        $schoolMap = School::whereNotNull('mdm_id')->pluck('id', 'mdm_id');
        $created = 0;
        $updated = 0;
        $syncedAt = now();

        foreach ($items as $item) {
            $schoolId = isset($item['unit_id']) ? ($schoolMap[$item['unit_id']] ?? null) : null;
            $existingUserId = User::where('mdm_karyawan_id', $item['id'])->value('id');

            if (! $existingUserId && ! empty($item['email'])) {
                $existingUserId = User::where('email', $item['email'])->value('id');
            }

            $model = TeacherProfile::updateOrCreate(
                ['mdm_id' => $item['id']],
                [
                    'user_id' => $existingUserId,
                    'school_id' => $schoolId,
                    'nip' => $item['nip'] ?? null,
                    'nuptk' => $item['nuptk'] ?? null,
                    'nik' => $item['nik'] ?? null,
                    'nama' => $item['nama'],
                    'jenis_kelamin' => $item['jenis_kelamin'] ?? null,
                    'tempat_lahir' => $item['tempat_lahir'] ?? null,
                    'tanggal_lahir' => $this->parseDate($item['tanggal_lahir'] ?? null),
                    'mdm_role' => $item['role'] ?? null,
                    'status_kepegawaian' => $item['status_kepegawaian'] ?? null,
                    'telepon' => $item['telepon'] ?? null,
                    'email' => $item['email'] ?? null,
                    'alamat' => $item['alamat'] ?? null,
                    'pendidikan_terakhir' => $item['pendidikan_terakhir'] ?? null,
                    'tanggal_masuk' => $this->parseDate($item['tanggal_masuk'] ?? null),
                    'is_aktif' => (bool) ($item['is_aktif'] ?? true),
                    'foto_url' => $item['foto_url'] ?? null,
                    'mdm_synced_at' => $syncedAt,
                ]
            );

            if ($model->wasRecentlyCreated) {
                $created++;
            } else {
                $updated++;
            }
        }

        return ['fetched' => count($items), 'created' => $created, 'updated' => $updated];
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncStudents(): array
    {
        $items = $this->client->fetchAllPages('/v1/siswa');
        $schoolMap = School::whereNotNull('mdm_id')->pluck('id', 'mdm_id');
        $parentMap = ParentProfile::pluck('id', 'mdm_id');
        $created = 0;
        $updated = 0;
        $syncedAt = now();

        foreach ($items as $item) {
            $schoolId = isset($item['unit_id']) ? ($schoolMap[$item['unit_id']] ?? null) : null;
            $parentProfileId = null;

            if (! empty($item['orang_tua']) && is_array($item['orang_tua']) && isset($item['orang_tua']['id'])) {
                $parent = $this->upsertParent($item['orang_tua'], $syncedAt);
                $parentProfileId = $parent->id;
                $parentMap[$parent->mdm_id] = $parent->id;
            } elseif (! empty($item['orang_tua_id'])) {
                $parentProfileId = $parentMap[$item['orang_tua_id']] ?? null;
            }

            $existingUserId = User::where('mdm_siswa_id', $item['id'])->value('id');
            if (! $existingUserId && ! empty($item['nisn'])) {
                $existingUserId = User::where('identifier', $item['nisn'])
                    ->where('role', UserRole::Student)
                    ->value('id');
            }

            $model = StudentProfile::updateOrCreate(
                ['mdm_id' => $item['id']],
                [
                    'user_id' => $existingUserId,
                    'school_id' => $schoolId,
                    'parent_profile_id' => $parentProfileId,
                    'nisn' => $item['nisn'] ?? null,
                    'nis' => $item['nis'] ?? null,
                    'nik' => $item['nik'] ?? null,
                    'nama_lengkap' => $item['nama_lengkap'],
                    'nama_panggilan' => $item['nama_panggilan'] ?? null,
                    'jenis_kelamin' => $item['jenis_kelamin'] ?? null,
                    'tempat_lahir' => $item['tempat_lahir'] ?? null,
                    'tanggal_lahir' => $this->parseDate($item['tanggal_lahir'] ?? null),
                    'agama' => $item['agama'] ?? null,
                    'no_hp' => $item['no_hp'] ?? null,
                    'alamat' => $item['alamat'] ?? null,
                    'angkatan' => isset($item['angkatan']) ? (int) $item['angkatan'] : null,
                    'status' => $item['status'] ?? null,
                    'foto_url' => $item['foto_url'] ?? null,
                    'mdm_synced_at' => $syncedAt,
                ]
            );

            if ($model->wasRecentlyCreated) {
                $created++;
            } else {
                $updated++;
            }
        }

        return ['fetched' => count($items), 'created' => $created, 'updated' => $updated];
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncUsers(): array
    {
        $items = $this->client->fetchAllPages('/v1/users');
        $created = 0;
        $updated = 0;
        $syncedAt = now();

        foreach ($items as $item) {
            $result = $this->upsertUserFromMdm($item, $syncedAt);

            if ($result === null) {
                continue;
            }

            if ($result['created']) {
                $created++;
            } else {
                $updated++;
            }
        }

        return ['fetched' => count($items), 'created' => $created, 'updated' => $updated];
    }

    /**
     * Upsert a single user from an MDM UserResource payload.
     *
     * @param  array<string, mixed>  $item
     * @return array{user: User, created: bool}|null
     */
    public function upsertUserFromMdm(array $item, ?Carbon $syncedAt = null): ?array
    {
        $syncedAt ??= now();
        $role = $this->mapMdmUserRole($item);

        if ($role === null) {
            if (isset($item['id'])) {
                User::where('mdm_id', $item['id'])
                    ->where('is_aktif', true)
                    ->update([
                        'is_aktif' => false,
                        'mdm_synced_at' => $syncedAt,
                    ]);
            }

            return null;
        }

        $schoolId = isset($item['unit_id'])
            ? School::where('mdm_id', $item['unit_id'])->value('id')
            : null;

        if ($role === UserRole::YayasanAdmin) {
            $schoolId = null;
        }

        $identifier = $item['karyawan']['nip']
            ?? $item['karyawan']['nuptk']
            ?? $item['siswa']['nisn']
            ?? $item['username']
            ?? null;

        $fotoUrl = $item['karyawan']['foto_url']
            ?? $item['siswa']['foto_url']
            ?? null;

        $attributes = [
            'mdm_id' => $item['id'],
            'mdm_karyawan_id' => $item['karyawan_id'] ?? null,
            'mdm_siswa_id' => $item['siswa_id'] ?? null,
            'mdm_orang_tua_id' => $item['orang_tua_id'] ?? null,
            'name' => $item['name'],
            'username' => $item['username'] ?? null,
            'email' => $item['email'],
            'role' => $role,
            'school_id' => $schoolId,
            'identifier' => $identifier,
            'is_aktif' => (bool) ($item['is_aktif'] ?? true),
            'foto_url' => $fotoUrl,
            'mdm_synced_at' => $syncedAt,
        ];

        $user = User::where('mdm_id', $item['id'])->first()
            ?? User::where('email', $item['email'])->first();

        $wasCreated = false;

        if ($user) {
            $user->update($attributes);
        } else {
            $attributes['password'] = Hash::make(Str::random(32));
            $user = User::create($attributes);
            $wasCreated = true;
        }

        if (! empty($item['karyawan_id'])) {
            TeacherProfile::where('mdm_id', $item['karyawan_id'])
                ->update(['user_id' => $user->id]);
        }

        if (! empty($item['siswa_id'])) {
            StudentProfile::where('mdm_id', $item['siswa_id'])
                ->update(['user_id' => $user->id]);
        }

        return ['user' => $user, 'created' => $wasCreated];
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncClasses(): array
    {
        $items = $this->client->fetchAllPages('/v1/kelas');
        $schoolMap = School::whereNotNull('mdm_id')->pluck('id', 'mdm_id');
        $yearMap = AcademicYear::whereNotNull('mdm_id')->pluck('id', 'mdm_id');
        $teacherUserMap = TeacherProfile::whereNotNull('user_id')->pluck('user_id', 'mdm_id');
        $created = 0;
        $updated = 0;
        $syncedAt = now();

        foreach ($items as $item) {
            $schoolId = $schoolMap[$item['unit_id']] ?? null;
            $academicYearId = $yearMap[$item['tahun_ajaran_id']] ?? null;

            if (! $schoolId || ! $academicYearId) {
                continue;
            }

            $homeroomUserId = null;
            if (! empty($item['wali_kelas_id'])) {
                $homeroomUserId = $teacherUserMap[$item['wali_kelas_id']]
                    ?? User::where('mdm_karyawan_id', $item['wali_kelas_id'])->value('id');
            }

            $model = StudentClass::updateOrCreate(
                ['mdm_id' => $item['id']],
                [
                    'kode_kelas' => $item['kode_kelas'] ?? null,
                    'school_id' => $schoolId,
                    'academic_year_id' => $academicYearId,
                    'homeroom_teacher_id' => $homeroomUserId,
                    'name' => $item['nama_kelas'],
                    'level' => isset($item['tingkat']) ? (string) $item['tingkat'] : null,
                    'kapasitas' => isset($item['kapasitas']) ? (int) $item['kapasitas'] : null,
                    'mdm_synced_at' => $syncedAt,
                ]
            );

            if ($model->wasRecentlyCreated) {
                $created++;
            } else {
                $updated++;
            }
        }

        return ['fetched' => count($items), 'created' => $created, 'updated' => $updated];
    }

    /**
     * @return array{fetched: int, created: int, updated: int}
     */
    public function syncClassMembers(): array
    {
        $classes = StudentClass::whereNotNull('mdm_id')->get(['id', 'mdm_id']);
        $studentUserMap = StudentProfile::whereNotNull('user_id')->pluck('user_id', 'mdm_id');

        $fetched = 0;
        $created = 0;
        $updated = 0;
        $now = now();

        foreach ($classes as $class) {
            try {
                $items = $this->client->fetchAllPages("/v1/kelas/{$class->mdm_id}/siswa");
            } catch (RequestException $e) {
                if ($e->response?->status() === 404) {
                    continue;
                }

                throw $e;
            }

            $fetched += count($items);
            $syncedMdmIds = [];

            foreach ($items as $item) {
                $syncedMdmIds[] = $item['id'];

                $studentUserId = $studentUserMap[$item['siswa_id']]
                    ?? User::where('mdm_siswa_id', $item['siswa_id'])->value('id');

                if (! $studentUserId) {
                    continue;
                }

                $existing = DB::table('class_student')
                    ->where('student_class_id', $class->id)
                    ->where('student_id', $studentUserId)
                    ->first();

                $payload = [
                    'mdm_id' => $item['id'],
                    'tanggal_masuk' => $this->parseDate($item['tanggal_masuk'] ?? null),
                    'status' => $item['status'] ?? null,
                    'keterangan' => $item['keterangan'] ?? null,
                    'updated_at' => $now,
                ];

                if ($existing) {
                    DB::table('class_student')
                        ->where('id', $existing->id)
                        ->update($payload);
                    $updated++;
                } else {
                    DB::table('class_student')->insert(array_merge($payload, [
                        'student_class_id' => $class->id,
                        'student_id' => $studentUserId,
                        'created_at' => $now,
                    ]));
                    $created++;
                }
            }

            // Bersihkan anggota kelas hasil MDM yang sudah dipindahkan/dikeluarkan di MDM
            DB::table('class_student')
                ->where('student_class_id', $class->id)
                ->whereNotNull('mdm_id')
                ->when(
                    count($syncedMdmIds) > 0,
                    fn ($query) => $query->whereNotIn('mdm_id', $syncedMdmIds)
                )
                ->delete();
        }

        return ['fetched' => $fetched, 'created' => $created, 'updated' => $updated];
    }

    /**
     * @param  array<string, mixed>  $item
     */
    protected function upsertParent(array $item, Carbon $syncedAt): ParentProfile
    {
        return ParentProfile::updateOrCreate(
            ['mdm_id' => $item['id']],
            [
                'no_kk' => $item['no_kk'] ?? null,
                'nik_ayah' => $item['nik_ayah'] ?? null,
                'nama_ayah' => $item['nama_ayah'] ?? null,
                'pekerjaan_ayah' => $item['pekerjaan_ayah'] ?? null,
                'penghasilan_ayah' => $item['penghasilan_ayah'] ?? null,
                'nik_ibu' => $item['nik_ibu'] ?? null,
                'nama_ibu' => $item['nama_ibu'] ?? null,
                'pekerjaan_ibu' => $item['pekerjaan_ibu'] ?? null,
                'penghasilan_ibu' => $item['penghasilan_ibu'] ?? null,
                'nama_wali' => $item['nama_wali'] ?? null,
                'nik_wali' => $item['nik_wali'] ?? null,
                'hubungan_wali' => $item['hubungan_wali'] ?? null,
                'telepon' => $item['telepon'] ?? null,
                'email' => $item['email'] ?? null,
                'alamat' => $item['alamat'] ?? null,
                'total_siswa' => (int) ($item['total_siswa'] ?? 0),
                'mdm_synced_at' => $syncedAt,
            ]
        );
    }

    /**
     * Map MDM user role to LMS UserRole enum, or null if not an LMS login role.
     *
     * @param  array<string, mixed>  $item
     */
    protected function mapMdmUserRole(array $item): ?UserRole
    {
        $raw = Str::lower((string) ($item['role'] ?? ''));

        if (in_array($raw, ['superadmin', 'super_admin', 'ketua_yayasan', 'yayasan_admin', 'admin_yayasan'], true)) {
            return UserRole::YayasanAdmin;
        }

        if (in_array($raw, ['kepala_sekolah', 'administrasi', 'school_admin', 'admin_sekolah', 'admin_unit', 'operator_unit'], true)) {
            return UserRole::SchoolAdmin;
        }

        if (in_array($raw, ['guru', 'teacher'], true)) {
            return UserRole::Teacher;
        }

        if (in_array($raw, ['siswa', 'student'], true)) {
            return UserRole::Student;
        }

        if ($raw === '' && ! empty($item['siswa_id'])) {
            return UserRole::Student;
        }

        return null;
    }

    protected function parseDate(?string $value): ?string
    {
        if (empty($value)) {
            return null;
        }

        try {
            return Carbon::parse($value)->toDateString();
        } catch (Throwable) {
            return null;
        }
    }
}
