<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class School extends Model
{
    use HasFactory;

    protected $fillable = [
        'mdm_id',
        'kode_unit',
        'nama_unit',
        'jenjang',
        'alamat',
        'telepon',
        'email',
        'kepala_sekolah',
        'is_aktif',
        'total_siswa',
        'total_karyawan',
        'mdm_synced_at',
    ];

    protected $casts = [
        'is_aktif' => 'boolean',
        'mdm_synced_at' => 'datetime',
    ];

    public function studentClasses()
    {
        return $this->hasMany(StudentClass::class);
    }

    public function subjects()
    {
        return $this->hasMany(Subject::class);
    }

    public function users()
    {
        return $this->hasMany(User::class);
    }
}
