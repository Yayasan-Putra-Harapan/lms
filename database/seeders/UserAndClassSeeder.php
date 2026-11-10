<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\AcademicYear;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserAndClassSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $defaultPassword = Hash::make('password');

        $smp = School::where('kode_unit', 'SMP-01')->firstOrFail();
        $sma = School::where('kode_unit', 'SMA-01')->firstOrFail();
        $activeYear = AcademicYear::where('is_aktif', true)->firstOrFail();

        // 1. Admin Yayasan (Lintas Sekolah)
        User::updateOrCreate(
            ['email' => 'admin.yayasan@putraharapan.sch.id'],
            [
                'name' => 'Admin Yayasan Putra Harapan',
                'password' => $defaultPassword,
                'role' => UserRole::YayasanAdmin,
                'identifier' => 'ADM-YYS-001',
                'school_id' => null,
                'mdm_id' => 1001,
            ]
        );

        // 2. Admin Sekolah
        User::updateOrCreate(
            ['email' => 'admin.smp@putraharapan.sch.id'],
            [
                'name' => 'Admin SMP Putra Harapan',
                'password' => $defaultPassword,
                'role' => UserRole::SchoolAdmin,
                'identifier' => 'ADM-SMP-001',
                'school_id' => $smp->id,
                'mdm_id' => 1002,
            ]
        );

        User::updateOrCreate(
            ['email' => 'admin.sma@putraharapan.sch.id'],
            [
                'name' => 'Admin SMA Putra Harapan',
                'password' => $defaultPassword,
                'role' => UserRole::SchoolAdmin,
                'identifier' => 'ADM-SMA-001',
                'school_id' => $sma->id,
                'mdm_id' => 1003,
            ]
        );

        $pg = School::where('kode_unit', 'KB-01')->first();
        if ($pg) {
            User::updateOrCreate(
                ['email' => 'admin.playgroup@putraharapan.sch.id'],
                [
                    'name' => 'Admin Playgroup Putra Harapan',
                    'password' => $defaultPassword,
                    'role' => UserRole::SchoolAdmin,
                    'identifier' => 'ADM-PG-001',
                    'school_id' => $pg->id,
                    'mdm_id' => 1004,
                ]
            );
        }

        $tk = School::where('kode_unit', 'TK-01')->first();
        if ($tk) {
            User::updateOrCreate(
                ['email' => 'admin.tk@putraharapan.sch.id'],
                [
                    'name' => 'Admin TK Putra Harapan',
                    'password' => $defaultPassword,
                    'role' => UserRole::SchoolAdmin,
                    'identifier' => 'ADM-TK-001',
                    'school_id' => $tk->id,
                    'mdm_id' => 1005,
                ]
            );
        }

        $sd = School::where('kode_unit', 'SD-01')->first();
        if ($sd) {
            User::updateOrCreate(
                ['email' => 'admin.sd@putraharapan.sch.id'],
                [
                    'name' => 'Admin SD Putra Harapan',
                    'password' => $defaultPassword,
                    'role' => UserRole::SchoolAdmin,
                    'identifier' => 'ADM-SD-001',
                    'school_id' => $sd->id,
                    'mdm_id' => 1006,
                ]
            );
        }

        $smpBrd = School::where('kode_unit', 'SMP-BRD')->first();
        if ($smpBrd) {
            User::updateOrCreate(
                ['email' => 'admin.smpbrd@putraharapan.sch.id'],
                [
                    'name' => 'Admin SMP Boarding Putra Harapan',
                    'password' => $defaultPassword,
                    'role' => UserRole::SchoolAdmin,
                    'identifier' => 'ADM-SMPBRD-001',
                    'school_id' => $smpBrd->id,
                    'mdm_id' => 1007,
                ]
            );
        }

        $smaBrd = School::where('kode_unit', 'SMA-BRD')->first();
        if ($smaBrd) {
            User::updateOrCreate(
                ['email' => 'admin.smabrd@putraharapan.sch.id'],
                [
                    'name' => 'Admin SMA Boarding Putra Harapan',
                    'password' => $defaultPassword,
                    'role' => UserRole::SchoolAdmin,
                    'identifier' => 'ADM-SMABRD-001',
                    'school_id' => $smaBrd->id,
                    'mdm_id' => 1008,
                ]
            );
        }

        // 3. Guru SMP
        $guruBudi = User::updateOrCreate(
            ['email' => 'budi.guru@putraharapan.sch.id'],
            [
                'name' => 'Budi Santoso, S.Pd.',
                'password' => $defaultPassword,
                'role' => UserRole::Teacher,
                'identifier' => '198501102010011001',
                'school_id' => $smp->id,
                'mdm_id' => 2001,
            ]
        );

        $guruSiti = User::updateOrCreate(
            ['email' => 'siti.guru@putraharapan.sch.id'],
            [
                'name' => 'Siti Aminah, S.Pd.',
                'password' => $defaultPassword,
                'role' => UserRole::Teacher,
                'identifier' => '198703152012022002',
                'school_id' => $smp->id,
                'mdm_id' => 2002,
            ]
        );

        $guruAhmad = User::updateOrCreate(
            ['email' => 'ahmad.guru@putraharapan.sch.id'],
            [
                'name' => 'Ahmad Fauzi, M.Pd.',
                'password' => $defaultPassword,
                'role' => UserRole::Teacher,
                'identifier' => '198905202015031003',
                'school_id' => $smp->id,
                'mdm_id' => 2003,
            ]
        );

        // 4. Guru SMA
        $guruHendro = User::updateOrCreate(
            ['email' => 'hendro.guru@putraharapan.sch.id'],
            [
                'name' => 'Hendro Kusumo, M.Sc.',
                'password' => $defaultPassword,
                'role' => UserRole::Teacher,
                'identifier' => '198207122008011004',
                'school_id' => $sma->id,
                'mdm_id' => 2004,
            ]
        );

        $guruDewi = User::updateOrCreate(
            ['email' => 'dewi.guru@putraharapan.sch.id'],
            [
                'name' => 'Dewi Lestari, S.Pd.',
                'password' => $defaultPassword,
                'role' => UserRole::Teacher,
                'identifier' => '199009182014022005',
                'school_id' => $sma->id,
                'mdm_id' => 2005,
            ]
        );

        $guruRahmat = User::updateOrCreate(
            ['email' => 'rahmat.guru@putraharapan.sch.id'],
            [
                'name' => 'Rahmat Hidayat, S.Pd.',
                'password' => $defaultPassword,
                'role' => UserRole::Teacher,
                'identifier' => '198811252013011006',
                'school_id' => $sma->id,
                'mdm_id' => 2006,
            ]
        );

        // 5. Rombel / Kelas
        // SMP Classes
        $kelas7A = StudentClass::updateOrCreate(
            ['school_id' => $smp->id, 'name' => 'Kelas 7-A', 'academic_year_id' => $activeYear->id],
            [
                'mdm_id' => 5001,
                'level' => '7',
                'homeroom_teacher_id' => $guruBudi->id,
            ]
        );

        $kelas7B = StudentClass::updateOrCreate(
            ['school_id' => $smp->id, 'name' => 'Kelas 7-B', 'academic_year_id' => $activeYear->id],
            [
                'mdm_id' => 5002,
                'level' => '7',
                'homeroom_teacher_id' => $guruAhmad->id,
            ]
        );

        $kelas8A = StudentClass::updateOrCreate(
            ['school_id' => $smp->id, 'name' => 'Kelas 8-A', 'academic_year_id' => $activeYear->id],
            [
                'mdm_id' => 5003,
                'level' => '8',
                'homeroom_teacher_id' => $guruSiti->id,
            ]
        );

        // SMA Classes
        $kelas10Mipa1 = StudentClass::updateOrCreate(
            ['school_id' => $sma->id, 'name' => 'Kelas 10-MIPA-1', 'academic_year_id' => $activeYear->id],
            [
                'mdm_id' => 5004,
                'level' => '10',
                'homeroom_teacher_id' => $guruHendro->id,
            ]
        );

        $kelas10Ips1 = StudentClass::updateOrCreate(
            ['school_id' => $sma->id, 'name' => 'Kelas 10-IPS-1', 'academic_year_id' => $activeYear->id],
            [
                'mdm_id' => 5005,
                'level' => '10',
                'homeroom_teacher_id' => $guruDewi->id,
            ]
        );

        $kelas11Mipa1 = StudentClass::updateOrCreate(
            ['school_id' => $sma->id, 'name' => 'Kelas 11-MIPA-1', 'academic_year_id' => $activeYear->id],
            [
                'mdm_id' => 5006,
                'level' => '11',
                'homeroom_teacher_id' => $guruRahmat->id,
            ]
        );

        // 6. Siswa SMP (Kelas 7-A) - 20 Siswa
        $smpStudents = [
            ['name' => 'Andi Pratama', 'email' => 'andi.siswa@putraharapan.sch.id', 'nisn' => '0071234501', 'mdm_id' => 3001],
            ['name' => 'Bella Safitri', 'email' => 'bella.siswa@putraharapan.sch.id', 'nisn' => '0071234502', 'mdm_id' => 3002],
            ['name' => 'Citra Kirana', 'email' => 'citra.siswa@putraharapan.sch.id', 'nisn' => '0071234503', 'mdm_id' => 3003],
            ['name' => 'Dimas Anggara', 'email' => 'dimas.siswa@putraharapan.sch.id', 'nisn' => '0071234504', 'mdm_id' => 3004],
            ['name' => 'Eka Rahmawati', 'email' => 'eka.siswa@putraharapan.sch.id', 'nisn' => '0071234505', 'mdm_id' => 3005],
            ['name' => 'Fadli Rahman', 'email' => 'fadli.siswa@putraharapan.sch.id', 'nisn' => '0071234506', 'mdm_id' => 3006],
            ['name' => 'Gendis Ayu', 'email' => 'gendis.siswa@putraharapan.sch.id', 'nisn' => '0071234507', 'mdm_id' => 3007],
            ['name' => 'Hafiz Prasetyo', 'email' => 'hafiz.siswa@putraharapan.sch.id', 'nisn' => '0071234508', 'mdm_id' => 3008],
            ['name' => 'Indah Puspitasari', 'email' => 'indah.siswa@putraharapan.sch.id', 'nisn' => '0071234509', 'mdm_id' => 3009],
            ['name' => 'Jafar Shodiq', 'email' => 'jafar.siswa@putraharapan.sch.id', 'nisn' => '0071234510', 'mdm_id' => 3010],
            ['name' => 'Kania Maharani', 'email' => 'kania.siswa@putraharapan.sch.id', 'nisn' => '0071234511', 'mdm_id' => 3011],
            ['name' => 'Lukman Hakim', 'email' => 'lukman.siswa@putraharapan.sch.id', 'nisn' => '0071234512', 'mdm_id' => 3012],
            ['name' => 'Maya Anggraini', 'email' => 'maya.siswa@putraharapan.sch.id', 'nisn' => '0071234513', 'mdm_id' => 3013],
            ['name' => 'Naufal Izzudin', 'email' => 'naufal.siswa@putraharapan.sch.id', 'nisn' => '0071234514', 'mdm_id' => 3014],
            ['name' => 'Olivia Putri', 'email' => 'olivia.siswa@putraharapan.sch.id', 'nisn' => '0071234515', 'mdm_id' => 3015],
            ['name' => 'Panji Gemilang', 'email' => 'panji.siswa@putraharapan.sch.id', 'nisn' => '0071234516', 'mdm_id' => 3016],
            ['name' => 'Qonita Azzahra', 'email' => 'qonita.siswa@putraharapan.sch.id', 'nisn' => '0071234517', 'mdm_id' => 3017],
            ['name' => 'Rian Hidayatullah', 'email' => 'rian.siswa@putraharapan.sch.id', 'nisn' => '0071234518', 'mdm_id' => 3018],
            ['name' => 'Siti Nurjanah', 'email' => 'siti.siswa@putraharapan.sch.id', 'nisn' => '0071234519', 'mdm_id' => 3019],
            ['name' => 'Tio Pratama', 'email' => 'tio.siswa@putraharapan.sch.id', 'nisn' => '0071234520', 'mdm_id' => 3020],
        ];

        foreach ($smpStudents as $studentData) {
            $student = User::updateOrCreate(
                ['email' => $studentData['email']],
                [
                    'name' => $studentData['name'],
                    'password' => $defaultPassword,
                    'role' => UserRole::Student,
                    'identifier' => $studentData['nisn'],
                    'school_id' => $smp->id,
                    'mdm_id' => $studentData['mdm_id'],
                ]
            );

            // Hubungkan ke kelas 7-A
            DB::table('class_student')->updateOrInsert(
                [
                    'student_class_id' => $kelas7A->id,
                    'student_id' => $student->id,
                ],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }

        // 7. Siswa SMA (Kelas 10-MIPA-1)
        $smaStudents = [
            ['name' => 'Fajar Nugraha', 'email' => 'fajar.siswa@putraharapan.sch.id', 'nisn' => '0051234501', 'mdm_id' => 3021],
            ['name' => 'Gita Permata', 'email' => 'gita.siswa@putraharapan.sch.id', 'nisn' => '0051234502', 'mdm_id' => 3022],
            ['name' => 'Hadi Wijaya', 'email' => 'hadi.siswa@putraharapan.sch.id', 'nisn' => '0051234503', 'mdm_id' => 3023],
            ['name' => 'Intan Nuraini', 'email' => 'intan.siswa@putraharapan.sch.id', 'nisn' => '0051234504', 'mdm_id' => 3024],
            ['name' => 'Joko Susilo', 'email' => 'joko.siswa@putraharapan.sch.id', 'nisn' => '0051234505', 'mdm_id' => 3025],
        ];

        foreach ($smaStudents as $studentData) {
            $student = User::updateOrCreate(
                ['email' => $studentData['email']],
                [
                    'name' => $studentData['name'],
                    'password' => $defaultPassword,
                    'role' => UserRole::Student,
                    'identifier' => $studentData['nisn'],
                    'school_id' => $sma->id,
                    'mdm_id' => $studentData['mdm_id'],
                ]
            );

            // Hubungkan ke kelas 10-MIPA-1
            DB::table('class_student')->updateOrInsert(
                [
                    'student_class_id' => $kelas10Mipa1->id,
                    'student_id' => $student->id,
                ],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }

        // 8. Penugasan Guru ke Mata Pelajaran & Kelas (class_subject_teacher)
        $mtkSmp = Subject::where('code', 'MTK-SMP')->first();
        $ipaSmp = Subject::where('code', 'IPA-SMP')->first();
        $bigSmp = Subject::where('code', 'BIG-SMP')->first();

        if ($mtkSmp) {
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas7A->id, 'subject_id' => $mtkSmp->id, 'teacher_id' => $guruBudi->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas7B->id, 'subject_id' => $mtkSmp->id, 'teacher_id' => $guruBudi->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }
        if ($ipaSmp) {
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas7A->id, 'subject_id' => $ipaSmp->id, 'teacher_id' => $guruSiti->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas7B->id, 'subject_id' => $ipaSmp->id, 'teacher_id' => $guruSiti->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }
        if ($bigSmp) {
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas7A->id, 'subject_id' => $bigSmp->id, 'teacher_id' => $guruAhmad->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas8A->id, 'subject_id' => $bigSmp->id, 'teacher_id' => $guruAhmad->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }

        $fisSma = Subject::where('code', 'FIS-SMA')->first();
        $bioSma = Subject::where('code', 'BIO-SMA')->first();
        $mtkpSma = Subject::where('code', 'MTKP-SMA')->first();

        if ($fisSma) {
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas10Mipa1->id, 'subject_id' => $fisSma->id, 'teacher_id' => $guruHendro->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas11Mipa1->id, 'subject_id' => $fisSma->id, 'teacher_id' => $guruHendro->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }
        if ($bioSma) {
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas10Mipa1->id, 'subject_id' => $bioSma->id, 'teacher_id' => $guruDewi->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas10Ips1->id, 'subject_id' => $bioSma->id, 'teacher_id' => $guruDewi->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }
        if ($mtkpSma) {
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas10Mipa1->id, 'subject_id' => $mtkpSma->id, 'teacher_id' => $guruRahmat->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
            DB::table('class_subject_teacher')->updateOrInsert(
                ['student_class_id' => $kelas11Mipa1->id, 'subject_id' => $mtkpSma->id, 'teacher_id' => $guruRahmat->id],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }

        // 9. Update Rekap Total pada Sekolah & Tahun Ajaran
        $smp->update([
            'total_siswa' => count($smpStudents),
            'total_karyawan' => 4, // 1 Admin + 3 Guru
        ]);

        $sma->update([
            'total_siswa' => count($smaStudents),
            'total_karyawan' => 4, // 1 Admin + 3 Guru
        ]);

        $activeYear->update([
            'total_kelas' => StudentClass::where('academic_year_id', $activeYear->id)->count(),
        ]);
    }
}
