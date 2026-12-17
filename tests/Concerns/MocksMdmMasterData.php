<?php

namespace Tests\Concerns;

use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Support\Collection;

trait MocksMdmMasterData
{
    /**
     * Bind a mocked MdmMasterDataService with default test fixtures.
     *
     * @param  array{
     *     units?: array<int, array<string, mixed>>,
     *     academic_years?: array<int, array<string, mixed>>,
     *     subjects?: array<int, array<string, mixed>>,
     *     teachers?: array<int, array<string, mixed>>,
     *     students?: array<int, array<string, mixed>>,
     *     classes?: array<int, array<string, mixed>>,
     *     class_students?: array<int, array<int, array<string, mixed>>>,
     * }  $overrides
     */
    protected function mockMdmMasterData(array $overrides = []): void
    {
        $units = collect($overrides['units'] ?? [
            [
                'id' => 1,
                'kode_unit' => 'SD-01',
                'nama_unit' => 'SD Putra Harapan',
                'jenjang' => 'SD',
                'kepala_sekolah' => 'Kepala SD',
                'is_aktif' => true,
                'total_siswa' => 120,
                'total_karyawan' => 15,
            ],
            [
                'id' => 2,
                'kode_unit' => 'SMP-01',
                'nama_unit' => 'SMP Putra Harapan',
                'jenjang' => 'SMP',
                'kepala_sekolah' => 'Kepala SMP',
                'is_aktif' => true,
                'total_siswa' => 180,
                'total_karyawan' => 20,
            ],
        ]);

        $academicYears = collect($overrides['academic_years'] ?? [
            [
                'id' => 1,
                'kode' => '2026/2027-1',
                'nama' => '2026/2027',
                'semester' => 'ganjil',
                'tanggal_mulai' => '2026-07-01',
                'tanggal_selesai' => '2026-12-31',
                'is_aktif' => true,
            ],
        ]);

        $subjects = collect($overrides['subjects'] ?? [
            [
                'id' => 10,
                'code' => 'MTK-SMP',
                'name' => 'Matematika',
                'school_id' => 2,
                'school_name' => 'SMP Putra Harapan',
                'kelompok' => 'Umum',
                'beban_jam' => 4,
            ],
            [
                'id' => 11,
                'code' => 'BIN-SMP',
                'name' => 'Bahasa Indonesia',
                'school_id' => 2,
                'school_name' => 'SMP Putra Harapan',
                'kelompok' => 'Umum',
                'beban_jam' => 4,
            ],
        ]);

        $teachers = collect($overrides['teachers'] ?? [
            [
                'id' => 100,
                'name' => 'Budi Santoso, S.Pd',
                'email' => 'budi@putraharapan.sch.id',
                'identifier' => 'NIP-100',
                'school_id' => 2,
                'school_name' => 'SMP Putra Harapan',
            ],
            [
                'id' => 101,
                'name' => 'Siti Aminah, S.Pd',
                'email' => 'siti@putraharapan.sch.id',
                'identifier' => 'NIP-101',
                'school_id' => 1,
                'school_name' => 'SD Putra Harapan',
            ],
        ]);

        $students = collect($overrides['students'] ?? [
            [
                'id' => 200,
                'name' => 'Andi Pratama',
                'email' => 'andi@putraharapan.sch.id',
                'identifier' => 'NISN-200',
                'school_id' => 2,
                'school_name' => 'SMP Putra Harapan',
                'status' => 'aktif',
            ],
            [
                'id' => 201,
                'name' => 'Rina Kartika',
                'email' => 'rina@putraharapan.sch.id',
                'identifier' => 'NISN-201',
                'school_id' => 2,
                'school_name' => 'SMP Putra Harapan',
                'status' => 'aktif',
            ],
        ]);

        $classes = collect($overrides['classes'] ?? [
            [
                'id' => 300,
                'name' => '7A',
                'level' => '7',
                'school_id' => 2,
                'school_name' => 'SMP Putra Harapan',
                'academic_year_id' => 1,
                'academic_year' => '2026/2027',
                'homeroom_teacher_id' => 100,
                'homeroom_teacher_name' => 'Budi Santoso, S.Pd',
            ],
            [
                'id' => 301,
                'name' => '1A',
                'level' => '1',
                'school_id' => 1,
                'school_name' => 'SD Putra Harapan',
                'academic_year_id' => 1,
                'academic_year' => '2026/2027',
                'homeroom_teacher_id' => 101,
                'homeroom_teacher_name' => 'Siti Aminah, S.Pd',
            ],
        ]);

        $classStudents = $overrides['class_students'] ?? [
            300 => $students->where('school_id', 2)->values()->all(),
            301 => [],
        ];

        $schedules = collect($overrides['schedules'] ?? [
            [
                'id' => 1,
                'kelas_id' => 300,
                'tahun_ajaran_id' => 1,
                'mata_pelajaran_id' => 10,
                'subject_name' => 'Matematika',
                'subject_code' => 'MTK-SMP',
                'guru_id' => 100,
                'teacher_name' => 'Budi Santoso, S.Pd',
                'ruang_id' => 1,
                'room_name' => 'Ruang 7A',
                'hari' => 'senin',
                'hari_label' => 'Senin',
                'jam_ke' => 1,
                'jam_mulai' => '07:00',
                'jam_selesai' => '08:20',
                'is_aktif' => true,
            ],
        ]);

        $this->mock(MdmMasterDataService::class, function ($mock) use (
            $units,
            $academicYears,
            $subjects,
            $teachers,
            $students,
            $classes,
            $classStudents,
            $schedules
        ): void {
            $mock->shouldReceive('getUnits')
                ->andReturnUsing(fn (bool $onlyActive = false): Collection => $onlyActive ? $units->where('is_aktif', true)->values() : $units);

            $mock->shouldReceive('findUnit')
                ->andReturnUsing(fn (?int $id): ?array => $id ? $units->firstWhere('id', $id) : null);

            $mock->shouldReceive('getAcademicYears')->andReturn($academicYears);
            $mock->shouldReceive('getActiveAcademicYear')->andReturn($academicYears->firstWhere('is_aktif', true) ?? $academicYears->first());

            $mock->shouldReceive('getSubjects')
                ->andReturnUsing(fn (?int $unitId = null): Collection => $unitId ? $subjects->where('school_id', $unitId)->values() : $subjects);

            $mock->shouldReceive('findSubject')
                ->andReturnUsing(fn (?int $id): ?array => $id ? $subjects->firstWhere('id', $id) : null);

            $mock->shouldReceive('getTeachers')
                ->andReturnUsing(fn (?int $unitId = null): Collection => $unitId ? $teachers->where('school_id', $unitId)->values() : $teachers);

            $mock->shouldReceive('findTeacher')
                ->andReturnUsing(fn (?int $id): ?array => $id ? $teachers->firstWhere('id', $id) : null);

            $mock->shouldReceive('getStudents')
                ->andReturnUsing(fn (?int $unitId = null): Collection => $unitId ? $students->where('school_id', $unitId)->values() : $students);

            $mock->shouldReceive('findStudent')
                ->andReturnUsing(fn (?int $id): ?array => $id ? $students->firstWhere('id', $id) : null);

            $mock->shouldReceive('getClasses')
                ->andReturnUsing(function (?int $unitId = null, ?int $academicYearId = null) use ($classes): Collection {
                    return $classes
                        ->when($unitId, fn (Collection $c) => $c->where('school_id', $unitId))
                        ->when($academicYearId, fn (Collection $c) => $c->where('academic_year_id', $academicYearId))
                        ->values();
                });

            $mock->shouldReceive('findClass')
                ->andReturnUsing(fn (?int $id): ?array => $id ? $classes->firstWhere('id', $id) : null);

            $mock->shouldReceive('getClassStudents')
                ->andReturnUsing(fn (int $kelasId): Collection => collect($classStudents[$kelasId] ?? []));

            $mock->shouldReceive('getClassStudentsBatch')
                ->andReturnUsing(function (array $kelasIds) use ($classStudents): Collection {
                    $results = collect();
                    foreach ($kelasIds as $id) {
                        $results->put((int) $id, collect($classStudents[(int) $id] ?? []));
                    }

                    return $results;
                });

            $mock->shouldReceive('getStudentClasses')
                ->andReturnUsing(function (int $siswaId, ?int $academicYearId = null) use ($classes, $classStudents): Collection {
                    return $classes->filter(function (array $cls) use ($siswaId, $academicYearId, $classStudents): bool {
                        if ($academicYearId && ($cls['academic_year_id'] ?? null) !== $academicYearId) {
                            return false;
                        }

                        return collect($classStudents[$cls['id']] ?? [])->contains('id', $siswaId);
                    })->values();
                });

            $mock->shouldReceive('findUserById')->andReturn(null);
            $mock->shouldReceive('clearCache')->andReturnNull();
            $mock->shouldReceive('warmCache')->andReturn(['ok' => true, 'version' => 2, 'duration_ms' => 5]);
            $mock->shouldReceive('getGuruMapel')->andReturn(collect($overrides['guru_mapel'] ?? []));
            $mock->shouldReceive('syncClassSubjectTeachers')->andReturnNull();
            $mock->shouldReceive('getClassSchedule')
                ->andReturnUsing(fn (int $kelasId): Collection => $schedules->where('kelas_id', $kelasId)->values());
            $mock->shouldReceive('getSchedules')
                ->andReturnUsing(function (?int $guruId = null, ?int $academicYearId = null) use ($schedules): Collection {
                    return $schedules
                        ->when($guruId, fn (Collection $c) => $c->where('guru_id', $guruId))
                        ->when($academicYearId, fn (Collection $c) => $c->where('tahun_ajaran_id', $academicYearId))
                        ->values();
                });
        });
    }
}
