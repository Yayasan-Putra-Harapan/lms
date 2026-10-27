<?php

namespace App\Enums;

enum AttendanceStatus: string
{
    case Present = 'present';
    case Sick = 'sick';
    case Permit = 'permit';
    case Absent = 'absent';

    /**
     * Get the human-readable Indonesian label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Present => 'Hadir',
            self::Sick => 'Sakit',
            self::Permit => 'Izin',
            self::Absent => 'Alfa',
        };
    }

    /**
     * Get the short code letter.
     */
    public function code(): string
    {
        return match ($this) {
            self::Present => 'H',
            self::Sick => 'S',
            self::Permit => 'I',
            self::Absent => 'A',
        };
    }

    /**
     * Get the badge variant for UI display.
     */
    public function badgeVariant(): string
    {
        return match ($this) {
            self::Present => 'default',
            self::Sick => 'secondary',
            self::Permit => 'outline',
            self::Absent => 'destructive',
        };
    }

    /**
     * Get all values as an array.
     *
     * @return array<int, string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
