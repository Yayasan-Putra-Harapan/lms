<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Subject extends Model
{
    use HasFactory;

    protected $fillable = [
        'mdm_id',
        'school_id',
        'name',
        'code',
        'kelompok',
        'beban_jam',
        'keterangan',
        'mdm_synced_at',
    ];

    protected function casts(): array
    {
        return [
            'mdm_synced_at' => 'datetime',
        ];
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function teachingAssignments(): HasMany
    {
        return $this->hasMany(ClassSubjectTeacher::class, 'subject_id');
    }

    public function teachers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'class_subject_teacher', 'subject_id', 'teacher_id')
            ->withPivot('student_class_id')
            ->withTimestamps();
    }

    public function classes(): BelongsToMany
    {
        return $this->belongsToMany(StudentClass::class, 'class_subject_teacher', 'subject_id', 'student_class_id')
            ->withPivot('teacher_id')
            ->withTimestamps();
    }
}
