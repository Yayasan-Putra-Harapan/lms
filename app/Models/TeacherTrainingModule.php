<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TeacherTrainingModule extends Model
{
    use HasFactory;

    protected $fillable = [
        'teacher_training_id',
        'title',
        'description',
        'order',
        'is_published',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'order' => 'integer',
            'is_published' => 'boolean',
        ];
    }

    public function training(): BelongsTo
    {
        return $this->belongsTo(TeacherTraining::class, 'teacher_training_id');
    }

    public function materials(): HasMany
    {
        return $this->hasMany(TeacherTrainingMaterial::class)->orderBy('order')->orderBy('id');
    }
}
