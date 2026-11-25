<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CourseTopic extends Model
{
    use HasFactory;

    protected $fillable = [
        'class_subject_teacher_id',
        'title',
        'order',
        'date',
        'description',
        'is_published',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'is_published' => 'boolean',
            'order' => 'integer',
        ];
    }

    public function classSubjectTeacher(): BelongsTo
    {
        return $this->belongsTo(ClassSubjectTeacher::class, 'class_subject_teacher_id');
    }

    public function materials(): HasMany
    {
        return $this->hasMany(LearningMaterial::class, 'course_topic_id');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(Assignment::class, 'course_topic_id');
    }
}
