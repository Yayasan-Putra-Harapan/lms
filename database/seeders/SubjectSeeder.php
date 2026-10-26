<?php

namespace Database\Seeders;

use App\Models\School;
use App\Models\Subject;
use Illuminate\Database\Seeder;

class SubjectSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $smp = School::where('kode_unit', 'SMP-01')->first();
        $sma = School::where('kode_unit', 'SMA-01')->first();

        $subjects = [];

        if ($smp) {
            $smpSubjects = [
                ['mdm_id' => 301, 'name' => 'Matematika', 'code' => 'MTK-SMP'],
                ['mdm_id' => 302, 'name' => 'Ilmu Pengetahuan Alam (IPA)', 'code' => 'IPA-SMP'],
                ['mdm_id' => 303, 'name' => 'Bahasa Indonesia', 'code' => 'BIN-SMP'],
                ['mdm_id' => 304, 'name' => 'Bahasa Inggris', 'code' => 'BIG-SMP'],
                ['mdm_id' => 305, 'name' => 'Pendidikan Agama & Budi Pekerti', 'code' => 'PAI-SMP'],
                ['mdm_id' => 306, 'name' => 'Ilmu Pengetahuan Sosial (IPS)', 'code' => 'IPS-SMP'],
            ];

            foreach ($smpSubjects as $subject) {
                $subjects[] = array_merge($subject, ['school_id' => $smp->id]);
            }
        }

        if ($sma) {
            $smaSubjects = [
                ['mdm_id' => 311, 'name' => 'Fisika', 'code' => 'FIS-SMA'],
                ['mdm_id' => 312, 'name' => 'Kimia', 'code' => 'KIM-SMA'],
                ['mdm_id' => 313, 'name' => 'Biologi', 'code' => 'BIO-SMA'],
                ['mdm_id' => 314, 'name' => 'Matematika Peminatan', 'code' => 'MTKP-SMA'],
                ['mdm_id' => 315, 'name' => 'Bahasa Indonesia', 'code' => 'BIN-SMA'],
                ['mdm_id' => 316, 'name' => 'Bahasa Inggris', 'code' => 'BIG-SMA'],
                ['mdm_id' => 317, 'name' => 'Pendidikan Pancasila & Kewarganegaraan', 'code' => 'PPKN-SMA'],
            ];

            foreach ($smaSubjects as $subject) {
                $subjects[] = array_merge($subject, ['school_id' => $sma->id]);
            }
        }

        foreach ($subjects as $subjectData) {
            Subject::updateOrCreate(
                ['code' => $subjectData['code']],
                $subjectData
            );
        }
    }
}
