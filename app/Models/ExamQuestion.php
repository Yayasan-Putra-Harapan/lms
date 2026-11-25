<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExamQuestion extends Model
{
    use HasFactory;

    protected $fillable = [
        'exam_id',
        'source_question_id',
        'type',
        'question_text',
        'media_path',
        'options_snapshot',
        'accepted_answers_snapshot',
        'case_sensitive',
        'rubric',
        'weight',
        'order',
    ];

    protected function casts(): array
    {
        return [
            'options_snapshot' => 'array',
            'accepted_answers_snapshot' => 'array',
            'case_sensitive' => 'boolean',
            'weight' => 'integer',
            'order' => 'integer',
        ];
    }

    public function exam(): BelongsTo
    {
        return $this->belongsTo(Exam::class);
    }

    public function sourceQuestion(): BelongsTo
    {
        return $this->belongsTo(Question::class, 'source_question_id');
    }

    public function answers(): HasMany
    {
        return $this->hasMany(ExamAnswer::class);
    }
}
