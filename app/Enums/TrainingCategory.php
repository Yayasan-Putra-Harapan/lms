<?php

namespace App\Enums;

enum TrainingCategory: string
{
    case Pelatihan = 'pelatihan';
    case Evaluasi = 'evaluasi';
    case Seleksi = 'seleksi';

    public function label(): string
    {
        return match ($this) {
            self::Pelatihan => 'Pelatihan',
            self::Evaluasi => 'Evaluasi Guru',
            self::Seleksi => 'Seleksi / Asesmen',
        };
    }

    /**
     * @return array<int, string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
