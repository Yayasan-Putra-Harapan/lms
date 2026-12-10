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
    'sso_sub',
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
    'available_roles',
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
            'available_roles' => 'array',
            'is_aktif' => 'boolean',
            'mdm_synced_at' => 'datetime',
        ];
    }

    /**
     * Get the list of valid LMS roles assigned to this user.
     *
     * @return array<int, string>
     */
    public function availableLmsRoles(): array
    {
        $roles = is_array($this->available_roles) ? $this->available_roles : [];
        $validValues = UserRole::values();
        $filtered = array_values(array_unique(array_filter(
            $roles,
            fn (mixed $r): bool => is_string($r) && in_array($r, $validValues, true)
        )));

        $primary = $this->role instanceof UserRole ? $this->role->value : (string) $this->role;
        if ($primary !== '' && in_array($primary, $validValues, true) && ! in_array($primary, $filtered, true)) {
            array_unshift($filtered, $primary);
        }

        return $filtered;
    }

    /**
     * Resolve the currently active role (supporting multi-role session switching).
     */
    public function activeRole(): ?UserRole
    {
        if (app()->bound('session')) {
            $sessionRole = app('session')->get('active_role');
            if (is_string($sessionRole) && in_array($sessionRole, $this->availableLmsRoles(), true)) {
                return UserRole::tryFrom($sessionRole);
            }
        }

        return $this->role instanceof UserRole ? $this->role : UserRole::tryFrom((string) $this->role);
    }

    public function isYayasanAdmin(): bool
    {
        return $this->activeRole() === UserRole::YayasanAdmin;
    }

    public function isSchoolAdmin(): bool
    {
        return $this->activeRole() === UserRole::SchoolAdmin;
    }

    public function isTeacher(): bool
    {
        return $this->activeRole() === UserRole::Teacher;
    }

    public function isStudent(): bool
    {
        return $this->activeRole() === UserRole::Student;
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
