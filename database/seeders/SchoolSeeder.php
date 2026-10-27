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
        // Bersihkan data dummy lama jika ada
        School::where('kode_unit', 'BRD-01')->delete();

        $schools = [
            [
                'mdm_id' => 101,
                'kode_unit' => 'SMP-01',
                'nama_unit' => 'SMP Reguler Putra Harapan',
                'jenjang' => 'SMP',
                'alamat' => 'Jl. Pendidikan Utama No. 45, Jakarta Selatan',
                'telepon' => '021-7890123',
                'email' => 'smp.reguler@putraharapan.sch.id',
                'kepala_sekolah' => 'Bambang Setyadi, M.Pd.',
                'is_aktif' => true,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
            [
                'mdm_id' => 102,
                'kode_unit' => 'SMA-01',
                'nama_unit' => 'SMA Reguler Putra Harapan',
                'jenjang' => 'SMA',
                'alamat' => 'Jl. Pendidikan Utama No. 47, Jakarta Selatan',
                'telepon' => '021-7890124',
                'email' => 'sma.reguler@putraharapan.sch.id',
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
                'is_aktif' => true,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
            [
                'mdm_id' => 104,
                'kode_unit' => 'KB-01',
                'nama_unit' => 'Playgroup Putra Harapan',
                'jenjang' => 'Playgroup',
                'alamat' => 'Jl. Pendidikan Utama No. 41, Jakarta Selatan',
                'telepon' => '021-7890120',
                'email' => 'playgroup@putraharapan.sch.id',
                'kepala_sekolah' => 'Nurul Hidayah, S.Pd.AUD',
                'is_aktif' => true,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
            [
                'mdm_id' => 105,
                'kode_unit' => 'TK-01',
                'nama_unit' => 'TK Putra Harapan',
                'jenjang' => 'TK',
                'alamat' => 'Jl. Pendidikan Utama No. 41, Jakarta Selatan',
                'telepon' => '021-7890121',
                'email' => 'tk@putraharapan.sch.id',
                'kepala_sekolah' => 'Fatimah Az-Zahra, S.Pd.',
                'is_aktif' => true,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
            [
                'mdm_id' => 106,
                'kode_unit' => 'SMP-BRD',
                'nama_unit' => 'SMP Boarding Putra Harapan',
                'jenjang' => 'SMP Boarding',
                'alamat' => 'Jl. Puncak Raya Km. 12, Cisarua, Bogor',
                'telepon' => '0251-8390125',
                'email' => 'smp.boarding@putraharapan.sch.id',
                'kepala_sekolah' => 'K.H. Ahmad Dahlan, Lc., M.A.',
                'is_aktif' => true,
                'total_siswa' => 0,
                'total_karyawan' => 0,
            ],
            [
                'mdm_id' => 107,
                'kode_unit' => 'SMA-BRD',
                'nama_unit' => 'SMA Boarding Putra Harapan',
                'jenjang' => 'SMA Boarding',
                'alamat' => 'Jl. Puncak Raya Km. 14, Cisarua, Bogor',
                'telepon' => '0251-8390126',
                'email' => 'sma.boarding@putraharapan.sch.id',
                'kepala_sekolah' => 'Dr. H. Muhammad Ilyas, M.Ag.',
                'is_aktif' => true,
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
