<?php

namespace Database\Seeders;

use App\Models\School;
use Illuminate\Database\Seeder;

class SchoolSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $schools = [
            [
                'mdm_id' => 101,
                'kode_unit' => 'SMP-01',
                'nama_unit' => 'SMP Putra Harapan',
                'jenjang' => 'SMP',
                'alamat' => 'Jl. Pendidikan Utama No. 45, Jakarta Selatan',
                'telepon' => '021-7890123',
                'email' => 'smp@putraharapan.sch.id',
                'kepala_sekolah' => 'Bambang Setyadi, M.Pd.',
                'is_aktif' => true,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
            [
                'mdm_id' => 102,
                'kode_unit' => 'SMA-01',
                'nama_unit' => 'SMA Putra Harapan',
                'jenjang' => 'SMA',
                'alamat' => 'Jl. Pendidikan Utama No. 47, Jakarta Selatan',
                'telepon' => '021-7890124',
                'email' => 'sma@putraharapan.sch.id',
                'kepala_sekolah' => 'Dr. Hj. Sri Wahyuni, M.Si.',
                'is_aktif' => true,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
            [
                'mdm_id' => 103,
                'kode_unit' => 'SD-01',
                'nama_unit' => 'SD Putra Harapan',
                'jenjang' => 'SD',
                'alamat' => 'Jl. Pendidikan Utama No. 43, Jakarta Selatan',
                'telepon' => '021-7890122',
                'email' => 'sd@putraharapan.sch.id',
                'kepala_sekolah' => 'Supriyadi, S.Pd.',
                'is_aktif' => false,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
            [
                'mdm_id' => 104,
                'kode_unit' => 'BRD-01',
                'nama_unit' => 'Putra Harapan Boarding School',
                'jenjang' => 'Boarding',
                'alamat' => 'Jl. Puncak Raya Km. 12, Bogor',
                'telepon' => '0251-8390125',
                'email' => 'boarding@putraharapan.sch.id',
                'kepala_sekolah' => 'K.H. Ahmad Dahlan, Lc., M.A.',
                'is_aktif' => false,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
        ];

        foreach ($schools as $schoolData) {
            School::updateOrCreate(
                ['kode_unit' => $schoolData['kode_unit']],
                $schoolData
            );
        }
    }
}
