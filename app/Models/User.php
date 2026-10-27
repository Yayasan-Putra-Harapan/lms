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

#[Fillable(['name', 'email', 'password', 'mdm_id', 'school_id', 'role', 'identifier'])]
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
}
