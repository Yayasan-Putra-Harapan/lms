<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        if (app()->environment(['local', 'testing'])) {
            $this->call([
                SchoolSeeder::class,
                AcademicYearSeeder::class,
                SubjectSeeder::class,
                UserAndClassSeeder::class,
                AttendanceSeeder::class,
            ]);
        }

        $this->call([
            DevAccountSeeder::class,
        ]);
    }
}
