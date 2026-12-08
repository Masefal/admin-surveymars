<?php

namespace Tests\Feature;

use App\Models\Student;
use App\Models\StudentClass;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ParentAccountListTest extends TestCase
{
    use RefreshDatabase;

    public function test_guru_sees_parent_accounts_with_linked_children(): void
    {
        $kelas = StudentClass::create(['name' => '2A', 'level' => '2']);
        $ortu = User::factory()->create(['role' => 'orang_tua', 'name' => 'Bunda Aisyah']);
        $ortuBaru = User::factory()->create(['role' => 'orang_tua', 'name' => 'Ayah Belum Tautkan']);
        User::factory()->create(['role' => 'guru', 'name' => 'Guru Lain']);
        Student::create(['nisn' => '111', 'name' => 'Aisyah', 'student_class_id' => $kelas->id, 'parent_id' => $ortu->id]);

        Sanctum::actingAs(User::factory()->create(['role' => 'guru']));

        $res = $this->getJson('/api/parents')->assertOk();

        $res->assertJsonCount(2);
        $res->assertJsonFragment(['name' => 'Bunda Aisyah', 'email' => $ortu->email]);
        $res->assertJsonFragment(['name' => 'Aisyah']);
        $res->assertJsonFragment(['name' => '2A']);
        $res->assertJsonFragment(['name' => 'Ayah Belum Tautkan', 'email' => $ortuBaru->email]);
        $res->assertJsonMissing(['name' => 'Guru Lain']);
        $this->assertStringNotContainsString('password', $res->getContent());
    }

    public function test_parent_cannot_list_parent_accounts(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'orang_tua']));

        $this->getJson('/api/parents')->assertForbidden();
    }
}
