<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use Illuminate\Database\Seeder;

class AcademicYearSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $academicYears = [
            [
                'mdm_id' => 201,
                'kode' => 'AY-2025-2026-GNP',
                'nama' => '2025/2026',
                'semester' => 'Genap',
                'tanggal_mulai' => '2026-01-05',
                'tanggal_selesai' => '2026-06-19',
                'is_aktif' => false,
                'total_kelas' => 0,
            ],
            [
                'mdm_id' => 202,
                'kode' => 'AY-2026-2027-GNJ',
                'nama' => '2026/2027',
                'semester' => 'Ganjil',
                'tanggal_mulai' => '2026-07-13',
                'tanggal_selesai' => '2026-12-18',
                'is_aktif' => true,
                'total_kelas' => 0,
            ],
        ];

        foreach ($academicYears as $yearData) {
            AcademicYear::updateOrCreate(
                ['kode' => $yearData['kode']],
                $yearData
            );
        }
    }
}
