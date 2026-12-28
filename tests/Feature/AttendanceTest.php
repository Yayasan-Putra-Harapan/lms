<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Attendance;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MocksMdmMasterData;
use Tests\TestCase;

class AttendanceTest extends TestCase
{
    use MocksMdmMasterData;
    use RefreshDatabase;

    protected User $teacherBudi;

    protected User $teacherSiti;

    protected User $studentAndi;

    protected User $adminYayasan;

    protected function setUp(): void
    {
        parent::setUp();
        $this->mockMdmMasterData();

        $this->teacherBudi = User::factory()->create([
            'role' => UserRole::Teacher,
            'school_id' => 2,
            'mdm_karyawan_id' => 100,
            'name' => 'Budi Santoso, S.Pd',
        ]);

        $this->teacherSiti = User::factory()->create([
            'role' => UserRole::Teacher,
            'school_id' => 1,
            'mdm_karyawan_id' => 101,
            'name' => 'Siti Aminah, S.Pd',
        ]);

        $this->studentAndi = User::factory()->create([
            'role' => UserRole::Student,
            'school_id' => 2,
            'mdm_siswa_id' => 200,
            'name' => 'Andi Pratama',
        ]);

        $this->adminYayasan = User::factory()->create([
            'role' => UserRole::YayasanAdmin,
        ]);
    }

    public function test_homeroom_teacher_can_view_attendance_page_for_their_class(): void
    {
        $response = $this->actingAs($this->teacherBudi)->get('/teacher/attendance');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Teacher/Attendance/Index')
            ->where('isHomeroomTeacher', true)
            ->has('homeroomClass')
            ->where('homeroomClass.name', '7A')
            ->has('calendar')
            ->has('calendar.days')
            ->has('recentAttendances.data')
            ->has('filters')
        );
    }

    public function test_homeroom_teacher_can_view_attendance_manage_page(): void
    {
        $response = $this->actingAs($this->teacherBudi)->get('/teacher/attendance/manage?date=2026-11-10');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Teacher/Attendance/Manage')
            ->where('homeroomClass.name', '7A')
            ->where('selectedDate', '2026-11-10')
            ->has('students', 2)
        );
    }

    public function test_homeroom_teacher_can_filter_attendance_history_by_date_range(): void
    {
        Attendance::create([
            'student_class_id' => 300,
            'academic_year_id' => 1,
            'homeroom_teacher_id' => 100,
            'date' => '2026-12-01',
            'notes' => 'Sesi awal Desember',
        ]);

        Attendance::create([
            'student_class_id' => 300,
            'academic_year_id' => 1,
            'homeroom_teacher_id' => 100,
            'date' => '2026-12-15',
            'notes' => 'Sesi pertengahan Desember',
        ]);

        $response = $this->actingAs($this->teacherBudi)->get('/teacher/attendance?start_date=2026-12-10&end_date=2026-12-20');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Teacher/Attendance/Index')
            ->where('filters.start_date', '2026-12-10')
            ->where('filters.end_date', '2026-12-20')
            ->where('recentAttendances.total', 1)
            ->where('recentAttendances.data.0.date', '2026-12-15')
        );
    }

    public function test_non_homeroom_teacher_sees_fallback_informational_page(): void
    {
        $nonHomeroomTeacher = User::factory()->create([
            'role' => UserRole::Teacher,
            'school_id' => 2,
            'mdm_karyawan_id' => 999,
        ]);

        $response = $this->actingAs($nonHomeroomTeacher)->get('/teacher/attendance');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Teacher/Attendance/Index')
            ->where('isHomeroomTeacher', false)
            ->has('schoolClasses')
        );
    }

    public function test_homeroom_teacher_can_submit_daily_attendance_for_their_class(): void
    {
        $targetDate = Carbon::today()->addDays(1)->toDateString();

        $payload = [
            'student_class_id' => 300,
            'date' => $targetDate,
            'notes' => 'Presensi harian uji coba.',
            'records' => [
                ['student_id' => 200, 'status' => 'sick', 'notes' => 'Demam flu'],
                ['student_id' => 201, 'status' => 'present', 'notes' => null],
            ],
        ];

        $response = $this->actingAs($this->teacherBudi)->post('/teacher/attendance', $payload);

        $response->assertRedirect(route('teacher.attendance.index'));
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('attendances', [
            'student_class_id' => 300,
            'date' => $targetDate,
            'homeroom_teacher_id' => 100,
        ]);

        $attendance = Attendance::where('student_class_id', 300)->where('date', $targetDate)->firstOrFail();

        $this->assertDatabaseHas('attendance_records', [
            'attendance_id' => $attendance->id,
            'student_id' => 200,
            'status' => 'sick',
            'notes' => 'Demam flu',
        ]);
    }

    public function test_teacher_cannot_submit_attendance_for_class_they_do_not_manage(): void
    {
        $targetDate = Carbon::today()->addDays(2)->toDateString();

        $payload = [
            'student_class_id' => 300,
            'date' => $targetDate,
            'notes' => 'Percobaan submit kelas lain',
            'records' => [
                ['student_id' => 200, 'status' => 'present', 'notes' => null],
            ],
        ];

        $response = $this->actingAs($this->teacherSiti)->post('/teacher/attendance', $payload);

        $response->assertStatus(403);
    }

    public function test_student_can_view_their_attendance_summary_and_records(): void
    {
        $response = $this->actingAs($this->studentAndi)->get('/student/attendance');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Student/Attendance/Index')
            ->where('hasEnrollment', true)
            ->has('studentClass')
            ->where('studentClass.name', '7A')
            ->has('summary')
            ->has('records')
        );
    }

    public function test_admin_can_view_all_class_attendance_recaps(): void
    {
        $response = $this->actingAs($this->adminYayasan)->get('/admin/attendance');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Attendance/Index')
            ->where('isYayasanAdmin', true)
            ->has('summary')
            ->has('classRecaps')
            ->has('recentSessions')
            ->has('filters')
        );
    }

    public function test_admin_can_filter_attendance_recaps_by_date_range(): void
    {
        $early = Attendance::create([
            'student_class_id' => 300,
            'academic_year_id' => 1,
            'homeroom_teacher_id' => 100,
            'date' => '2026-12-01',
            'notes' => 'Sesi awal',
        ]);
        $early->records()->create(['student_id' => 200, 'status' => 'absent']);

        $mid = Attendance::create([
            'student_class_id' => 300,
            'academic_year_id' => 1,
            'homeroom_teacher_id' => 100,
            'date' => '2026-12-15',
            'notes' => 'Sesi tengah',
        ]);
        $mid->records()->create(['student_id' => 200, 'status' => 'present']);

        $response = $this->actingAs($this->adminYayasan)->get('/admin/attendance?start_date=2026-12-10&end_date=2026-12-20');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Attendance/Index')
            ->where('filters.start_date', '2026-12-10')
            ->where('filters.end_date', '2026-12-20')
            ->where('summary.total_sessions', 1)
            ->where('summary.total_present', 1)
            ->where('summary.total_absent', 0)
            ->has('recentSessions', 1)
            ->where('recentSessions.0.date', '2026-12-15')
        );
    }
}
