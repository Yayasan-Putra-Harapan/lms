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
                'kode' => 'AY-2024-2025-GNJ',
                'nama' => '2024/2025',
                'semester' => 'Ganjil',
                'tanggal_mulai' => '2024-07-15',
                'tanggal_selesai' => '2024-12-20',
                'is_aktif' => false,
                'total_kelas' => 0,
            ],
            [
                'mdm_id' => 202,
                'kode' => 'AY-2024-2025-GNP',
                'nama' => '2024/2025',
                'semester' => 'Genap',
                'tanggal_mulai' => '2025-01-06',
                'tanggal_selesai' => '2025-06-20',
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
