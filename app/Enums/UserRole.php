<?php

namespace App\Enums;

enum UserRole: string
{
    case YayasanAdmin = 'yayasan_admin';
    case SchoolAdmin = 'school_admin';
    case Teacher = 'teacher';
    case Student = 'student';

    /**
     * Get the human-readable label for the role.
     */
    public function label(): string
    {
        return match ($this) {
            self::YayasanAdmin => 'Admin Yayasan',
            self::SchoolAdmin => 'Admin Sekolah',
            self::Teacher => 'Guru / Pengawas',
            self::Student => 'Siswa',
        };
    }

    /**
     * Determine if the role represents any administrator.
     */
    public function isAdmin(): bool
    {
        return $this === self::YayasanAdmin || $this === self::SchoolAdmin;
    }

    /**
     * Get all role values as an array.
     *
     * @return array<int, string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
