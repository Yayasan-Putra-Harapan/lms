<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\School;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DevAccountSeeder extends Seeder
{
    /**
     * Seed special development/testing accounts (Admin Yayasan, Admin SMP, Guru SMP, Siswa SMP)
     * without colliding with MDM-synced records (mdm_id = null).
     */
    public function run(): void
    {
        $smp = School::where('kode_unit', 'SMP')
            ->orWhere('kode_unit', 'like', 'SMP%')
            ->orWhere('jenjang', 'SMP')
            ->orWhere('nama_unit', 'like', '%SMP%')
            ->orderBy('id')
            ->first();

        $defaultPassword = Hash::make((string) env('DEV_ACCOUNT_PASSWORD', 'password'));

        $accounts = [
            [
                'email' => 'admin.yayasan@putraharapan.sch.id',
                'name' => 'Admin Yayasan (Dev)',
                'role' => UserRole::YayasanAdmin,
                'identifier' => 'DEV-ADM-YYS',
                'school_id' => null,
            ],
            [
                'email' => 'admin.smp@putraharapan.sch.id',
                'name' => 'Admin SMP (Dev)',
                'role' => UserRole::SchoolAdmin,
                'identifier' => 'DEV-ADM-SMP',
                'school_id' => $smp?->id,
            ],
            [
                'email' => 'budi.guru@putraharapan.sch.id',
                'name' => 'Budi Santoso, S.Pd (Dev)',
                'role' => UserRole::Teacher,
                'identifier' => 'DEV-GURU-001',
                'school_id' => $smp?->id,
            ],
            [
                'email' => 'andi.siswa@putraharapan.sch.id',
                'name' => 'Andi Pratama (Dev)',
                'role' => UserRole::Student,
                'identifier' => 'DEV-SISWA-001',
                'school_id' => $smp?->id,
            ],
        ];

        foreach ($accounts as $account) {
            User::updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'password' => $defaultPassword,
                    'role' => $account['role'],
                    'identifier' => $account['identifier'],
                    'school_id' => $account['school_id'],
                    'mdm_id' => null,
                    'is_aktif' => true,
                ]
            );
        }

        if ($this->command) {
            $smpInfo = $smp ? "{$smp->nama_unit} (ID: {$smp->id})" : 'belum tersedia (jalankan ulang seeder ini setelah MDM Sync untuk mengaitkan school_id SMP)';
            $this->command->info("Dev accounts seeded. Unit SMP: {$smpInfo}");
        }
    }
}
