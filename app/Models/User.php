<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable([
    'name',
    'username',
    'email',
    'password',
    'mdm_id',
    'mdm_karyawan_id',
    'mdm_siswa_id',
    'mdm_orang_tua_id',
    'school_id',
    'role',
    'identifier',
    'is_aktif',
    'foto_url',
    'mdm_synced_at',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'is_aktif' => 'boolean',
            'mdm_synced_at' => 'datetime',
        ];
    }

    public function isYayasanAdmin(): bool
    {
        return $this->role === UserRole::YayasanAdmin;
    }

    public function isSchoolAdmin(): bool
    {
        return $this->role === UserRole::SchoolAdmin;
    }

    public function isTeacher(): bool
    {
        return $this->role === UserRole::Teacher;
    }

    public function isStudent(): bool
    {
        return $this->role === UserRole::Student;
    }

    public function school()
    {
        return $this->belongsTo(School::class);
    }

    public function studentClasses()
    {
        return $this->belongsToMany(StudentClass::class, 'class_student', 'student_id', 'student_class_id')
            ->withTimestamps();
    }

    public function homeroomClass()
    {
        return $this->hasOne(StudentClass::class, 'homeroom_teacher_id');
    }

    public function attendanceRecords()
    {
        return $this->hasMany(AttendanceRecord::class, 'student_id');
    }

    public function teachingAssignments()
    {
        return $this->hasMany(ClassSubjectTeacher::class, 'teacher_id');
    }

    public function teacherProfile()
    {
        return $this->hasOne(TeacherProfile::class);
    }

    public function studentProfile()
    {
        return $this->hasOne(StudentProfile::class);
    }
}
