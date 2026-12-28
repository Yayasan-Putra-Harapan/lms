<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TeacherTrainingUnit extends Model
{
    use HasFactory;

    protected $fillable = [
        'teacher_training_id',
        'school_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'school_id' => 'integer',
        ];
    }

    public function training(): BelongsTo
    {
        return $this->belongsTo(TeacherTraining::class, 'teacher_training_id');
    }
}
