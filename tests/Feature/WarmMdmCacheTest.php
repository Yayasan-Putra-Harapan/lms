<?php

namespace Tests\Feature;

use App\Services\Mdm\MdmApiClient;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WarmMdmCacheTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.mdm.base_url' => 'https://mdm.example.test/api',
            'services.mdm.token' => 'test-token',
            'services.mdm.cache_ttl' => 1800,
        ]);
    }

    public function test_warm_cache_performs_atomic_swap_and_builds_student_class_index(): void
    {
        Cache::forever('mdm:cache_version', 1);

        Http::fake([
            'https://mdm.example.test/api/v1/units*' => Http::response([
                'data' => [['id' => 4, 'kode_unit' => 'SMP', 'nama_unit' => 'SMP Putra Harapan', 'jenjang' => 'SMP', 'is_aktif' => true]],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/tahun-ajaran*' => Http::response([
                'data' => [['id' => 5, 'kode' => '2026', 'nama' => '2026/2027', 'semester' => 'ganjil', 'is_aktif' => true]],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/mata-pelajaran*' => Http::response([
                'data' => [['id' => 27, 'kode_mapel' => 'BIN-SMP', 'nama_mapel' => 'Bahasa Indonesia', 'unit_id' => 4]],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/guru-mapel*' => Http::response([
                'data' => [['id' => 1, 'kelas_id' => 163, 'mata_pelajaran_id' => 27, 'guru_id' => 23, 'tahun_ajaran_id' => 5, 'is_aktif' => true, 'kelas' => ['unit_id' => 4]]],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/guru*' => Http::response([
                'data' => [['id' => 23, 'nama' => 'Andhika Guru', 'email' => 'andhika@putraharapan.my.id', 'nip' => '123', 'unit_id' => 4]],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/siswa*' => Http::response([
                'data' => [['id' => 70, 'nama_lengkap' => 'Niam Agus', 'nisn' => '123456', 'unit_id' => 4, 'jenis_kelamin' => 'L', 'status' => 'aktif']],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/kelas/163/siswa*' => Http::response([
                'data' => [['siswa_id' => 70, 'status' => 'aktif', 'siswa' => ['id' => 70, 'nama_lengkap' => 'Niam Agus', 'nisn' => '123456', 'unit_id' => 4]]],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/kelas*' => Http::response([
                'data' => [['id' => 163, 'kode_kelas' => '7A', 'nama_kelas' => 'Kelas 7A', 'tingkat' => '7', 'unit_id' => 4, 'tahun_ajaran_id' => 5, 'wali_kelas_id' => 23]],
                'meta' => ['last_page' => 1],
            ], 200),
            'https://mdm.example.test/api/v1/jadwal-pelajaran*' => Http::response([
                'data' => [[
                    'id' => 10,
                    'kelas_id' => 163,
                    'tahun_ajaran_id' => 5,
                    'mata_pelajaran_id' => 27,
                    'mata_pelajaran' => ['nama_mapel' => 'Bahasa Indonesia', 'kode_mapel' => 'BIN-SMP'],
                    'guru_id' => 23,
                    'guru' => ['nama' => 'Andhika Guru'],
                    'ruang_id' => 1,
                    'ruang' => ['nama_ruang' => 'R. 7A'],
                    'hari' => 'senin',
                    'hari_label' => 'Senin',
                    'jam_ke' => 1,
                    'jam_mulai' => '07:00',
                    'jam_selesai' => '08:20',
                    'is_aktif' => true,
                ]],
                'meta' => ['last_page' => 1],
            ], 200),
        ]);

        $mdm = new MdmMasterDataService(app(MdmApiClient::class));
        $result = $mdm->warmCache();

        $this->assertTrue($result['ok']);
        $this->assertSame(2, $result['version']);
        $this->assertSame(2, Cache::get('mdm:cache_version'));
        $this->assertTrue(Cache::has('mdm:v2:student_class_index'));
        $this->assertTrue(Cache::has('mdm:v2:students'));

        // Student class lookup uses student_class_index without calling /v1/siswa/{id}/kelas
        $studentClasses = $mdm->getStudentClasses(70, 5);
        $this->assertCount(1, $studentClasses);
        $this->assertSame(163, $studentClasses->first()['id']);
        Http::assertNotSent(fn ($req) => str_contains($req->url(), '/v1/siswa/70/kelas'));

        // Derived class schedule is served from cache
        $classSchedule = $mdm->getClassSchedule(163);
        $this->assertCount(1, $classSchedule);
        $this->assertSame('Bahasa Indonesia', $classSchedule->first()['subject_name']);

        // Guru-mapel synced to class_subject_teacher
        $this->assertDatabaseHas('class_subject_teacher', [
            'student_class_id' => 163,
            'subject_id' => 27,
            'teacher_id' => 23,
        ]);
    }

    public function test_warm_cache_keeps_previous_version_when_mdm_api_fails(): void
    {
        Cache::forever('mdm:cache_version', 3);
        Cache::put('mdm:v3:units', [['id' => 4, 'nama_unit' => 'SMP Existing']], 1800);

        Http::fake([
            'https://mdm.example.test/api/*' => Http::response(['message' => 'Service Unavailable'], 503),
        ]);

        $this->artisan('mdm:warm-cache')->assertExitCode(1);

        $this->assertSame(3, Cache::get('mdm:cache_version'));
        $this->assertSame('SMP Existing', Cache::get('mdm:v3:units')[0]['nama_unit']);
    }
}
