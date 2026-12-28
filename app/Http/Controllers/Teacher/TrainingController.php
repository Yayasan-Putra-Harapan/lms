<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\TrainingStatus;
use App\Http\Controllers\Controller;
use App\Models\TeacherTraining;
use App\Models\TeacherTrainingMaterial;
use App\Models\TeacherTrainingMaterialCompletion;
use App\Models\TeacherTrainingModule;
use App\Models\TeacherTrainingParticipant;
use App\Services\Mdm\MdmMasterDataService;
use App\Services\TeacherTrainingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TrainingController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
        private readonly TeacherTrainingService $trainingService,
    ) {}

    /**
     * List all published/closed trainings accessible to the logged-in teacher.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        $teacherProfile = $this->mdm->findTeacher($teacherId);
        $teacherSchoolId = isset($teacherProfile['school_id'])
            ? (int) $teacherProfile['school_id']
            : ($user->school_id ? (int) $user->school_id : null);

        $unitsMap = $this->mdm->getUnits()->keyBy('id');

        $trainings = TeacherTraining::query()
            ->whereIn('status', [TrainingStatus::Published->value, TrainingStatus::Closed->value])
            ->with([
                'units',
                'modules' => fn ($q) => $q->where('is_published', true)->withCount('materials'),
                'participants' => fn ($q) => $q->where('teacher_id', $teacherId),
                'materialCompletions' => fn ($q) => $q->where('teacher_id', $teacherId),
            ])
            ->latest('start_at')
            ->get()
            ->filter(fn (TeacherTraining $t): bool => $this->trainingService->canTeacherAccess($t, $teacherId, $teacherSchoolId))
            ->map(function (TeacherTraining $t) use ($unitsMap): array {
                /** @var TeacherTrainingParticipant|null $participant */
                $participant = $t->participants->first();
                $totalMaterials = (int) $t->modules->sum('materials_count');
                $completedMaterials = $t->materialCompletions->count();
                $progress = $participant?->progress_percent ?? ($totalMaterials > 0 ? (int) round(($completedMaterials / $totalMaterials) * 100) : 0);

                $progressStatus = match (true) {
                    $participant?->completed_at !== null || ($totalMaterials > 0 && $completedMaterials >= $totalMaterials) => 'completed',
                    $participant?->started_at !== null || $completedMaterials > 0 => 'in_progress',
                    default => 'not_started',
                };

                return [
                    'id' => $t->id,
                    'title' => $t->title,
                    'description' => $t->description,
                    'category' => $t->category?->value ?? 'pelatihan',
                    'category_label' => $t->category?->label() ?? 'Pelatihan',
                    'status' => $t->status?->value ?? 'published',
                    'status_label' => $t->status?->label() ?? 'Dipublikasikan',
                    'owner_label' => $t->owner_scope === 'yayasan'
                        ? 'Yayasan Putra Harapan'
                        : ($unitsMap->get($t->owner_school_id)['nama_unit'] ?? 'Unit Sekolah'),
                    'formatted_schedule' => $this->formatSchedule($t),
                    'modules_count' => $t->modules->count(),
                    'materials_count' => $totalMaterials,
                    'completed_materials_count' => $completedMaterials,
                    'progress_percent' => $progress,
                    'progress_status' => $progressStatus,
                ];
            })
            ->values();

        return Inertia::render('Teacher/Trainings/Index', [
            'trainings' => $trainings,
        ]);
    }

    /**
     * Show training detail, modules, materials, and completion controls for a teacher.
     */
    public function show(Request $request, TeacherTraining $training): Response
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        $teacherProfile = $this->mdm->findTeacher($teacherId);
        $teacherSchoolId = isset($teacherProfile['school_id'])
            ? (int) $teacherProfile['school_id']
            : ($user->school_id ? (int) $user->school_id : null);

        $training->load([
            'units',
            'modules' => fn ($q) => $q->where('is_published', true)->with('materials'),
            'participants' => fn ($q) => $q->where('teacher_id', $teacherId),
            'materialCompletions' => fn ($q) => $q->where('teacher_id', $teacherId),
        ]);

        if ($training->status === TrainingStatus::Draft) {
            abort(403, 'Pelatihan ini belum dipublikasikan.');
        }

        if (! $this->trainingService->canTeacherAccess($training, $teacherId, $teacherSchoolId)) {
            abort(403, 'Anda tidak terdaftar pada pelatihan ini.');
        }

        $participant = $this->trainingService->recordAccess($training, $teacherId, $teacherSchoolId);
        $completedMaterialIds = $training->materialCompletions
            ->pluck('teacher_training_material_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $unitsMap = $this->mdm->getUnits()->keyBy('id');
        $totalMaterials = $training->modules->flatMap->materials->count();
        $completedCount = count(array_intersect(
            $training->modules->flatMap->materials->pluck('id')->map(fn ($id) => (int) $id)->all(),
            $completedMaterialIds
        ));

        return Inertia::render('Teacher/Trainings/Show', [
            'training' => [
                'id' => $training->id,
                'title' => $training->title,
                'description' => $training->description,
                'category' => $training->category?->value ?? 'pelatihan',
                'category_label' => $training->category?->label() ?? 'Pelatihan',
                'status' => $training->status?->value ?? 'published',
                'status_label' => $training->status?->label() ?? 'Dipublikasikan',
                'owner_label' => $training->owner_scope === 'yayasan'
                    ? 'Yayasan Putra Harapan'
                    : ($unitsMap->get($training->owner_school_id)['nama_unit'] ?? 'Unit Sekolah'),
                'formatted_schedule' => $this->formatSchedule($training),
                'total_materials' => $totalMaterials,
                'completed_materials' => $completedCount,
                'progress_percent' => $participant->progress_percent,
                'completed_at' => $participant->completed_at?->translatedFormat('d M Y, H:i'),
            ],
            'modules' => $training->modules->map(fn (TeacherTrainingModule $m): array => [
                'id' => $m->id,
                'title' => $m->title,
                'description' => $m->description,
                'order' => $m->order,
                'materials' => $m->materials->map(fn (TeacherTrainingMaterial $mat): array => [
                    'id' => $mat->id,
                    'title' => $mat->title,
                    'type' => $mat->type,
                    'file_name' => $mat->file_name,
                    'file_size' => $mat->file_size,
                    'file_url' => $mat->file_path ? route('teacher.trainings.materials.file', $mat->id) : null,
                    'link_url' => $mat->link_url,
                    'content' => $mat->content,
                    'is_completed' => in_array($mat->id, $completedMaterialIds, true),
                ])->values(),
            ])->values(),
        ]);
    }

    /**
     * Toggle completion status of a training material for the authenticated teacher.
     */
    public function toggleMaterialCompletion(Request $request, TeacherTrainingMaterial $material): RedirectResponse
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        $teacherProfile = $this->mdm->findTeacher($teacherId);
        $teacherSchoolId = isset($teacherProfile['school_id'])
            ? (int) $teacherProfile['school_id']
            : ($user->school_id ? (int) $user->school_id : null);

        $module = $material->module;
        $training = $module->training;

        if ($training->status !== TrainingStatus::Published || ! $module->is_published) {
            return back()->with('error', 'Materi ini tidak sedang dibuka untuk diperbarui progresnya.');
        }

        if (! $this->trainingService->canTeacherAccess($training, $teacherId, $teacherSchoolId)) {
            abort(403, 'Akses ditolak.');
        }

        $existing = TeacherTrainingMaterialCompletion::query()
            ->where('teacher_training_material_id', $material->id)
            ->where('teacher_id', $teacherId)
            ->first();

        if ($existing) {
            $existing->delete();
            $message = 'Status selesai dibatalkan.';
        } else {
            TeacherTrainingMaterialCompletion::create([
                'teacher_training_id' => $training->id,
                'teacher_training_material_id' => $material->id,
                'teacher_id' => $teacherId,
                'completed_at' => now(),
            ]);
            $message = 'Materi ditandai selesai.';
        }

        $this->trainingService->recalculateProgress($training, $teacherId, $teacherSchoolId);

        return back()->with('success', $message);
    }

    /**
     * Download a stored training material file (authorized for enrolled teachers).
     */
    public function downloadMaterial(Request $request, TeacherTrainingMaterial $material): StreamedResponse
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        $teacherProfile = $this->mdm->findTeacher($teacherId);
        $teacherSchoolId = isset($teacherProfile['school_id'])
            ? (int) $teacherProfile['school_id']
            : ($user->school_id ? (int) $user->school_id : null);

        $module = $material->module;
        $training = $module->training;

        if ($training->status === TrainingStatus::Draft || ! $module->is_published) {
            abort(403, 'Materi ini belum dipublikasikan.');
        }

        if (! $this->trainingService->canTeacherAccess($training, $teacherId, $teacherSchoolId)) {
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
