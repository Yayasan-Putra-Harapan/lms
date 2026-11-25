<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Question extends Model
{
    use HasFactory;

    protected $fillable = [
        'question_bank_id',
        'type',
        'difficulty',
        'question_text',
        'media_path',
        'default_weight',
        'accepted_answers',
        'case_sensitive',
        'rubric',
        'explanation',
    ];

    protected function casts(): array
    {
        return [
            'accepted_answers' => 'array',
            'case_sensitive' => 'boolean',
            'default_weight' => 'integer',
        ];
    }

    public function questionBank(): BelongsTo
    {
        return $this->belongsTo(QuestionBank::class);
    }

    public function options(): HasMany
    {
        return $this->hasMany(QuestionOption::class)->orderBy('order');
    }
}
