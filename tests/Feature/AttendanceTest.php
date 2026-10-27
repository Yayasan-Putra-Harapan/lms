<?php

namespace Tests\Feature;

use App\Models\Attendance;
use App\Models\School;
use App\Models\StudentClass;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AttendanceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_homeroom_teacher_can_view_attendance_page_for_their_class(): void
    {
        $teacher = User::where('email', 'budi.guru@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($teacher)->get('/teacher/attendance');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Teacher/Attendance/Index')
            ->where('isHomeroomTeacher', true)
            ->has('homeroomClass')
            ->where('homeroomClass.name', 'Kelas 7-A')
            ->has('students')
        );
    }

    public function test_non_homeroom_teacher_sees_fallback_informational_page(): void
    {
        $smp = School::where('kode_unit', 'SMP-01')->firstOrFail();
        $newTeacher = User::factory()->create([
            'role' => 'teacher',
            'school_id' => $smp->id,
        ]);

        $response = $this->actingAs($newTeacher)->get('/teacher/attendance');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Teacher/Attendance/Index')
            ->where('isHomeroomTeacher', false)
            ->has('schoolClasses')
        );
    }

    public function test_homeroom_teacher_can_submit_daily_attendance_for_their_class(): void
    {
        $teacher = User::where('email', 'budi.guru@putraharapan.sch.id')->firstOrFail();
        $class = StudentClass::where('homeroom_teacher_id', $teacher->id)->firstOrFail();
        $students = $class->students;

        $targetDate = Carbon::today()->addDays(1)->toDateString();

        $payload = [
            'student_class_id' => $class->id,
            'date' => $targetDate,
            'notes' => 'Presensi harian uji coba.',
            'records' => $students->map(fn ($s, $i) => [
                'student_id' => $s->id,
                'status' => $i === 0 ? 'sick' : 'present',
                'notes' => $i === 0 ? 'Demam flu' : null,
            ])->toArray(),
        ];

        $response = $this->actingAs($teacher)->post('/teacher/attendance', $payload);

        $response->assertRedirect(route('teacher.attendance.index', ['date' => $targetDate]));
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('attendances', [
            'student_class_id' => $class->id,
            'date' => $targetDate,
            'homeroom_teacher_id' => $teacher->id,
        ]);

        $attendance = Attendance::where('student_class_id', $class->id)->where('date', $targetDate)->firstOrFail();

        $this->assertDatabaseHas('attendance_records', [
            'attendance_id' => $attendance->id,
            'student_id' => $students->first()->id,
            'status' => 'sick',
            'notes' => 'Demam flu',
        ]);
    }

    public function test_teacher_cannot_submit_attendance_for_class_they_do_not_manage(): void
    {
        // Guru Ahmad adalah wali kelas 7-B
        $teacherAhmad = User::where('email', 'ahmad.guru@putraharapan.sch.id')->firstOrFail();
        // Kelas 7-A dibina oleh Guru Budi
        $class7A = StudentClass::where('name', 'Kelas 7-A')->firstOrFail();
        $students = $class7A->students;

        $targetDate = Carbon::today()->addDays(2)->toDateString();

        $payload = [
            'student_class_id' => $class7A->id,
            'date' => $targetDate,
            'notes' => 'Percobaan submit kelas lain',
            'records' => $students->map(fn ($s) => [
                'student_id' => $s->id,
                'status' => 'present',
                'notes' => null,
            ])->toArray(),
        ];

        // Guru Ahmad mencoba menyimpan presensi untuk Kelas 7-A
        $response = $this->actingAs($teacherAhmad)->post('/teacher/attendance', $payload);

        $response->assertStatus(403);
    }

    public function test_student_can_view_their_attendance_summary_and_records(): void
    {
        $student = User::where('email', 'andi.siswa@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($student)->get('/student/attendance');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Student/Attendance/Index')
            ->where('hasEnrollment', true)
            ->has('studentClass')
            ->where('studentClass.name', 'Kelas 7-A')
            ->has('summary')
            ->has('records')
        );
    }

    public function test_admin_can_view_all_class_attendance_recaps(): void
    {
        $admin = User::where('email', 'admin.yayasan@putraharapan.sch.id')->firstOrFail();

        $response = $this->actingAs($admin)->get('/admin/attendance');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Attendance/Index')
            ->where('isYayasanAdmin', true)
            ->has('summary')
            ->has('classRecaps')
            ->has('recentSessions')
        );
    }
}
