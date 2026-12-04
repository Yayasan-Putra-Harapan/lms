<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentClass extends Model
{
    use HasFactory;

    protected $fillable = [
        'mdm_id',
        'kode_kelas',
        'school_id',
        'academic_year_id',
        'homeroom_teacher_id',
        'name',
        'level',
        'kapasitas',
        'mdm_synced_at',
    ];

    protected function casts(): array
    {
        return [
            'mdm_synced_at' => 'datetime',
        ];
    }

    public function school()
    {
        return $this->belongsTo(School::class);
    }

    public function academicYear()
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function homeroomTeacher()
    {
        return $this->belongsTo(User::class, 'homeroom_teacher_id');
    }

    public function students()
    {
        return $this->belongsToMany(User::class, 'class_student', 'student_class_id', 'student_id')
            ->withPivot(['mdm_id', 'tanggal_masuk', 'status', 'keterangan'])
            ->withTimestamps();
    }

    public function attendances()
    {
        return $this->hasMany(Attendance::class);
    }

    public function teachingAssignments()
    {
        return $this->hasMany(ClassSubjectTeacher::class, 'student_class_id');
    }
}
