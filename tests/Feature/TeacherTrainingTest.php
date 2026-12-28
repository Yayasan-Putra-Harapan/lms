<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\TeacherTraining;
use App\Models\TeacherTrainingMaterial;
use App\Models\TeacherTrainingModule;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MocksMdmMasterData;
use Tests\TestCase;

class TeacherTrainingTest extends TestCase
{
    use MocksMdmMasterData;
    use RefreshDatabase;

    protected User $yayasanAdmin;

    protected User $smpAdmin;

    protected User $sdAdmin;

    protected User $teacherSmp;

    protected User $teacherSd;

    protected function setUp(): void
    {
        parent::setUp();
        $this->mockMdmMasterData();

        $this->yayasanAdmin = User::factory()->create([
            'role' => UserRole::YayasanAdmin,
            'school_id' => null,
        ]);

        $this->smpAdmin = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 2,
        ]);

        $this->sdAdmin = User::factory()->create([
            'role' => UserRole::SchoolAdmin,
            'school_id' => 1,
        ]);

        $this->teacherSmp = User::factory()->create([
            'role' => UserRole::Teacher,
            'school_id' => 2,
            'mdm_karyawan_id' => 100,
            'name' => 'Budi Santoso, S.Pd',
        ]);

        $this->teacherSd = User::factory()->create([
            'role' => UserRole::Teacher,
            'school_id' => 1,
            'mdm_karyawan_id' => 101,
            'name' => 'Siti Aminah, S.Pd',
        ]);
    }

    public function test_yayasan_admin_can_create_cross_unit_training_modules_and_materials(): void
    {
        Storage::fake('local');

        $response = $this->actingAs($this->yayasanAdmin)->post(route('admin.trainings.store'), [
            'title' => 'Workshop Kurikulum Terpadu',
            'description' => 'Pelatihan lintas unit yayasan.',
            'category' => 'pelatihan',
            'target_all_units' => true,
            'enrollment_mode' => 'all_in_target',
        ]);

        $training = TeacherTraining::firstOrFail();
        $response->assertRedirect(route('admin.trainings.show', $training->id));
        $this->assertTrue($training->target_all_units);
        $this->assertSame('yayasan', $training->owner_scope);

        // Add module
        $this->actingAs($this->yayasanAdmin)
            ->post(route('admin.trainings.modules.store', $training->id), [
                'title' => 'Modul 1: Dasar',
                'is_published' => true,
            ])
            ->assertSessionHas('success');

        $module = TeacherTrainingModule::firstOrFail();

        // Add file, link, and text materials
        $this->actingAs($this->yayasanAdmin)
            ->post(route('admin.trainings.materials.store', $module->id), [
                'title' => 'Panduan PDF',
                'type' => 'file',
                'file' => UploadedFile::fake()->create('panduan.pdf', 512, 'application/pdf'),
            ])
            ->assertSessionHas('success');

        $this->actingAs($this->yayasanAdmin)
            ->post(route('admin.trainings.materials.store', $module->id), [
                'title' => 'Video Referensi',
                'type' => 'link',
                'link_url' => 'https://example.com/video',
            ])
            ->assertSessionHas('success');

        $this->actingAs($this->yayasanAdmin)
            ->post(route('admin.trainings.materials.store', $module->id), [
                'title' => 'Ringkasan Bacaan',
                'type' => 'text',
                'content' => 'Isi bacaan pelatihan.',
            ])
            ->assertSessionHas('success');

        $this->assertDatabaseCount('teacher_training_materials', 3);

        $fileMaterial = TeacherTrainingMaterial::where('type', 'file')->firstOrFail();
        Storage::disk('local')->assertExists($fileMaterial->file_path);

        // Publish training
        $this->actingAs($this->yayasanAdmin)
            ->put(route('admin.trainings.update', $training->id), [
                'title' => $training->title,
                'category' => 'pelatihan',
                'target_all_units' => true,
                'enrollment_mode' => 'all_in_target',
                'status' => 'published',
            ])
            ->assertSessionHas('success');

        // School admin can view cross-unit training read-only, scoped strictly to their unit's teachers
        $this->actingAs($this->smpAdmin)
            ->get(route('admin.trainings.show', $training->id))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Trainings/Show')
                ->where('canManage', false)
                ->has('participants', 1)
                ->where('participants.0.teacher_id', 100)
            );

        // School admin cannot update or delete Yayasan training
        $this->actingAs($this->smpAdmin)
            ->put(route('admin.trainings.update', $training->id), [
                'title' => 'Hacked Title',
                'category' => 'pelatihan',
                'target_all_units' => true,
                'enrollment_mode' => 'all_in_target',
                'status' => 'closed',
            ])
            ->assertStatus(403);

        $this->actingAs($this->smpAdmin)
            ->delete(route('admin.trainings.destroy', $training->id))
            ->assertStatus(403);

        // Deleting training removes stored material file
        $this->actingAs($this->yayasanAdmin)
            ->delete(route('admin.trainings.destroy', $training->id))
            ->assertRedirect(route('admin.trainings.index'));

        Storage::disk('local')->assertMissing($fileMaterial->file_path);
    }

    public function test_school_admin_training_is_isolated_to_their_own_unit(): void
    {
        $this->actingAs($this->smpAdmin)->post(route('admin.trainings.store'), [
            'title' => 'Pelatihan Internal SMP',
            'category' => 'evaluasi',
            'target_all_units' => true, // must be forced false for school admin
            'enrollment_mode' => 'all_in_target',
        ]);

        $training = TeacherTraining::firstOrFail();
        $this->assertFalse($training->target_all_units);
        $this->assertSame('unit', $training->owner_scope);
        $this->assertSame(2, $training->owner_school_id);

        $this->actingAs($this->smpAdmin)
            ->put(route('admin.trainings.update', $training->id), [
                'title' => $training->title,
                'category' => 'evaluasi',
                'enrollment_mode' => 'all_in_target',
                'status' => 'published',
            ])
            ->assertSessionHas('success');

        // SD admin cannot view or modify SMP training
        $this->actingAs($this->sdAdmin)
            ->get(route('admin.trainings.show', $training->id))
            ->assertStatus(403);

        // SMP teacher sees it, SD teacher does not
        $this->actingAs($this->teacherSmp)
            ->get(route('teacher.trainings.index'))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Teacher/Trainings/Index')
                ->has('trainings', 1)
                ->where('trainings.0.title', 'Pelatihan Internal SMP')
            );

        $this->actingAs($this->teacherSd)
            ->get(route('teacher.trainings.index'))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Teacher/Trainings/Index')
                ->has('trainings', 0)
            );

        $this->actingAs($this->teacherSd)
            ->get(route('teacher.trainings.show', $training->id))
            ->assertStatus(403);
    }

    public function test_teacher_progress_completion_and_manual_enrollment_flow(): void
    {
        Storage::fake('local');

        $training = TeacherTraining::create([
            'title' => 'Evaluasi Terpilih',
            'category' => 'seleksi',
            'created_by_user_id' => $this->yayasanAdmin->id,
            'owner_scope' => 'yayasan',
            'target_all_units' => true,
            'enrollment_mode' => 'selected_teachers',
            'status' => 'published',
        ]);

        $module = $training->modules()->create([
            'title' => 'Modul Evaluasi',
            'order' => 1,
            'is_published' => true,
        ]);

        $mat1 = $module->materials()->create([
            'title' => 'Bacaan 1',
            'type' => 'text',
            'content' => 'Materi pertama',
            'order' => 1,
        ]);

        $mat2 = $module->materials()->create([
            'title' => 'File Panduan',
            'type' => 'file',
            'file_path' => UploadedFile::fake()->create('doc.pdf', 100)->store('training-materials', 'local'),
            'file_name' => 'doc.pdf',
            'file_size' => 102400,
            'order' => 2,
        ]);

        // Only enroll teacher SMP (100)
        $this->actingAs($this->yayasanAdmin)
            ->post(route('admin.trainings.participants.sync', $training->id), [
                'teacher_ids' => [100],
            ])
            ->assertSessionHas('success');

        // Unenrolled SD teacher blocked
        $this->actingAs($this->teacherSd)
            ->get(route('teacher.trainings.show', $training->id))
            ->assertStatus(403);

        // Enrolled SMP teacher views & downloads file
        $this->actingAs($this->teacherSmp)
            ->get(route('teacher.trainings.show', $training->id))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Teacher/Trainings/Show')
                ->where('training.progress_percent', 0)
            );

        $this->actingAs($this->teacherSmp)
            ->get(route('teacher.trainings.materials.file', $mat2->id))
            ->assertStatus(200);

        // Complete 1st material => 50%
        $this->actingAs($this->teacherSmp)
            ->post(route('teacher.trainings.materials.toggle-complete', $mat1->id))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('teacher_training_participants', [
            'teacher_training_id' => $training->id,
            'teacher_id' => 100,
            'progress_percent' => 50,
            'completed_at' => null,
        ]);

        // Complete 2nd material => 100% & completed_at filled
        $this->actingAs($this->teacherSmp)
            ->post(route('teacher.trainings.materials.toggle-complete', $mat2->id))
            ->assertSessionHas('success');

        $participant = $training->participants()->where('teacher_id', 100)->firstOrFail();
        $this->assertSame(100, $participant->progress_percent);
        $this->assertNotNull($participant->completed_at);

        // Toggle off 1 material => back to 50% and completed_at cleared
        $this->actingAs($this->teacherSmp)
            ->post(route('teacher.trainings.materials.toggle-complete', $mat2->id))
            ->assertSessionHas('success');

        $participant->refresh();
        $this->assertSame(50, $participant->progress_percent);
        $this->assertNull($participant->completed_at);
    }
}
