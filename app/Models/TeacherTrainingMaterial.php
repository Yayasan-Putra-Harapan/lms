<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TeacherTrainingMaterial extends Model
{
    use HasFactory;

    protected $fillable = [
        'teacher_training_module_id',
        'title',
        'type',
        'file_path',
        'file_name',
        'file_size',
        'link_url',
        'content',
        'order',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'file_size' => 'integer',
            'order' => 'integer',
        ];
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(TeacherTrainingModule::class, 'teacher_training_module_id');
    }

    public function completions(): HasMany
    {
        return $this->hasMany(TeacherTrainingMaterialCompletion::class);
    }
}
