<?php

namespace Tests\Feature;

use App\Models\Student;
use App\Models\StudentClass;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountManagementTest extends TestCase
{
    use RefreshDatabase;

    private function superadmin(): User
    {
        return User::factory()->create(['role' => 'superadmin']);
    }

    public function test_superadmin_lists_all_accounts_without_passwords(): void
    {
        User::factory()->create(['role' => 'guru', 'name' => 'Guru Biasa']);
        User::factory()->create(['role' => 'orang_tua', 'name' => 'Ortu Satu']);
        Sanctum::actingAs($this->superadmin());

        $res = $this->getJson('/api/accounts')->assertOk();

        $res->assertJsonCount(3);
        $res->assertJsonFragment(['name' => 'Guru Biasa', 'role' => 'guru']);
        $res->assertJsonFragment(['name' => 'Ortu Satu', 'role' => 'orang_tua']);
        $this->assertStringNotContainsString('password', $res->getContent());
    }

    public function test_guru_and_parent_cannot_manage_accounts(): void
    {
        $target = User::factory()->create(['role' => 'orang_tua']);

        Sanctum::actingAs(User::factory()->create(['role' => 'guru']));
        $this->getJson('/api/accounts')->assertForbidden();
        $this->putJson("/api/accounts/{$target->id}/access", ['access' => 'guru'])->assertForbidden();

        Sanctum::actingAs(User::factory()->create(['role' => 'orang_tua']));
        $this->getJson('/api/accounts')->assertForbidden();

        $this->assertSame('orang_tua', $target->fresh()->role);
    }

    public function test_superadmin_changes_access_and_old_sessions_end(): void
    {
        $target = User::factory()->create(['role' => 'orang_tua']);
        $target->createToken('lama');
        Sanctum::actingAs($this->superadmin());

        $this->putJson("/api/accounts/{$target->id}/access", ['access' => 'guru'])->assertOk();
        $this->assertSame('guru', $target->fresh()->role);
        $this->assertSame(0, $target->tokens()->count(), 'sesi lama dikeluarkan');

        $this->putJson("/api/accounts/{$target->id}/access", ['access' => 'superadmin'])->assertOk();
        $this->assertTrue($target->fresh()->isSuperadmin());

        $this->putJson("/api/accounts/{$target->id}/access", ['access' => 'orang_tua'])->assertOk();
        $this->assertSame('orang_tua', $target->fresh()->role);

        $this->putJson("/api/accounts/{$target->id}/access", ['access' => 'admin'])->assertStatus(422);
    }

    public function test_superadmin_cannot_change_own_access(): void
    {
        $me = $this->superadmin();
        Sanctum::actingAs($me);

        $this->putJson("/api/accounts/{$me->id}/access", ['access' => 'orang_tua'])->assertStatus(422);
        $this->assertTrue($me->fresh()->isSuperadmin());
    }

    public function test_superadmin_manages_school_data_but_not_quizzes(): void
    {
        $kelas = StudentClass::create(['name' => '2A', 'level' => '2']);
        Student::create(['nisn' => '111', 'name' => 'Aisyah', 'student_class_id' => $kelas->id]);
        Sanctum::actingAs($this->superadmin());

        $this->getJson('/api/students')->assertOk()->assertJsonCount(1);
        $this->postJson('/api/students', ['name' => 'Budi', 'nisn' => '222', 'student_class_id' => $kelas->id])->assertCreated();
        $this->getJson('/api/parents')->assertOk();
        $this->postJson('/api/master-data/subjects', ['name' => 'Mapel Baru'])->assertSuccessful();

        $student = Student::where('nisn', '111')->first();
        $this->getJson("/api/students/{$student->id}/report")->assertOk()->assertJsonPath('student.parent_link_code', $student->parentLinkCode());

        $this->getJson('/api/quizzes')->assertForbidden();
        $this->postJson('/api/quizzes', [])->assertForbidden();
        $this->postJson('/api/generate-quiz', [])->assertForbidden();
        $this->getJson('/api/dashboard-stats')->assertForbidden();
    }

    public function test_register_always_creates_parent_account(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Penyusup', 'email' => 'x@contoh.test',
            'password' => 'rahasia123', 'password_confirmation' => 'rahasia123',
            'role' => 'superadmin',
        ])->assertCreated();

        $this->assertSame('orang_tua', User::where('email', 'x@contoh.test')->firstOrFail()->role);
    }
}
