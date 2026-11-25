<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ClassSubjectTeacher extends Model
{
    use HasFactory;

    protected $table = 'class_subject_teacher';

    protected $fillable = [
        'student_class_id',
        'subject_id',
        'teacher_id',
    ];

    /**
     * Get the student class for this teaching assignment.
     */
    public function studentClass(): BelongsTo
    {
        return $this->belongsTo(StudentClass::class, 'student_class_id');
    }

    /**
     * Get the subject for this teaching assignment.
     */
    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class, 'subject_id');
    }

    /**
     * Get the teacher assigned.
     */
    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    /**
     * Get course topics (sessions/meetings) for this class-subject.
     */
    public function topics(): HasMany
    {
        return $this->hasMany(CourseTopic::class, 'class_subject_teacher_id')->orderBy('order');
    }
}
