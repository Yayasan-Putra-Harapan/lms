<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TeacherTrainingMaterialCompletion extends Model
{
    use HasFactory;

    protected $fillable = [
        'teacher_training_id',
        'teacher_training_material_id',
        'teacher_id',
        'completed_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'teacher_id' => 'integer',
            'completed_at' => 'datetime',
        ];
    }

    public function training(): BelongsTo
    {
        return $this->belongsTo(TeacherTraining::class, 'teacher_training_id');
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(TeacherTrainingMaterial::class, 'teacher_training_material_id');
    }
}
