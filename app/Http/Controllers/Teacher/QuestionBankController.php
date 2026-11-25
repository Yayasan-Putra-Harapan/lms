<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\ClassSubjectTeacher;
use App\Models\Question;
use App\Models\QuestionBank;
use App\Services\QuestionImportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class QuestionBankController extends Controller
{
    public function __construct(public QuestionImportService $importService) {}

    /**
     * Display list of teacher's question banks.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $banks = QuestionBank::query()
            ->where('teacher_id', $user->id)
            ->with(['subject:id,name,code', 'school:id,nama_unit,jenjang'])
            ->withCount('questions')
            ->latest()
            ->get()
            ->map(fn (QuestionBank $bank): array => [
                'id' => $bank->id,
                'title' => $bank->title,
                'description' => $bank->description,
                'level' => $bank->level,
                'subject_id' => $bank->subject_id,
                'subject_name' => $bank->subject?->name ?? '-',
                'subject_code' => $bank->subject?->code ?? '-',
                'school_id' => $bank->school_id,
                'school_name' => $bank->school?->nama_unit ?? '-',
                'questions_count' => $bank->questions_count,
                'updated_at' => $bank->updated_at?->translatedFormat('d M Y'),
            ]);

        // Subjects taught by this teacher (from class_subject_teacher)
        $teachingMeta = ClassSubjectTeacher::query()
            ->where('teacher_id', $user->id)
            ->with(['subject:id,name,code', 'studentClass:id,school_id,level'])
            ->get();

        $subjects = $teachingMeta
            ->pluck('subject')
            ->filter()
            ->unique('id')
            ->values()
            ->map(fn ($s): array => [
                'id' => $s->id,
                'name' => $s->name,
                'code' => $s->code,
            ]);

        $levels = $teachingMeta
            ->pluck('studentClass.level')
            ->filter()
            ->unique()
            ->sort()
            ->values();

        return Inertia::render('Teacher/QuestionBank/Index', [
            'banks' => $banks,
            'subjects' => $subjects,
            'levels' => $levels,
            'defaultSchoolId' => $user->school_id ?? $teachingMeta->first()?->studentClass?->school_id,
        ]);
    }

    /**
     * Store a new question bank.
     */
    public function storeBank(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'level' => ['required', 'string', 'max:20'],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        $schoolId = $user->school_id
            ?? ClassSubjectTeacher::where('teacher_id', $user->id)->with('studentClass')->first()?->studentClass?->school_id;

        if (! $schoolId) {
            return back()->with('error', 'Unit sekolah tidak ditemukan pada akun Anda.');
        }

        $bank = QuestionBank::create([
            'teacher_id' => $user->id,
            'subject_id' => $validated['subject_id'],
            'school_id' => $schoolId,
            'level' => $validated['level'],
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
        ]);

        return redirect()->route('teacher.question-bank.show', $bank->id)
            ->with('success', 'Paket Bank Soal berhasil dibuat.');
    }

    /**
     * Update question bank metadata.
     */
    public function updateBank(Request $request, QuestionBank $questionBank): RedirectResponse
    {
        if ($questionBank->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'level' => ['required', 'string', 'max:20'],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        $questionBank->update($validated);

        return back()->with('success', 'Informasi Bank Soal berhasil diperbarui.');
    }

    /**
     * Delete a question bank.
     */
    public function destroyBank(Request $request, QuestionBank $questionBank): RedirectResponse
    {
        if ($questionBank->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        foreach ($questionBank->questions as $question) {
            if ($question->media_path && Storage::disk('public')->exists($question->media_path)) {
                Storage::disk('public')->delete($question->media_path);
            }
        }

        $questionBank->delete();

        return redirect()->route('teacher.question-bank.index')
            ->with('success', 'Paket Bank Soal berhasil dihapus.');
    }

    /**
     * Show questions inside a specific question bank.
     */
    public function showBank(Request $request, QuestionBank $questionBank): Response
    {
        if ($questionBank->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        $questionBank->load(['subject:id,name,code', 'school:id,nama_unit']);

        $questions = $questionBank->questions()
            ->with('options')
            ->latest()
            ->get()
            ->map(fn (Question $q): array => [
                'id' => $q->id,
                'type' => $q->type,
                'difficulty' => $q->difficulty,
                'question_text' => $q->question_text,
                'media_url' => $q->media_path ? Storage::url($q->media_path) : null,
                'default_weight' => $q->default_weight,
                'accepted_answers' => $q->accepted_answers ?? [],
                'case_sensitive' => $q->case_sensitive,
                'rubric' => $q->rubric,
                'explanation' => $q->explanation,
                'options' => $q->options->map(fn ($opt): array => [
                    'id' => $opt->id,
                    'option_text' => $opt->option_text,
                    'is_correct' => $opt->is_correct,
                    'order' => $opt->order,
                ])->values(),
            ]);

        return Inertia::render('Teacher/QuestionBank/Show', [
            'bank' => [
                'id' => $questionBank->id,
                'title' => $questionBank->title,
                'description' => $questionBank->description,
                'level' => $questionBank->level,
                'subject_id' => $questionBank->subject_id,
                'subject_name' => $questionBank->subject?->name ?? '-',
                'subject_code' => $questionBank->subject?->code ?? '-',
                'school_name' => $questionBank->school?->nama_unit ?? '-',
            ],
            'questions' => $questions,
        ]);
    }

    /**
     * Store a new question inside a question bank.
     */
    public function storeQuestion(Request $request, QuestionBank $questionBank): RedirectResponse
    {
        if ($questionBank->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $this->validateQuestion($request);

        $mediaPath = null;
        if ($request->hasFile('media')) {
            $mediaPath = $request->file('media')->store('question-media', 'public');
        }

        DB::transaction(function () use ($questionBank, $validated, $mediaPath): void {
            $question = Question::create([
                'question_bank_id' => $questionBank->id,
                'type' => $validated['type'],
                'difficulty' => $validated['difficulty'],
                'question_text' => $validated['question_text'],
                'media_path' => $mediaPath,
                'default_weight' => $validated['default_weight'],
                'accepted_answers' => $validated['type'] === 'short_answer'
                    ? array_values(array_filter(array_map('trim', $validated['accepted_answers'] ?? []), fn ($v) => $v !== ''))
                    : null,
                'case_sensitive' => $validated['type'] === 'short_answer' ? (bool) ($validated['case_sensitive'] ?? false) : false,
                'rubric' => $validated['type'] === 'essay' ? ($validated['rubric'] ?? null) : null,
                'explanation' => $validated['explanation'] ?? null,
            ]);

            $this->syncQuestionOptions($question, $validated);
        });

        return back()->with('success', 'Butir soal berhasil ditambahkan ke Bank Soal.');
    }

    /**
     * Update an existing question.
     */
    public function updateQuestion(Request $request, Question $question): RedirectResponse
    {
        if ($question->questionBank->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $this->validateQuestion($request);

        $mediaPath = $question->media_path;
        if ($request->boolean('remove_media') && $mediaPath) {
            if (Storage::disk('public')->exists($mediaPath)) {
                Storage::disk('public')->delete($mediaPath);
            }
            $mediaPath = null;
        }

        if ($request->hasFile('media')) {
            if ($mediaPath && Storage::disk('public')->exists($mediaPath)) {
                Storage::disk('public')->delete($mediaPath);
            }
            $mediaPath = $request->file('media')->store('question-media', 'public');
        }

        DB::transaction(function () use ($question, $validated, $mediaPath): void {
            $question->update([
                'type' => $validated['type'],
                'difficulty' => $validated['difficulty'],
                'question_text' => $validated['question_text'],
                'media_path' => $mediaPath,
                'default_weight' => $validated['default_weight'],
                'accepted_answers' => $validated['type'] === 'short_answer'
                    ? array_values(array_filter(array_map('trim', $validated['accepted_answers'] ?? []), fn ($v) => $v !== ''))
                    : null,
                'case_sensitive' => $validated['type'] === 'short_answer' ? (bool) ($validated['case_sensitive'] ?? false) : false,
                'rubric' => $validated['type'] === 'essay' ? ($validated['rubric'] ?? null) : null,
                'explanation' => $validated['explanation'] ?? null,
            ]);

            $question->options()->delete();
            $this->syncQuestionOptions($question, $validated);
        });

        return back()->with('success', 'Butir soal berhasil diperbarui.');
    }

    /**
     * Delete a question from the bank.
     */
    public function destroyQuestion(Request $request, Question $question): RedirectResponse
    {
        if ($question->questionBank->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        if ($question->media_path && Storage::disk('public')->exists($question->media_path)) {
            Storage::disk('public')->delete($question->media_path);
        }

        $question->delete();

        return back()->with('success', 'Butir soal berhasil dihapus.');
    }

    /**
     * Preview a question as it appears on the student exam screen.
     */
    public function previewQuestion(Request $request, Question $question): Response
    {
        if ($question->questionBank->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        $question->load(['questionBank.subject:id,name', 'options']);
        $bank = $question->questionBank;

        $orderedIds = $bank->questions()->latest()->pluck('id')->values();
        $currentIndex = $orderedIds->search($question->id);

        $prevId = $currentIndex !== false && $currentIndex > 0 ? $orderedIds[$currentIndex - 1] : null;
        $nextId = $currentIndex !== false && $currentIndex < $orderedIds->count() - 1 ? $orderedIds[$currentIndex + 1] : null;

        return Inertia::render('Teacher/QuestionBank/Preview', [
            'bank' => [
                'id' => $bank->id,
                'title' => $bank->title,
                'subject_name' => $bank->subject?->name ?? '-',
                'level' => $bank->level,
            ],
            'question' => [
                'id' => $question->id,
                'number' => $currentIndex !== false ? $currentIndex + 1 : 1,
                'total' => $orderedIds->count(),
                'type' => $question->type,
                'difficulty' => $question->difficulty,
                'question_text' => $question->question_text,
                'media_url' => $question->media_path ? Storage::url($question->media_path) : null,
                'default_weight' => $question->default_weight,
                'accepted_answers' => $question->accepted_answers ?? [],
                'case_sensitive' => $question->case_sensitive,
                'rubric' => $question->rubric,
                'options' => $question->options->map(fn ($opt): array => [
                    'id' => $opt->id,
                    'option_text' => $opt->option_text,
                    'is_correct' => $opt->is_correct,
                ])->values(),
            ],
            'prevQuestionId' => $prevId,
            'nextQuestionId' => $nextId,
        ]);
    }

    /**
     * Download Excel (.xlsx) template with Indonesian headers for bulk question import.
     */
    public function downloadTemplate(): BinaryFileResponse
    {
        $filePath = $this->importService->generateXlsxTemplate();

        return response()->download($filePath, 'template_impor_bank_soal.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend(true);
    }

    /**
     * Import questions in bulk from CSV or Excel (.xlsx).
     */
    public function importQuestions(Request $request, QuestionBank $questionBank): RedirectResponse
    {
        if ($questionBank->teacher_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        $request->validate([
            'file' => ['required', 'file', 'extensions:csv,txt,xlsx', 'max:10240'],
        ], [
            'file.extensions' => 'Format file harus berupa CSV (.csv) atau Excel (.xlsx).',
        ]);

        try {
            $result = $this->importService->importFromFile($request->file('file'), $questionBank);
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }

        if ($result['imported'] === 0) {
            $detail = $result['errors'] !== [] ? ' '.implode(' ', array_slice($result['errors'], 0, 3)) : '';

            return back()->with('error', 'Tidak ada soal yang berhasil diimpor.'.$detail);
        }

        $message = "{$result['imported']} butir soal berhasil diimpor.";
        if ($result['errors'] !== []) {
            $message .= ' Beberapa baris dilewati: '.implode(' | ', array_slice($result['errors'], 0, 3));
        }

        return back()->with('success', $message);
    }

    /**
     * Validate incoming question payload.
     *
     * @return array<string, mixed>
     */
    protected function validateQuestion(Request $request): array
    {
        return $request->validate([
            'type' => ['required', 'in:multiple_choice,true_false,short_answer,essay'],
            'difficulty' => ['required', 'in:easy,medium,hard'],
            'question_text' => ['required', 'string', 'max:10000'],
            'default_weight' => ['required', 'integer', 'min:1', 'max:100'],
            'media' => ['nullable', 'image', 'max:5120'],
            'remove_media' => ['nullable', 'boolean'],
            'options' => ['nullable', 'array', 'required_if:type,multiple_choice'],
            'options.*.option_text' => ['required_with:options', 'string', 'max:1000'],
            'options.*.is_correct' => ['nullable', 'boolean'],
            'true_false_answer' => ['nullable', 'required_if:type,true_false', 'in:true,false'],
            'accepted_answers' => ['nullable', 'required_if:type,short_answer', 'array', 'min:1'],
            'accepted_answers.*' => ['string', 'max:500'],
            'case_sensitive' => ['nullable', 'boolean'],
            'rubric' => ['nullable', 'string', 'max:5000'],
            'explanation' => ['nullable', 'string', 'max:5000'],
        ]);
    }

    /**
     * Sync options for multiple_choice and true_false questions.
     *
     * @param  array<string, mixed>  $validated
     */
    protected function syncQuestionOptions(Question $question, array $validated): void
    {
        if ($validated['type'] === 'multiple_choice') {
            $options = $validated['options'] ?? [];
            foreach ($options as $index => $opt) {
                $question->options()->create([
                    'option_text' => $opt['option_text'],
                    'is_correct' => (bool) ($opt['is_correct'] ?? false),
                    'order' => $index + 1,
                ]);
            }
        } elseif ($validated['type'] === 'true_false') {
            $isTrue = ($validated['true_false_answer'] ?? 'true') === 'true';
            $question->options()->createMany([
                ['option_text' => 'Benar', 'is_correct' => $isTrue, 'order' => 1],
                ['option_text' => 'Salah', 'is_correct' => ! $isTrue, 'order' => 2],
            ]);
        }
    }
}
