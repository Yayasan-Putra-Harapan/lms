<?php

namespace App\Http\Controllers\Admin;

use App\Enums\TrainingCategory;
use App\Enums\TrainingStatus;
use App\Http\Controllers\Controller;
use App\Models\TeacherTraining;
use App\Models\TeacherTrainingMaterial;
use App\Models\TeacherTrainingModule;
use App\Models\TeacherTrainingParticipant;
use App\Services\Mdm\MdmMasterDataService;
use App\Services\TeacherTrainingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TeacherTrainingController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
        private readonly TeacherTrainingService $trainingService,
    ) {}

    /**
     * Display the list of teacher trainings visible to the current admin.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();
        $activeYear = $this->mdm->getActiveAcademicYear();
        $allUnits = $this->mdm->getUnits(onlyActive: true);
        $unitsMap = $allUnits->keyBy('id');

        $trainingsQuery = TeacherTraining::query()
            ->with(['units', 'participants'])
            ->withCount(['modules', 'materials'])
            ->latest();

        if (! $isYayasanAdmin) {
            $schoolId = (int) ($user->school_id ?? 0);
            $trainingsQuery->where(function ($q) use ($schoolId): void {
                $q->where('owner_school_id', $schoolId)
                    ->orWhere('target_all_units', true)
                    ->orWhereHas('units', fn ($uq) => $uq->where('school_id', $schoolId));
            });
        }

        $trainings = $trainingsQuery->get()->map(function (TeacherTraining $training) use ($user, $isYayasanAdmin, $unitsMap): array {
            $schoolFilter = $isYayasanAdmin ? null : ($user->school_id ? (int) $user->school_id : null);
            $targetTeachers = $this->trainingService->resolveTargetTeachers($training, $schoolFilter);
            $targetIds = $targetTeachers->pluck('id')->all();

            $completedCount = $training->participants
                ->whereIn('teacher_id', $targetIds)
                ->whereNotNull('completed_at')
                ->count();

            $unitNames = $training->target_all_units
                ? ['Semua Unit Yayasan']
                : $training->units
                    ->map(fn ($u) => $unitsMap->get($u->school_id)['nama_unit'] ?? "Unit #{$u->school_id}")
                    ->values()
                    ->all();

            return [
                'id' => $training->id,
                'title' => $training->title,
                'description' => $training->description,
                'category' => $training->category?->value ?? 'pelatihan',
                'category_label' => $training->category?->label() ?? 'Pelatihan',
                'status' => $training->status?->value ?? 'draft',
                'status_label' => $training->status?->label() ?? 'Draf',
                'owner_scope' => $training->owner_scope,
                'owner_school_id' => $training->owner_school_id,
                'owner_label' => $training->owner_scope === 'yayasan'
                    ? 'Yayasan'
                    : ($unitsMap->get($training->owner_school_id)['nama_unit'] ?? 'Unit Sekolah'),
                'target_all_units' => $training->target_all_units,
                'target_unit_ids' => $training->units->pluck('school_id')->map(fn ($id) => (int) $id)->values()->all(),
                'target_unit_names' => $unitNames,
                'enrollment_mode' => $training->enrollment_mode,
                'start_at' => $training->start_at?->format('Y-m-d\TH:i'),
                'end_at' => $training->end_at?->format('Y-m-d\TH:i'),
                'formatted_schedule' => $this->formatSchedule($training),
                'modules_count' => $training->modules_count,
                'materials_count' => $training->materials_count,
                'participants_count' => $targetTeachers->count(),
                'completed_count' => $completedCount,
                'can_manage' => $training->canBeManagedBy($user),
            ];
        })->values();

        $availableUnits = ($isYayasanAdmin ? $allUnits : $allUnits->where('id', $user->school_id))
            ->map(fn (array $u): array => [
                'id' => $u['id'],
                'nama_unit' => $u['nama_unit'],
                'jenjang' => $u['jenjang'],
            ])
            ->values();

        return Inertia::render('Admin/Trainings/Index', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'trainings' => $trainings,
            'units' => $availableUnits,
            'summary' => [
                'total' => $trainings->count(),
                'published' => $trainings->where('status', 'published')->count(),
                'draft' => $trainings->where('status', 'draft')->count(),
                'total_participants' => $trainings->sum('participants_count'),
            ],
            'activeAcademicYear' => $activeYear ? [
                'id' => $activeYear['id'],
                'nama' => $activeYear['nama'],
                'semester' => $activeYear['semester'],
            ] : null,
        ]);
    }

    /**
     * Store a new teacher training program.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $isYayasanAdmin = $user->isYayasanAdmin();
        $activeYearId = $this->mdm->getActiveAcademicYear()['id'] ?? null;

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'category' => ['required', Rule::in(TrainingCategory::values())],
            'target_all_units' => ['nullable', 'boolean'],
            'unit_ids' => ['nullable', 'array'],
            'unit_ids.*' => ['integer'],
            'enrollment_mode' => ['required', Rule::in(['all_in_target', 'selected_teachers'])],
            'start_at' => ['nullable', 'date'],
            'end_at' => ['nullable', 'date', 'after_or_equal:start_at'],
        ]);

        if (! $isYayasanAdmin && $user->school_id === null) {
            return back()->with('error', 'Akun Admin Sekolah belum terhubung ke unit sekolah.');
        }

        $activeUnitIds = $this->mdm->getUnits(onlyActive: true)->pluck('id')->map(fn ($id) => (int) $id)->all();

        if ($isYayasanAdmin) {
            $targetAllUnits = (bool) ($validated['target_all_units'] ?? false);
            $unitIds = $targetAllUnits
                ? []
                : array_values(array_intersect($activeUnitIds, array_map('intval', $validated['unit_ids'] ?? [])));

            if (! $targetAllUnits && $unitIds === []) {
                return back()->withErrors(['unit_ids' => 'Pilih minimal satu unit sekolah atau aktifkan "Semua Unit Yayasan".']);
            }
            $ownerScope = 'yayasan';
            $ownerSchoolId = null;
        } else {
            $targetAllUnits = false;
            $unitIds = [(int) $user->school_id];
            $ownerScope = 'unit';
            $ownerSchoolId = (int) $user->school_id;
        }

        $training = DB::transaction(function () use ($validated, $user, $ownerScope, $ownerSchoolId, $activeYearId, $targetAllUnits, $unitIds): TeacherTraining {
            $training = TeacherTraining::create([
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'category' => $validated['category'],
                'created_by_user_id' => $user->id,
                'owner_scope' => $ownerScope,
                'owner_school_id' => $ownerSchoolId,
                'academic_year_id' => $activeYearId,
                'target_all_units' => $targetAllUnits,
                'enrollment_mode' => $validated['enrollment_mode'],
                'start_at' => $validated['start_at'] ?? null,
                'end_at' => $validated['end_at'] ?? null,
                'status' => TrainingStatus::Draft,
            ]);

            foreach ($unitIds as $uid) {
                $training->units()->create(['school_id' => $uid]);
            }

            return $training;
        });

        return redirect()->route('admin.trainings.show', $training->id)
            ->with('success', 'Pelatihan guru berhasil dibuat. Silakan tambahkan modul dan materi.');
    }

    /**
     * Show teacher training details, modules, materials, and participant progress.
     */
    public function show(Request $request, TeacherTraining $training): Response
    {
        $user = $request->user();
        $training->load(['units', 'modules.materials', 'participants']);

        if (! $training->canBeViewedByAdmin($user)) {
            abort(403, 'Anda tidak memiliki akses ke pelatihan ini.');
        }

        $isYayasanAdmin = $user->isYayasanAdmin();
        $canManage = $training->canBeManagedBy($user);
        $schoolFilter = $isYayasanAdmin ? null : ($user->school_id ? (int) $user->school_id : null);

        $allUnits = $this->mdm->getUnits(onlyActive: true);
        $unitsMap = $allUnits->keyBy('id');

        $targetTeachers = $this->trainingService->resolveTargetTeachers($training, $schoolFilter);
        $participantsByTeacher = $training->participants->keyBy('teacher_id');

        $totalPublishedMaterials = $training->modules
            ->where('is_published', true)
            ->flatMap->materials
            ->count();

        $participants = $targetTeachers->map(function (array $teacher) use ($participantsByTeacher, $unitsMap): array {
            /** @var TeacherTrainingParticipant|null $p */
            $p = $participantsByTeacher->get($teacher['id']);
            $progress = $p?->progress_percent ?? 0;

            $status = match (true) {
                $p?->completed_at !== null => 'completed',
                $p?->started_at !== null || $progress > 0 => 'in_progress',
                default => 'not_started',
            };

            return [
                'teacher_id' => $teacher['id'],
                'name' => $teacher['name'],
                'identifier' => $teacher['identifier'] ?? '-',
                'school_id' => $teacher['school_id'],
                'school_name' => $teacher['school_name'] ?? ($unitsMap->get($teacher['school_id'])['nama_unit'] ?? '-'),
                'status' => $status,
                'progress_percent' => $progress,
                'started_at' => $p?->started_at?->translatedFormat('d M Y, H:i'),
                'completed_at' => $p?->completed_at?->translatedFormat('d M Y, H:i'),
            ];
        })->values();

        // Candidate teachers for manual enrollment modal
        $candidateTeachers = collect();
        if ($canManage) {
            $candidateQuery = $this->mdm->getTeachers()
                ->filter(fn (array $t): bool => (bool) ($t['is_aktif'] ?? true));

            if (! $isYayasanAdmin) {
                $candidateQuery = $candidateQuery->where('school_id', $user->school_id);
            } elseif (! $training->target_all_units) {
                $targetUnitIds = $training->units->pluck('school_id')->map(fn ($id) => (int) $id)->all();
                $candidateQuery = $candidateQuery->whereIn('school_id', $targetUnitIds);
            }

            $candidateTeachers = $candidateQuery->sortBy('name')->values()->map(fn (array $t): array => [
                'id' => $t['id'],
                'name' => $t['name'],
                'identifier' => $t['identifier'] ?? '-',
                'school_id' => $t['school_id'],
                'school_name' => $t['school_name'] ?? ($unitsMap->get($t['school_id'])['nama_unit'] ?? '-'),
            ]);
        }

        $selectedTeacherIds = $training->participants
            ->where('enrollment_type', 'manual')
            ->pluck('teacher_id')
            ->map(fn ($id) => (int) $id)
            ->values()
            ->all();

        $availableUnits = ($isYayasanAdmin ? $allUnits : $allUnits->where('id', $user->school_id))
            ->map(fn (array $u): array => [
                'id' => $u['id'],
                'nama_unit' => $u['nama_unit'],
                'jenjang' => $u['jenjang'],
            ])
            ->values();

        return Inertia::render('Admin/Trainings/Show', [
            'isYayasanAdmin' => $isYayasanAdmin,
            'canManage' => $canManage,
            'training' => [
                'id' => $training->id,
                'title' => $training->title,
                'description' => $training->description,
                'category' => $training->category?->value ?? 'pelatihan',
                'category_label' => $training->category?->label() ?? 'Pelatihan',
                'status' => $training->status?->value ?? 'draft',
                'status_label' => $training->status?->label() ?? 'Draf',
                'owner_scope' => $training->owner_scope,
                'owner_label' => $training->owner_scope === 'yayasan'
                    ? 'Yayasan'
                    : ($unitsMap->get($training->owner_school_id)['nama_unit'] ?? 'Unit Sekolah'),
                'target_all_units' => $training->target_all_units,
                'target_unit_ids' => $training->units->pluck('school_id')->map(fn ($id) => (int) $id)->values()->all(),
                'target_unit_names' => $training->target_all_units
                    ? ['Semua Unit Yayasan']
                    : $training->units
                        ->map(fn ($u) => $unitsMap->get($u->school_id)['nama_unit'] ?? "Unit #{$u->school_id}")
                        ->values()
                        ->all(),
                'enrollment_mode' => $training->enrollment_mode,
                'start_at' => $training->start_at?->format('Y-m-d\TH:i') ?? '',
                'end_at' => $training->end_at?->format('Y-m-d\TH:i') ?? '',
                'formatted_schedule' => $this->formatSchedule($training),
                'total_published_materials' => $totalPublishedMaterials,
            ],
            'modules' => $training->modules->map(fn (TeacherTrainingModule $m): array => [
                'id' => $m->id,
                'title' => $m->title,
                'description' => $m->description,
                'order' => $m->order,
                'is_published' => $m->is_published,
                'materials' => $m->materials->map(fn (TeacherTrainingMaterial $mat): array => [
                    'id' => $mat->id,
                    'title' => $mat->title,
                    'type' => $mat->type,
                    'file_name' => $mat->file_name,
                    'file_size' => $mat->file_size,
                    'file_url' => $mat->file_path ? route('admin.trainings.materials.file', $mat->id) : null,
                    'link_url' => $mat->link_url,
                    'content' => $mat->content,
                    'order' => $mat->order,
                ])->values(),
            ])->values(),
            'participants' => $participants,
            'candidateTeachers' => $candidateTeachers,
            'selectedTeacherIds' => $selectedTeacherIds,
            'units' => $availableUnits,
        ]);
    }

    /**
     * Update training metadata, target units, and status.
     */
    public function update(Request $request, TeacherTraining $training): RedirectResponse
    {
        $user = $request->user();
        if (! $training->canBeManagedBy($user)) {
            abort(403, 'Akses ditolak.');
        }

        $isYayasanAdmin = $user->isYayasanAdmin();

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'category' => ['required', Rule::in(TrainingCategory::values())],
            'target_all_units' => ['nullable', 'boolean'],
            'unit_ids' => ['nullable', 'array'],
            'unit_ids.*' => ['integer'],
            'enrollment_mode' => ['required', Rule::in(['all_in_target', 'selected_teachers'])],
            'start_at' => ['nullable', 'date'],
            'end_at' => ['nullable', 'date', 'after_or_equal:start_at'],
            'status' => ['required', Rule::in(TrainingStatus::values())],
        ]);

        $activeUnitIds = $this->mdm->getUnits(onlyActive: true)->pluck('id')->map(fn ($id) => (int) $id)->all();

        if ($isYayasanAdmin) {
            $targetAllUnits = (bool) ($validated['target_all_units'] ?? false);
            $unitIds = $targetAllUnits
                ? []
                : array_values(array_intersect($activeUnitIds, array_map('intval', $validated['unit_ids'] ?? [])));

            if (! $targetAllUnits && $unitIds === []) {
                return back()->withErrors(['unit_ids' => 'Pilih minimal satu unit sekolah atau aktifkan "Semua Unit Yayasan".']);
            }
        } else {
            $targetAllUnits = false;
            $unitIds = [(int) $user->school_id];
        }

        DB::transaction(function () use ($training, $validated, $targetAllUnits, $unitIds): void {
            $training->update([
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'category' => $validated['category'],
                'target_all_units' => $targetAllUnits,
                'enrollment_mode' => $validated['enrollment_mode'],
                'start_at' => $validated['start_at'] ?? null,
                'end_at' => $validated['end_at'] ?? null,
                'status' => $validated['status'],
            ]);

            $training->units()->delete();
            foreach ($unitIds as $uid) {
                $training->units()->create(['school_id' => $uid]);
            }
        });

        return back()->with('success', 'Pengaturan pelatihan guru berhasil diperbarui.');
    }

    /**
     * Delete a training program and clean up stored material files.
     */
    public function destroy(Request $request, TeacherTraining $training): RedirectResponse
    {
        if (! $training->canBeManagedBy($request->user())) {
            abort(403, 'Akses ditolak.');
        }

        $training->load('modules.materials');
        foreach ($training->modules as $module) {
            foreach ($module->materials as $material) {
                if ($material->file_path && Storage::disk('local')->exists($material->file_path)) {
                    Storage::disk('local')->delete($material->file_path);
                }
            }
        }

        $training->delete();

        return redirect()->route('admin.trainings.index')
            ->with('success', 'Pelatihan guru berhasil dihapus.');
    }

    /**
     * Store a new training module.
     */
    public function storeModule(Request $request, TeacherTraining $training): RedirectResponse
    {
        if (! $training->canBeManagedBy($request->user())) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'order' => ['nullable', 'integer', 'min:1'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        $nextOrder = $validated['order'] ?? ((int) $training->modules()->max('order') + 1);

        $training->modules()->create([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'order' => $nextOrder,
            'is_published' => (bool) ($validated['is_published'] ?? true),
        ]);

        return back()->with('success', 'Modul pelatihan berhasil ditambahkan.');
    }

    /**
     * Update an existing training module.
     */
    public function updateModule(Request $request, TeacherTrainingModule $module): RedirectResponse
    {
        $training = $module->training;
        if (! $training->canBeManagedBy($request->user())) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'order' => ['required', 'integer', 'min:1'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        $module->update([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'order' => $validated['order'],
            'is_published' => (bool) ($validated['is_published'] ?? true),
        ]);

        $this->trainingService->recalculateAllParticipants($training);

        return back()->with('success', 'Modul pelatihan berhasil diperbarui.');
    }

    /**
     * Delete a training module and clean up stored files.
     */
    public function destroyModule(Request $request, TeacherTrainingModule $module): RedirectResponse
    {
        $training = $module->training;
        if (! $training->canBeManagedBy($request->user())) {
            abort(403, 'Akses ditolak.');
        }

        foreach ($module->materials as $material) {
            if ($material->file_path && Storage::disk('local')->exists($material->file_path)) {
                Storage::disk('local')->delete($material->file_path);
            }
        }

        $module->delete();
        $this->trainingService->recalculateAllParticipants($training);

        return back()->with('success', 'Modul pelatihan berhasil dihapus.');
    }

    /**
     * Store a material inside a training module (file max 20MB matching student learning materials).
     */
    public function storeMaterial(Request $request, TeacherTrainingModule $module): RedirectResponse
    {
        $training = $module->training;
        if (! $training->canBeManagedBy($request->user())) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in(['file', 'link', 'text'])],
            'file' => ['nullable', 'required_if:type,file', 'file', 'max:20480'],
            'link_url' => ['nullable', 'required_if:type,link', 'url', 'max:500'],
            'content' => ['nullable', 'required_if:type,text', 'string', 'max:20000'],
        ]);

        $filePath = null;
        $fileName = null;
        $fileSize = null;

        if ($request->hasFile('file') && $validated['type'] === 'file') {
            $uploaded = $request->file('file');
            $fileName = $uploaded->getClientOriginalName();
            $fileSize = $uploaded->getSize();
            $filePath = $uploaded->store('training-materials', 'local');
        }

        $nextOrder = (int) $module->materials()->max('order') + 1;

        $module->materials()->create([
            'title' => $validated['title'],
            'type' => $validated['type'],
            'file_path' => $filePath,
            'file_name' => $fileName,
            'file_size' => $fileSize,
            'link_url' => $validated['type'] === 'link' ? $validated['link_url'] : null,
            'content' => $validated['content'] ?? null,
            'order' => $nextOrder,
        ]);

        $this->trainingService->recalculateAllParticipants($training);

        return back()->with('success', 'Materi pelatihan berhasil ditambahkan.');
    }

    /**
     * Update an existing training material.
     */
    public function updateMaterial(Request $request, TeacherTrainingMaterial $material): RedirectResponse
    {
        $training = $material->module->training;
        if (! $training->canBeManagedBy($request->user())) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in(['file', 'link', 'text'])],
            'file' => ['nullable', 'file', 'max:20480'],
            'link_url' => ['nullable', 'required_if:type,link', 'url', 'max:500'],
            'content' => ['nullable', 'string', 'max:20000'],
        ]);

        if ($validated['type'] === 'file' && $request->hasFile('file')) {
            if ($material->file_path && Storage::disk('local')->exists($material->file_path)) {
                Storage::disk('local')->delete($material->file_path);
            }
            $uploaded = $request->file('file');
            $material->file_name = $uploaded->getClientOriginalName();
            $material->file_size = $uploaded->getSize();
            $material->file_path = $uploaded->store('training-materials', 'local');
        } elseif ($validated['type'] !== 'file' && $material->file_path) {
            if (Storage::disk('local')->exists($material->file_path)) {
                Storage::disk('local')->delete($material->file_path);
            }
            $material->file_path = null;
            $material->file_name = null;
            $material->file_size = null;
        }

        $material->title = $validated['title'];
        $material->type = $validated['type'];
        $material->link_url = $validated['type'] === 'link' ? $validated['link_url'] : null;
        $material->content = $validated['content'] ?? null;
        $material->save();

        return back()->with('success', 'Materi pelatihan berhasil diperbarui.');
    }

    /**
     * Delete a training material and clean up its file.
     */
    public function destroyMaterial(Request $request, TeacherTrainingMaterial $material): RedirectResponse
    {
        $training = $material->module->training;
        if (! $training->canBeManagedBy($request->user())) {
            abort(403, 'Akses ditolak.');
        }

        if ($material->file_path && Storage::disk('local')->exists($material->file_path)) {
            Storage::disk('local')->delete($material->file_path);
        }

        $material->delete();
        $this->trainingService->recalculateAllParticipants($training);

        return back()->with('success', 'Materi pelatihan berhasil dihapus.');
    }

    /**
     * Download a stored training material file (authorized for admins).
     */
    public function downloadMaterial(Request $request, TeacherTrainingMaterial $material): StreamedResponse
    {
        $training = $material->module->training;
        if (! $training->canBeViewedByAdmin($request->user())) {
            abort(403, 'Akses ditolak.');
        }

        if (! $material->file_path || ! Storage::disk('local')->exists($material->file_path)) {
            abort(404, 'File materi tidak ditemukan.');
        }

        return Storage::disk('local')->download(
            $material->file_path,
            $material->file_name ?: basename($material->file_path)
        );
    }

    /**
     * Sync manually selected participants for a training.
     */
    public function syncParticipants(Request $request, TeacherTraining $training): RedirectResponse
    {
        $user = $request->user();
        if (! $training->canBeManagedBy($user)) {
            abort(403, 'Akses ditolak.');
        }

        $validated = $request->validate([
            'teacher_ids' => ['nullable', 'array'],
            'teacher_ids.*' => ['integer'],
        ]);

        $teachersMap = $this->mdm->getTeachers()->keyBy('id');
        $requestedIds = array_values(array_unique(array_map('intval', $validated['teacher_ids'] ?? [])));

        $allowedIds = [];
        $targetUnitIds = $training->units()->pluck('school_id')->map(fn ($id) => (int) $id)->all();

        foreach ($requestedIds as $tid) {
            $teacher = $teachersMap->get($tid);
            if (! $teacher) {
                continue;
            }
            $teacherSchoolId = isset($teacher['school_id']) ? (int) $teacher['school_id'] : null;
            if (! $user->isYayasanAdmin() && $teacherSchoolId !== (int) $user->school_id) {
                continue;
            }
            if ($user->isYayasanAdmin() && ! $training->target_all_units && ! in_array($teacherSchoolId, $targetUnitIds, true)) {
                continue;
            }
            $allowedIds[] = $tid;
        }

        DB::transaction(function () use ($training, $allowedIds, $teachersMap): void {
            $training->participants()
                ->where('enrollment_type', 'manual')
                ->whereNotIn('teacher_id', $allowedIds)
                ->delete();

            foreach ($allowedIds as $tid) {
                $teacher = $teachersMap->get($tid);
                $training->participants()->updateOrCreate(
                    [
                        'teacher_training_id' => $training->id,
                        'teacher_id' => $tid,
                    ],
                    [
                        'school_id' => $teacher['school_id'] ?? null,
                        'enrollment_type' => 'manual',
                    ]
                );
            }
        });

        return back()->with('success', 'Daftar peserta pelatihan berhasil diperbarui.');
    }

    private function formatSchedule(TeacherTraining $training): string
    {
        if ($training->start_at && $training->end_at) {
            return $training->start_at->translatedFormat('d M Y, H:i').' - '.$training->end_at->translatedFormat('d M Y, H:i');
        }
        if ($training->start_at) {
            return 'Mulai '.$training->start_at->translatedFormat('d M Y, H:i');
        }
        if ($training->end_at) {
            return 'Hingga '.$training->end_at->translatedFormat('d M Y, H:i');
        }

        return 'Jadwal Fleksibel';
    }
}
