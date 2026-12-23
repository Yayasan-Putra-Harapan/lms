<?php

namespace App\Services\Mdm;

use App\Models\ClassSubjectTeacher;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class MdmMasterDataService
{
    /** @var array<string, mixed> */
    private array $memo = [];

    private ?int $forcedVersion = null;

    private bool $strictFetch = false;

    public function __construct(
        private readonly MdmApiClient $client,
    ) {}

    protected function ttl(): int
    {
        return max(60, (int) config('services.mdm.cache_ttl', 1800));
    }

    protected function key(string $suffix): string
    {
        $version = $this->forcedVersion ?? ($this->memo['__version'] ??= (int) Cache::get('mdm:cache_version', 1));

        return "mdm:v{$version}:{$suffix}";
    }

    /**
     * Clear all cached MDM master data in O(1) via cache version bump.
     */
    public function clearCache(): void
    {
        $current = (int) Cache::get('mdm:cache_version', 1);
        Cache::forever('mdm:cache_version', $current + 1);
        $this->memo = [];
    }

    /**
     * Warm up all MDM master data into the next cache version and atomically swap.
     * Active users continue reading the previous warm version until the new version is ready.
     *
     * @return array{ok: bool, skipped?: bool, version?: int, duration_ms: int, counts?: array<string, int>, error?: string}
     */
    public function warmCache(): array
    {
        $start = microtime(true);
        $lock = Cache::lock('mdm:warm_lock', 120);

        if (! $lock->get()) {
            return [
                'ok' => true,
                'skipped' => true,
                'duration_ms' => (int) round((microtime(true) - $start) * 1000),
            ];
        }

        $currentVersion = (int) Cache::get('mdm:cache_version', 1);
        $nextVersion = $currentVersion + 1;

        try {
            $this->forcedVersion = $nextVersion;
            $this->strictFetch = true;
            $this->memo = [];

            $units = $this->getUnits();
            $academicYears = $this->getAcademicYears();
            $activeYear = $academicYears->firstWhere('is_aktif', true) ?? $academicYears->first();
            $subjects = $this->getSubjects();
            $teachers = $this->getTeachers();
            $students = $this->getStudents();
            $allClasses = $this->getClasses();
            $activeClasses = $activeYear
                ? $allClasses->where('academic_year_id', $activeYear['id'])->values()
                : $allClasses;

            $guruMapel = $this->getGuruMapel();
            $allSchedules = $this->getSchedules(null, null, onlyActive: false);

            // Derive per-class schedules from allSchedules to avoid extra per-class HTTP calls
            $schedulesByClass = $allSchedules->groupBy('kelas_id');
            foreach ($activeClasses as $cls) {
                $cid = (int) $cls['id'];
                $classSchedules = $schedulesByClass->get($cid, collect())->values()->all();
                $cacheKey = $this->key("class_schedule:{$cid}");
                $this->memo[$cacheKey] = $classSchedules;
                Cache::put($cacheKey, $classSchedules, $this->ttl());
            }

            // Warm active class student rosters in parallel batches and build reverse student->classes index
            $activeClassIds = $activeClasses->pluck('id')->all();
            $rostersByClass = $this->getClassStudentsBatch($activeClassIds);

            $studentClassIndex = [];
            foreach ($rostersByClass as $cid => $students) {
                foreach ($students as $student) {
                    $sid = (int) ($student['id'] ?? 0);
                    if ($sid > 0) {
                        $studentClassIndex[$sid][] = (int) $cid;
                    }
                }
            }

            $indexKey = $this->key('student_class_index');
            $this->memo[$indexKey] = $studentClassIndex;
            Cache::put($indexKey, $studentClassIndex, $this->ttl());

            $this->syncClassSubjectTeachers();

            // Atomic swap: only switch active version once all keys are safely populated
            Cache::forever('mdm:cache_version', $nextVersion);

            return [
                'ok' => true,
                'version' => $nextVersion,
                'duration_ms' => (int) round((microtime(true) - $start) * 1000),
                'counts' => [
                    'units' => $units->count(),
                    'academic_years' => $academicYears->count(),
                    'subjects' => $subjects->count(),
                    'teachers' => $teachers->count(),
                    'students' => $students->count(),
                    'classes' => $allClasses->count(),
                    'active_classes' => $activeClasses->count(),
                    'guru_mapel' => $guruMapel->count(),
                    'schedules' => $allSchedules->count(),
                    'students_indexed' => count($studentClassIndex),
                ],
            ];
        } catch (Throwable $e) {
            Log::warning('MDM warmCache failed; keeping previous cache version.', [
                'current_version' => $currentVersion,
                'error' => $e->getMessage(),
            ]);

            return [
                'ok' => false,
                'version' => $currentVersion,
                'duration_ms' => (int) round((microtime(true) - $start) * 1000),
                'error' => $e->getMessage(),
            ];
        } finally {
            $this->forcedVersion = null;
            $this->strictFetch = false;
            $this->memo = [];
            $lock->release();
        }
    }

    /**
     * @template T
     *
     * @param  callable(): T  $callback
     * @return T
     */
    protected function rememberMemo(string $suffix, callable $callback): mixed
    {
        $cacheKey = $this->key($suffix);
        if (array_key_exists($cacheKey, $this->memo)) {
            return $this->memo[$cacheKey];
        }

        return $this->memo[$cacheKey] = Cache::remember($cacheKey, $this->ttl(), $callback);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function getUnits(bool $onlyActive = false): Collection
    {
        $units = $this->rememberMemo('units', function (): array {
            $raw = $this->safeFetchAll('/v1/units');

            return collect($raw)->map(fn (array $u): array => [
                'id' => (int) $u['id'],
                'kode_unit' => (string) ($u['kode_unit'] ?? ''),
                'nama_unit' => (string) ($u['nama_unit'] ?? ''),
                'jenjang' => (string) ($u['jenjang'] ?? ''),
                'alamat' => $u['alamat'] ?? null,
                'telepon' => $u['telepon'] ?? null,
                'email' => $u['email'] ?? null,
                'kepala_sekolah' => $u['kepala_sekolah'] ?? null,
                'is_aktif' => (bool) ($u['is_aktif'] ?? true),
                'total_siswa' => (int) ($u['total_siswa'] ?? 0),
                'total_karyawan' => (int) ($u['total_karyawan'] ?? 0),
            ])->all();
        });

        $collection = collect($units);

        return $onlyActive ? $collection->where('is_aktif', true)->values() : $collection;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findUnit(?int $unitId): ?array
    {
        if (! $unitId) {
            return null;
        }

        return $this->getUnits()->firstWhere('id', $unitId);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function getAcademicYears(): Collection
    {
        $years = $this->rememberMemo('academic_years', function (): array {
            $raw = $this->safeFetchAll('/v1/tahun-ajaran');

            return collect($raw)->map(fn (array $y): array => [
                'id' => (int) $y['id'],
                'kode' => (string) ($y['kode'] ?? ''),
                'nama' => (string) ($y['nama'] ?? ''),
                'semester' => (string) ($y['semester'] ?? ''),
                'tanggal_mulai' => $y['tanggal_mulai'] ?? null,
                'tanggal_selesai' => $y['tanggal_selesai'] ?? null,
                'is_aktif' => (bool) ($y['is_aktif'] ?? false),
                'total_kelas' => (int) ($y['total_kelas'] ?? 0),
            ])->all();
        });

        return collect($years);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getActiveAcademicYear(): ?array
    {
        $years = $this->getAcademicYears();

        return $years->firstWhere('is_aktif', true) ?? $years->first();
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function getSubjects(?int $unitId = null): Collection
    {
        $subjects = $this->rememberMemo('subjects', function (): array {
            $raw = $this->safeFetchAll('/v1/mata-pelajaran');

            return collect($raw)->map(fn (array $s): array => [
                'id' => (int) $s['id'],
                'code' => (string) ($s['kode_mapel'] ?? ''),
                'name' => (string) ($s['nama_mapel'] ?? ''),
                'school_id' => isset($s['unit_id']) ? (int) $s['unit_id'] : null,
                'school_name' => $s['unit']['nama_unit'] ?? null,
                'kelompok' => $s['kelompok'] ?? null,
                'beban_jam' => (int) ($s['beban_jam'] ?? 0),
                'keterangan' => $s['keterangan'] ?? null,
            ])->all();
        });

        $collection = collect($subjects);

        return $unitId ? $collection->where('school_id', $unitId)->values() : $collection;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findSubject(?int $subjectId): ?array
    {
        if (! $subjectId) {
            return null;
        }

        return $this->getSubjects()->firstWhere('id', $subjectId);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function getTeachers(?int $unitId = null): Collection
    {
        $teachers = $this->rememberMemo('teachers', function (): array {
            $raw = $this->safeFetchAll('/v1/guru');

            return collect($raw)->map(fn (array $g): array => [
                'id' => (int) $g['id'],
                'name' => (string) ($g['nama'] ?? ''),
                'email' => (string) ($g['email'] ?? ''),
                'identifier' => (string) ($g['nip'] ?: ($g['nuptk'] ?: ($g['nik'] ?? '-'))),
                'nip' => $g['nip'] ?? null,
                'nuptk' => $g['nuptk'] ?? null,
                'school_id' => isset($g['unit_id']) ? (int) $g['unit_id'] : null,
                'school_name' => $g['unit']['nama_unit'] ?? null,
                'role' => $g['role'] ?? 'guru',
                'roles' => $g['roles'] ?? null,
                'status_kepegawaian' => $g['status_kepegawaian'] ?? null,
                'telepon' => $g['telepon'] ?? null,
                'is_aktif' => (bool) ($g['is_aktif'] ?? true),
                'foto_url' => $g['foto_url'] ?? null,
            ])->all();
        });

        $collection = collect($teachers);

        return $unitId ? $collection->where('school_id', $unitId)->values() : $collection;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findTeacher(?int $karyawanId): ?array
    {
        if (! $karyawanId) {
            return null;
        }

        return $this->getTeachers()->firstWhere('id', $karyawanId);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function getStudents(?int $unitId = null): Collection
    {
        $students = $this->rememberMemo('students', function (): array {
            $raw = $this->safeFetchAll('/v1/siswa');

            return collect($raw)->map(fn (array $s): array => [
                'id' => (int) $s['id'],
                'name' => (string) ($s['nama_lengkap'] ?? ''),
                'nickname' => $s['nama_panggilan'] ?? null,
                'identifier' => (string) ($s['nisn'] ?: ($s['nis'] ?? '-')),
                'nisn' => $s['nisn'] ?? null,
                'nis' => $s['nis'] ?? null,
                'gender' => $s['jenis_kelamin'] ?? null,
                'birth_place' => $s['tempat_lahir'] ?? null,
                'birth_date' => $s['tanggal_lahir'] ?? null,
                'religion' => $s['agama'] ?? null,
                'phone' => $s['no_hp'] ?? null,
                'address' => $s['alamat'] ?? null,
                'email' => (string) ($s['email'] ?? (($s['nisn'] ?? $s['id']).'@siswa.putraharapan.my.id')),
                'school_id' => isset($s['unit_id']) ? (int) $s['unit_id'] : null,
                'school_name' => $s['unit']['nama_unit'] ?? null,
                'status' => (string) ($s['status'] ?? 'aktif'),
                'angkatan' => $s['angkatan'] ?? null,
                'foto_url' => $s['foto_url'] ?? null,
            ])->all();
        });

        $collection = collect($students);

        return $unitId ? $collection->where('school_id', $unitId)->values() : $collection;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findStudent(?int $siswaId): ?array
    {
        if (! $siswaId) {
            return null;
        }

        return $this->getStudents()->firstWhere('id', $siswaId);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function getClasses(?int $unitId = null, ?int $academicYearId = null): Collection
    {
        $classes = $this->rememberMemo('classes', function (): array {
            $raw = $this->safeFetchAll('/v1/kelas');

            return collect($raw)->map(fn (array $c): array => [
                'id' => (int) $c['id'],
                'kode_kelas' => (string) ($c['kode_kelas'] ?? ''),
                'name' => (string) ($c['nama_kelas'] ?? ''),
                'level' => (string) ($c['tingkat'] ?? ''),
                'school_id' => isset($c['unit_id']) ? (int) $c['unit_id'] : null,
                'school_name' => $c['unit']['nama_unit'] ?? null,
                'academic_year_id' => isset($c['tahun_ajaran_id']) ? (int) $c['tahun_ajaran_id'] : null,
                'academic_year' => $c['tahun_ajaran']['nama'] ?? null,
                'homeroom_teacher_id' => isset($c['wali_kelas_id']) ? (int) $c['wali_kelas_id'] : null,
                'homeroom_teacher_name' => $c['wali_kelas']['nama'] ?? 'Belum Ditentukan',
                'kapasitas' => (int) ($c['kapasitas'] ?? 0),
            ])->all();
        });

        $collection = collect($classes);
        if ($unitId) {
            $collection = $collection->where('school_id', $unitId);
        }
        if ($academicYearId) {
            $collection = $collection->where('academic_year_id', $academicYearId);
        }

        return $collection->values();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findClass(?int $kelasId): ?array
    {
        if (! $kelasId) {
            return null;
        }

        return $this->getClasses()->firstWhere('id', $kelasId);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function getClassStudents(int $kelasId): Collection
    {
        $students = $this->rememberMemo("class_students:{$kelasId}", function () use ($kelasId): array {
            $raw = $this->safeFetchAll("/v1/kelas/{$kelasId}/siswa");

            return collect($raw)
                ->map(fn (array $member): array => $this->mapClassStudent($member))
                ->filter(fn (array $s): bool => $s['id'] > 0)
                ->values()
                ->all();
        });

        return collect($students);
    }

    /**
     * Fetch student rosters for multiple classes in parallel small batches.
     *
     * @param  array<int, int|string>  $kelasIds
     * @return Collection<int, Collection<int, array<string, mixed>>>
     */
    public function getClassStudentsBatch(array $kelasIds, int $batchSize = 6): Collection
    {
        $ids = collect($kelasIds)
            ->map(fn ($id): int => (int) $id)
            ->filter(fn (int $id): bool => $id > 0)
            ->unique()
            ->values();

        $results = collect();
        $missing = [];

        foreach ($ids as $id) {
            $cacheKey = $this->key("class_students:{$id}");
            if (array_key_exists($cacheKey, $this->memo)) {
                $results->put($id, collect($this->memo[$cacheKey]));

                continue;
            }

            $cached = Cache::get($cacheKey);
            if (is_array($cached)) {
                $this->memo[$cacheKey] = $cached;
                $results->put($id, collect($cached));

                continue;
            }

            $missing[] = $id;
        }

        foreach (array_chunk($missing, max(1, $batchSize)) as $chunk) {
            $endpoints = [];
            foreach ($chunk as $id) {
                $endpoints[$id] = "/v1/kelas/{$id}/siswa";
            }

            $responses = $this->client->getPool($endpoints);

            foreach ($chunk as $id) {
                $payload = $responses[$id] ?? null;
                $raw = [];

                if (is_array($payload)) {
                    $lastPage = (int) ($payload['meta']['last_page'] ?? 1);
                    $raw = $lastPage > 1
                        ? $this->safeFetchAll("/v1/kelas/{$id}/siswa")
                        : (is_array($payload['data'] ?? null) ? $payload['data'] : []);
                } else {
                    $raw = $this->safeFetchAll("/v1/kelas/{$id}/siswa");
                }

                $mapped = collect($raw)
                    ->map(fn (array $member): array => $this->mapClassStudent($member))
                    ->filter(fn (array $s): bool => $s['id'] > 0)
                    ->values()
                    ->all();

                $cacheKey = $this->key("class_students:{$id}");
                $this->memo[$cacheKey] = $mapped;
                Cache::put($cacheKey, $mapped, $this->ttl());
                $results->put($id, collect($mapped));
            }
        }

        return $results;
    }

    /**
     * @param  array<string, mixed>  $member
     * @return array<string, mixed>
     */
    protected function mapClassStudent(array $member): array
    {
        $siswa = $member['siswa'] ?? [];
        $siswaId = (int) ($member['siswa_id'] ?? $siswa['id'] ?? 0);

        return [
            'id' => $siswaId,
            'name' => (string) ($siswa['nama_lengkap'] ?? 'Siswa'),
            'identifier' => (string) ($siswa['nisn'] ?: ($siswa['nis'] ?? '-')),
            'nisn' => $siswa['nisn'] ?? null,
            'email' => (string) ($siswa['email'] ?? (($siswa['nisn'] ?? $siswaId).'@siswa.putraharapan.my.id')),
            'school_id' => isset($siswa['unit_id']) ? (int) $siswa['unit_id'] : null,
            'status' => (string) ($member['status'] ?? $siswa['status'] ?? 'aktif'),
        ];
    }

    /**
     * Get classes that a student belongs to.
     * Prefers dedicated endpoint `/v1/siswa/{id}/kelas` when available, with automatic fallback to cached class rosters.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function getStudentClasses(int $siswaId, ?int $academicYearId = null): Collection
    {
        if ($siswaId <= 0) {
            return collect();
        }

        $activeYearId = $this->getActiveAcademicYear()['id'] ?? null;
        if ($academicYearId !== null && $activeYearId !== null && $academicYearId === $activeYearId) {
            $indexKey = $this->key('student_class_index');
            $studentClassIndex = array_key_exists($indexKey, $this->memo)
                ? $this->memo[$indexKey]
                : ($this->memo[$indexKey] = Cache::get($indexKey));

            if (is_array($studentClassIndex) && isset($studentClassIndex[$siswaId])) {
                $kelasIds = $studentClassIndex[$siswaId];

                return $this->getClasses(null, $academicYearId)
                    ->whereIn('id', $kelasIds)
                    ->values();
            }
        }

        $cacheKey = $this->key("student_classes:{$siswaId}:".($academicYearId ?? 'all'));

        $classes = Cache::remember($cacheKey, $this->ttl(), function () use ($siswaId, $academicYearId): array {
            // Try dedicated MDM endpoint first if available
            try {
                $res = $this->client->get("/v1/siswa/{$siswaId}/kelas");
                $items = $res['data'] ?? $res;
                if (is_array($items) && $items !== []) {
                    $mapped = collect($items)->map(function (array $item): array {
                        $cls = $item['kelas'] ?? $item;

                        return [
                            'id' => (int) ($cls['id'] ?? 0),
                            'name' => (string) ($cls['nama_kelas'] ?? ''),
                            'level' => (string) ($cls['tingkat'] ?? ''),
                            'school_id' => isset($cls['unit_id']) ? (int) $cls['unit_id'] : null,
                            'school_name' => $cls['unit']['nama_unit'] ?? null,
                            'academic_year_id' => isset($cls['tahun_ajaran_id']) ? (int) $cls['tahun_ajaran_id'] : null,
                            'academic_year' => $cls['tahun_ajaran']['nama'] ?? null,
                            'homeroom_teacher_id' => isset($cls['wali_kelas_id']) ? (int) $cls['wali_kelas_id'] : null,
                            'homeroom_teacher_name' => $cls['wali_kelas']['nama'] ?? 'Belum Ditentukan',
                        ];
                    })->filter(fn (array $c): bool => $c['id'] > 0);

                    if ($academicYearId) {
                        $mapped = $mapped->where('academic_year_id', $academicYearId);
                    }

                    return $mapped->values()->all();
                }
            } catch (RequestException $e) {
                // Endpoint not deployed yet (404) -> fallback to scanning cached class rosters
                if ($e->response?->status() !== 404) {
                    Log::warning('MDM getStudentClasses error, falling back to roster scan.', ['error' => $e->getMessage()]);
                }
            } catch (Throwable) {
                // Fallback to cached roster scan
            }

            return $this->getClasses(null, $academicYearId)
                ->filter(fn (array $cls): bool => $this->getClassStudents($cls['id'])->contains('id', $siswaId))
                ->values()
                ->all();
        });

        return collect($classes);
    }

    /**
     * Fetch teacher-subject-class plotting from MDM `/v1/guru-mapel`.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function getGuruMapel(?int $unitId = null, ?int $academicYearId = null, bool $onlyActive = true): Collection
    {
        $items = $this->rememberMemo('guru_mapel', function (): array {
            $raw = $this->safeFetchAll('/v1/guru-mapel');

            return collect($raw)->map(fn (array $gm): array => [
                'id' => (int) ($gm['id'] ?? 0),
                'kelas_id' => (int) ($gm['kelas_id'] ?? 0),
                'mata_pelajaran_id' => (int) ($gm['mata_pelajaran_id'] ?? 0),
                'guru_id' => (int) ($gm['guru_id'] ?? 0),
                'tahun_ajaran_id' => isset($gm['tahun_ajaran_id']) ? (int) $gm['tahun_ajaran_id'] : null,
                'school_id' => isset($gm['kelas']['unit_id'])
                    ? (int) $gm['kelas']['unit_id']
                    : (isset($gm['mata_pelajaran']['unit_id']) ? (int) $gm['mata_pelajaran']['unit_id'] : null),
                'is_aktif' => (bool) ($gm['is_aktif'] ?? true),
                'keterangan' => $gm['keterangan'] ?? null,
            ])->filter(fn (array $gm): bool => $gm['kelas_id'] > 0 && $gm['mata_pelajaran_id'] > 0 && $gm['guru_id'] > 0)
                ->values()
                ->all();
        });

        return collect($items)
            ->when($onlyActive, fn (Collection $c) => $c->where('is_aktif', true))
            ->when($unitId, fn (Collection $c) => $c->where('school_id', $unitId))
            ->when($academicYearId, fn (Collection $c) => $c->where('tahun_ajaran_id', $academicYearId))
            ->values();
    }

    /**
     * Non-destructively ensure active MDM `/v1/guru-mapel` allocations exist in `class_subject_teacher`.
     * Runs at most once per MDM cache version to keep LMS course IDs stable and avoid repeated DB writes.
     */
    public function syncClassSubjectTeachers(): void
    {
        $this->rememberMemo('cst_synced', function (): bool {
            $activeYear = $this->getActiveAcademicYear();
            $allocations = $this->getGuruMapel(null, $activeYear['id'] ?? null, onlyActive: true);

            if ($allocations->isEmpty()) {
                return true;
            }

            $existing = ClassSubjectTeacher::query()
                ->get(['student_class_id', 'subject_id', 'teacher_id'])
                ->map(fn (ClassSubjectTeacher $r): string => "{$r->student_class_id}:{$r->subject_id}:{$r->teacher_id}")
                ->flip();

            $now = now();
            $toInsert = [];

            foreach ($allocations as $gm) {
                $composite = "{$gm['kelas_id']}:{$gm['mata_pelajaran_id']}:{$gm['guru_id']}";
                if ($existing->has($composite)) {
                    continue;
                }

                $existing->put($composite, true);
                $toInsert[] = [
                    'student_class_id' => $gm['kelas_id'],
                    'subject_id' => $gm['mata_pelajaran_id'],
                    'teacher_id' => $gm['guru_id'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            if ($toInsert !== []) {
                foreach (array_chunk($toInsert, 200) as $chunk) {
                    ClassSubjectTeacher::insertOrIgnore($chunk);
                }
            }

            return true;
        });
    }

    /**
     * Fetch lesson schedules for a specific class from MDM `/v1/kelas/{id}/jadwal`.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function getClassSchedule(int $kelasId, bool $onlyActive = true): Collection
    {
        if ($kelasId <= 0) {
            return collect();
        }

        $items = $this->rememberMemo("class_schedule:{$kelasId}", function () use ($kelasId): array {
            $raw = $this->safeFetchAll("/v1/kelas/{$kelasId}/jadwal");

            return collect($raw)
                ->map(fn (array $item): array => $this->mapScheduleItem($item))
                ->filter(fn (array $s): bool => $s['id'] > 0)
                ->values()
                ->all();
        });

        return collect($items)
            ->when($onlyActive, fn (Collection $c) => $c->where('is_aktif', true))
            ->values();
    }

    /**
     * Fetch lesson schedules from MDM `/v1/jadwal-pelajaran`, optionally filtered by teacher or academic year.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function getSchedules(?int $guruId = null, ?int $academicYearId = null, bool $onlyActive = true): Collection
    {
        $items = $this->rememberMemo('schedules', function (): array {
            $raw = $this->safeFetchAll('/v1/jadwal-pelajaran');

            return collect($raw)
                ->map(fn (array $item): array => $this->mapScheduleItem($item))
                ->filter(fn (array $s): bool => $s['id'] > 0)
                ->values()
                ->all();
        });

        return collect($items)
            ->when($onlyActive, fn (Collection $c) => $c->where('is_aktif', true))
            ->when($guruId, fn (Collection $c) => $c->where('guru_id', $guruId))
            ->when($academicYearId, fn (Collection $c) => $c->where('tahun_ajaran_id', $academicYearId))
            ->values();
    }

    /**
     * @param  array<string, mixed>  $item
     * @return array<string, mixed>
     */
    protected function mapScheduleItem(array $item): array
    {
        $jamMulai = substr((string) ($item['jam_mulai'] ?? ''), 0, 5);
        $jamSelesai = substr((string) ($item['jam_selesai'] ?? ''), 0, 5);

        return [
            'id' => (int) ($item['id'] ?? 0),
            'kelas_id' => (int) ($item['kelas_id'] ?? 0),
            'tahun_ajaran_id' => isset($item['tahun_ajaran_id']) ? (int) $item['tahun_ajaran_id'] : null,
            'mata_pelajaran_id' => (int) ($item['mata_pelajaran_id'] ?? 0),
            'subject_name' => (string) ($item['mata_pelajaran']['nama_mapel'] ?? '-'),
            'subject_code' => (string) ($item['mata_pelajaran']['kode_mapel'] ?? '-'),
            'guru_id' => (int) ($item['guru_id'] ?? 0),
            'teacher_name' => (string) ($item['guru']['nama'] ?? '-'),
            'ruang_id' => isset($item['ruang_id']) ? (int) $item['ruang_id'] : null,
            'room_name' => (string) ($item['ruang']['nama_ruang'] ?? '-'),
            'hari' => strtolower((string) ($item['hari'] ?? '')),
            'hari_label' => (string) ($item['hari_label'] ?? ucfirst((string) ($item['hari'] ?? ''))),
            'jam_ke' => isset($item['jam_ke']) ? (int) $item['jam_ke'] : null,
            'jam_mulai' => $jamMulai,
            'jam_selesai' => $jamSelesai,
            'is_aktif' => (bool) ($item['is_aktif'] ?? true),
        ];
    }

    /**
     * Fetch a single MDM user profile by ID (used during SSO callback to enrich karyawan_id / siswa_id).
     *
     * @return array<string, mixed>|null
     */
    public function findUserById(int $userId): ?array
    {
        try {
            $res = $this->client->get("/v1/users/{$userId}");

            return $res['data'] ?? $res;
        } catch (Throwable $e) {
            Log::warning("Gagal mengambil detail user MDM #{$userId}.", ['error' => $e->getMessage()]);

            return null;
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function safeFetchAll(string $endpoint): array
    {
        try {
            return $this->client->fetchAllPages($endpoint);
        } catch (Throwable $e) {
            if ($this->strictFetch) {
                throw $e;
            }

            Log::warning("Gagal mengambil data MDM dari {$endpoint}.", ['error' => $e->getMessage()]);

            return [];
        }
    }
}
