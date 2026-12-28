<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TeacherTrainingParticipant extends Model
{
    use HasFactory;

    protected $fillable = [
        'teacher_training_id',
        'teacher_id',
        'school_id',
        'enrollment_type',
        'started_at',
        'completed_at',
        'progress_percent',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'teacher_id' => 'integer',
            'school_id' => 'integer',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
            'progress_percent' => 'integer',
        ];
    }

    public function training(): BelongsTo
    {
        return $this->belongsTo(TeacherTraining::class, 'teacher_training_id');
    }
}
