<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountPasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_superadmin_creates_temporary_password_and_logs_user_out(): void
    {
        $parent = User::factory()->create(['role' => 'orang_tua', 'email' => 'ortu@contoh.test']);
        $parent->createToken('hp-lama');
        Sanctum::actingAs(User::factory()->create(['role' => 'superadmin']));

        $res = $this->postJson("/api/accounts/{$parent->id}/reset-password")->assertOk();
        $password = $res->json('password');

        $this->assertMatchesRegularExpression('/^Kuis-[a-z2-9]{4}-[a-z2-9]{4}$/', $password);
        $parent->refresh();
        $this->assertTrue(Hash::check($password, $parent->password));
        $this->assertNotSame($password, $parent->password); // tersimpan sebagai hash
        $this->assertSame(0, $parent->tokens()->count());

        // Password lama dari tabel tidak ikut terkirim
        $this->assertStringNotContainsString('password', $this->getJson('/api/accounts')->getContent());
    }

    public function test_temporary_password_can_log_in(): void
    {
        $guru = User::factory()->create(['role' => 'guru', 'email' => 'guru@contoh.test']);
        Sanctum::actingAs(User::factory()->create(['role' => 'superadmin']));
        $password = $this->postJson("/api/accounts/{$guru->id}/reset-password")->json('password');

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/login', ['email' => 'guru@contoh.test', 'password' => $password])->assertOk();
    }

    public function test_only_superadmin_and_not_for_own_account(): void
    {
        $target = User::factory()->create(['role' => 'orang_tua']);
        $old = $target->password;

        Sanctum::actingAs(User::factory()->create(['role' => 'guru']));
        $this->postJson("/api/accounts/{$target->id}/reset-password")->assertForbidden();

        Sanctum::actingAs($target);
        $this->postJson("/api/accounts/{$target->id}/reset-password")->assertForbidden();

        $admin = User::factory()->create(['role' => 'superadmin']);
        Sanctum::actingAs($admin);
        $this->postJson("/api/accounts/{$admin->id}/reset-password")->assertStatus(422);

        $this->assertSame($old, $target->fresh()->password);
    }
}
