<?php

namespace Tests\Feature;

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
use App\Services\Mdm\MdmSyncService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MdmSyncServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.mdm.base_url' => 'https://mdm.putraharapan.my.id/api',
            'services.mdm.token' => 'sk-yayasan-ph-test-token',
            'services.mdm.timeout' => 5,
            'services.mdm.verify_ssl' => true,
        ]);
    }

    public function test_full_mdm_sync_is_idempotent_and_maps_all_entities(): void
    {
        $this->fakeMdmEndpoints();

        /** @var MdmSyncService $service */
        $service = app(MdmSyncService::class);

        $firstRun = $service->sync('all');

        $this->assertSame(['fetched' => 2, 'created' => 2, 'updated' => 0], $firstRun['units']);
        $this->assertSame(['fetched' => 1, 'created' => 1, 'updated' => 0], $firstRun['academic_years']);
        $this->assertSame(['fetched' => 1, 'created' => 1, 'updated' => 0], $firstRun['subjects']);
        $this->assertSame(['fetched' => 1, 'created' => 1, 'updated' => 0], $firstRun['parents']);
        $this->assertSame(['fetched' => 1, 'created' => 1, 'updated' => 0], $firstRun['teachers']);
        $this->assertSame(['fetched' => 1, 'created' => 1, 'updated' => 0], $firstRun['students']);
        $this->assertSame(['fetched' => 2, 'created' => 2, 'updated' => 0], $firstRun['users']);
        $this->assertSame(['fetched' => 1, 'created' => 1, 'updated' => 0], $firstRun['classes']);
        $this->assertSame(['fetched' => 1, 'created' => 1, 'updated' => 0], $firstRun['class_members']);

        $this->assertDatabaseHas('schools', ['mdm_id' => 101, 'kode_unit' => 'SMP-01']);
        $this->assertDatabaseHas('schools', ['mdm_id' => 102, 'kode_unit' => 'SMA-01']);
        $this->assertDatabaseHas('academic_years', ['mdm_id' => 10, 'nama' => '2026/2027']);
        $this->assertDatabaseHas('subjects', ['mdm_id' => 55, 'code' => 'MAT', 'name' => 'Matematika']);
        $this->assertDatabaseHas('parent_profiles', ['mdm_id' => 77, 'nama_ayah' => 'Hendra Pratama']);
        $this->assertDatabaseHas('teacher_profiles', ['mdm_id' => 201, 'nip' => '198901012015031001']);
        $this->assertDatabaseHas('student_profiles', ['mdm_id' => 301, 'nisn' => '0071234501']);

        $teacherUser = User::where('mdm_id', 901)->firstOrFail();
        $studentUser = User::where('mdm_id', 902)->firstOrFail();
        $this->assertSame(UserRole::Teacher, $teacherUser->role);
        $this->assertSame(UserRole::Student, $studentUser->role);
        $this->assertSame($teacherUser->id, TeacherProfile::where('mdm_id', 201)->value('user_id'));
        $this->assertSame($studentUser->id, StudentProfile::where('mdm_id', 301)->value('user_id'));

        $class = StudentClass::where('mdm_id', 401)->firstOrFail();
        $this->assertSame($teacherUser->id, $class->homeroom_teacher_id);
        $this->assertTrue($class->students()->where('users.id', $studentUser->id)->exists());

        $this->assertSame(9, MdmSyncLog::where('status', 'success')->count());

        // Jalankan sync kedua kali -> harus idempoten (0 created, semua updated)
        $secondRun = $service->sync('all');
        $this->assertSame(0, $secondRun['units']['created']);
        $this->assertSame(2, $secondRun['units']['updated']);
        $this->assertSame(0, $secondRun['users']['created']);
        $this->assertSame(2, $secondRun['users']['updated']);
        $this->assertSame(0, $secondRun['class_members']['created']);
        $this->assertSame(1, $secondRun['class_members']['updated']);

        $this->assertSame(2, School::count());
        $this->assertSame(1, AcademicYear::count());
        $this->assertSame(1, Subject::count());
        $this->assertSame(1, ParentProfile::count());
    }

    public function test_artisan_mdm_sync_command_runs_successfully(): void
    {
        $this->fakeMdmEndpoints();

        $this->artisan('mdm:sync', ['--entity' => 'units'])
            ->assertExitCode(0);

        $this->assertSame(2, School::count());
    }

    public function test_sync_users_maps_real_mdm_roles_and_skips_non_academic_roles(): void
    {
        School::create(['mdm_id' => 101, 'kode_unit' => 'SMP-01', 'nama_unit' => 'SMP Putra Harapan']);

        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/users*' => Http::response([
                'data' => [
                    ['id' => 1, 'name' => 'Super', 'email' => 'super@ph.id', 'role' => 'superadmin', 'unit_id' => 101, 'is_aktif' => true],
                    ['id' => 2, 'name' => 'Ketua', 'email' => 'ketua@ph.id', 'role' => 'ketua_yayasan', 'unit_id' => 101, 'is_aktif' => true],
                    ['id' => 3, 'name' => 'Kepsek', 'email' => 'kepsek@ph.id', 'role' => 'kepala_sekolah', 'unit_id' => 101, 'is_aktif' => true],
                    ['id' => 4, 'name' => 'Admin Unit', 'email' => 'tu@ph.id', 'role' => 'administrasi', 'unit_id' => 101, 'is_aktif' => true],
                    ['id' => 5, 'name' => 'Guru', 'email' => 'guru@ph.id', 'role' => 'guru', 'unit_id' => 101, 'is_aktif' => true],
                    ['id' => 6, 'name' => 'Siswa', 'email' => 'siswa@ph.id', 'role' => 'siswa', 'unit_id' => 101, 'is_aktif' => true],
                    ['id' => 7, 'name' => 'Staf', 'email' => 'staf@ph.id', 'role' => 'staf', 'unit_id' => 101, 'karyawan_id' => 99, 'is_aktif' => true],
                    ['id' => 8, 'name' => 'Keuangan', 'email' => 'keu@ph.id', 'role' => 'keuangan', 'unit_id' => 101, 'karyawan_id' => 98, 'is_aktif' => true],
                    ['id' => 9, 'name' => 'Ortu', 'email' => 'ortu@ph.id', 'role' => 'orang_tua', 'unit_id' => null, 'orang_tua_id' => 77, 'is_aktif' => true],
                ],
                'meta' => ['current_page' => 1, 'last_page' => 1],
            ]),
        ]);

        /** @var MdmSyncService $service */
        $service = app(MdmSyncService::class);
        $result = $service->sync('users');

        $this->assertSame(9, $result['users']['fetched']);
        $this->assertSame(6, $result['users']['created']);

        $this->assertSame(UserRole::YayasanAdmin, User::where('mdm_id', 1)->value('role'));
        $this->assertSame(UserRole::YayasanAdmin, User::where('mdm_id', 2)->value('role'));
        $this->assertSame(UserRole::SchoolAdmin, User::where('mdm_id', 3)->value('role'));
        $this->assertSame(UserRole::SchoolAdmin, User::where('mdm_id', 4)->value('role'));
        $this->assertSame(UserRole::Teacher, User::where('mdm_id', 5)->value('role'));
        $this->assertSame(UserRole::Student, User::where('mdm_id', 6)->value('role'));

        $this->assertDatabaseMissing('users', ['mdm_id' => 7]);
        $this->assertDatabaseMissing('users', ['mdm_id' => 8]);
        $this->assertDatabaseMissing('users', ['mdm_id' => 9]);
    }

    public function test_sync_class_members_removes_transferred_mdm_students_but_keeps_manual_enrollments(): void
    {
        $school = School::create(['mdm_id' => 101, 'kode_unit' => 'SMP-01', 'nama_unit' => 'SMP Putra Harapan']);
        $year = AcademicYear::create(['mdm_id' => 10, 'nama' => '2026/2027', 'is_aktif' => true]);
        $class = StudentClass::create([
            'mdm_id' => 401,
            'school_id' => $school->id,
            'academic_year_id' => $year->id,
            'name' => 'Kelas 7-A',
        ]);

        $transferredOutStudent = User::factory()->create([
            'role' => UserRole::Student,
            'school_id' => $school->id,
            'mdm_id' => 901,
            'mdm_siswa_id' => 301,
        ]);
        $stayingStudent = User::factory()->create([
            'role' => UserRole::Student,
            'school_id' => $school->id,
            'mdm_id' => 902,
            'mdm_siswa_id' => 302,
        ]);
        $manualStudent = User::factory()->create([
            'role' => UserRole::Student,
            'school_id' => $school->id,
            'mdm_id' => null,
        ]);

        DB::table('class_student')->insert([
            ['mdm_id' => 501, 'student_class_id' => $class->id, 'student_id' => $transferredOutStudent->id],
            ['mdm_id' => 502, 'student_class_id' => $class->id, 'student_id' => $stayingStudent->id],
            ['mdm_id' => null, 'student_class_id' => $class->id, 'student_id' => $manualStudent->id],
        ]);

        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/kelas/401/siswa*' => Http::response([
                'data' => [[
                    'id' => 502,
                    'siswa_id' => 302,
                    'kelas_id' => 401,
                    'status' => 'aktif',
                ]],
                'meta' => ['current_page' => 1, 'last_page' => 1],
            ]),
        ]);

        app(MdmSyncService::class)->sync('class_members');

        $this->assertDatabaseMissing('class_student', [
            'student_class_id' => $class->id,
            'student_id' => $transferredOutStudent->id,
        ]);
        $this->assertDatabaseHas('class_student', [
            'student_class_id' => $class->id,
            'student_id' => $stayingStudent->id,
        ]);
        $this->assertDatabaseHas('class_student', [
            'student_class_id' => $class->id,
            'student_id' => $manualStudent->id,
        ]);
    }

    public function test_sync_users_deactivates_existing_user_when_mdm_role_becomes_non_academic(): void
    {
        $existingUser = User::factory()->create([
            'mdm_id' => 777,
            'role' => UserRole::Teacher,
            'is_aktif' => true,
        ]);

        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/users*' => Http::response([
                'data' => [[
                    'id' => 777,
                    'name' => $existingUser->name,
                    'email' => $existingUser->email,
                    'role' => 'staf',
                    'is_aktif' => true,
                ]],
                'meta' => ['current_page' => 1, 'last_page' => 1],
            ]),
        ]);

        app(MdmSyncService::class)->sync('users');

        $this->assertFalse((bool) $existingUser->fresh()->is_aktif);
    }

    private function fakeMdmEndpoints(): void
    {
        Http::fake(function ($request) {
            $url = $request->url();

            // Pagination check for /v1/units (2 pages)
            if (str_contains($url, '/v1/units')) {
                $page = str_contains($url, 'page=2') ? 2 : 1;

                return Http::response([
                    'data' => $page === 1
                        ? [[
                            'id' => 101,
                            'kode_unit' => 'SMP-01',
                            'nama_unit' => 'SMP Putra Harapan',
                            'jenjang' => 'SMP',
                            'is_aktif' => true,
                            'total_siswa' => 120,
                            'total_karyawan' => 15,
                        ]]
                        : [[
                            'id' => 102,
                            'kode_unit' => 'SMA-01',
                            'nama_unit' => 'SMA Putra Harapan',
                            'jenjang' => 'SMA',
                            'is_aktif' => true,
                            'total_siswa' => 100,
                            'total_karyawan' => 12,
                        ]],
                    'meta' => ['current_page' => $page, 'last_page' => 2],
                ]);
            }

            if (str_contains($url, '/v1/tahun-ajaran')) {
                return Http::response([
                    'data' => [[
                        'id' => 10,
                        'kode' => '2026-1',
                        'nama' => '2026/2027',
                        'semester' => 'Ganjil',
                        'tanggal_mulai' => '2026-07-15',
                        'tanggal_selesai' => '2026-12-20',
                        'is_aktif' => true,
                        'total_kelas' => 6,
                    ]],
                    'meta' => ['current_page' => 1, 'last_page' => 1],
                ]);
            }

            if (str_contains($url, '/v1/mata-pelajaran')) {
                return Http::response([
                    'data' => [[
                        'id' => 55,
                        'kode_mapel' => 'MAT',
                        'nama_mapel' => 'Matematika',
                        'unit_id' => 101,
                        'kelompok' => 'Umum',
                        'beban_jam' => 4,
                    ]],
                    'meta' => ['current_page' => 1, 'last_page' => 1],
                ]);
            }

            if (str_contains($url, '/v1/orang-tua')) {
                return Http::response([
                    'data' => [[
                        'id' => 77,
                        'no_kk' => '3302010101010001',
                        'nama_ayah' => 'Hendra Pratama',
                        'nama_ibu' => 'Siti Aminah',
                        'telepon' => '081234567890',
                        'alamat' => 'Purwokerto',
                        'total_siswa' => 1,
                    ]],
                    'meta' => ['current_page' => 1, 'last_page' => 1],
                ]);
            }

            if (str_contains($url, '/v1/karyawan')) {
                return Http::response([
                    'data' => [[
                        'id' => 201,
                        'nip' => '198901012015031001',
                        'nik' => '3302010101890001',
                        'nama' => 'Budi Santoso, S.Pd',
                        'jenis_kelamin' => 'L',
                        'tanggal_lahir' => '1989-01-01',
                        'unit_id' => 101,
                        'role' => 'guru',
                        'status_kepegawaian' => 'Tetap',
                        'telepon' => '081211112222',
                        'email' => 'budi.guru@putraharapan.sch.id',
                        'tanggal_masuk' => '2015-03-01',
                        'is_aktif' => true,
                        'foto_url' => 'https://mdm.putraharapan.my.id/storage/budi.jpg',
                    ]],
                    'meta' => ['current_page' => 1, 'last_page' => 1],
                ]);
            }

            if (str_contains($url, '/v1/siswa')) {
                return Http::response([
                    'data' => [[
                        'id' => 301,
                        'nisn' => '0071234501',
                        'nis' => '2026001',
                        'nama_lengkap' => 'Andi Pratama',
                        'jenis_kelamin' => 'L',
                        'tempat_lahir' => 'Banyumas',
                        'tanggal_lahir' => '2012-05-10',
                        'agama' => 'Islam',
                        'unit_id' => 101,
                        'orang_tua_id' => 77,
                        'alamat' => 'Purwokerto',
                        'angkatan' => 2026,
                        'status' => 'aktif',
                        'foto_url' => 'https://mdm.putraharapan.my.id/storage/andi.jpg',
                    ]],
                    'meta' => ['current_page' => 1, 'last_page' => 1],
                ]);
            }

            if (str_contains($url, '/v1/users')) {
                return Http::response([
                    'data' => [
                        [
                            'id' => 901,
                            'name' => 'Budi Santoso, S.Pd',
                            'username' => 'budi.guru',
                            'email' => 'budi.guru@putraharapan.sch.id',
                            'role' => 'guru',
                            'unit_id' => 101,
                            'is_aktif' => true,
                            'karyawan_id' => 201,
                            'karyawan' => ['nip' => '198901012015031001'],
                            'siswa_id' => null,
                            'orang_tua_id' => null,
                        ],
                        [
                            'id' => 902,
                            'name' => 'Andi Pratama',
                            'username' => 'andi.siswa',
                            'email' => 'andi.siswa@putraharapan.sch.id',
                            'role' => 'siswa',
                            'unit_id' => 101,
                            'is_aktif' => true,
                            'karyawan_id' => null,
                            'siswa_id' => 301,
                            'siswa' => ['nisn' => '0071234501'],
                            'orang_tua_id' => null,
                        ],
                    ],
                    'meta' => ['current_page' => 1, 'last_page' => 1],
                ]);
            }

            if (str_contains($url, '/v1/kelas/401/siswa')) {
                return Http::response([
                    'data' => [[
                        'id' => 501,
                        'siswa_id' => 301,
                        'kelas_id' => 401,
                        'tahun_ajaran_id' => 10,
                        'tanggal_masuk' => '2026-07-15',
                        'status' => 'aktif',
                        'keterangan' => null,
                    ]],
                    'meta' => ['current_page' => 1, 'last_page' => 1],
                ]);
            }

            if (str_contains($url, '/v1/kelas')) {
                return Http::response([
                    'data' => [[
                        'id' => 401,
                        'kode_kelas' => '7A',
                        'nama_kelas' => 'Kelas 7-A',
                        'tingkat' => 7,
                        'unit_id' => 101,
                        'tahun_ajaran_id' => 10,
                        'wali_kelas_id' => 201,
                        'kapasitas' => 32,
                    ]],
                    'meta' => ['current_page' => 1, 'last_page' => 1],
                ]);
            }

            return Http::response(['data' => []]);
        });
    }
}
