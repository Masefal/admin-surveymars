<?php

namespace Tests\Feature;

use App\Models\Question;
use App\Models\Quiz;
use App\Models\Student;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    private Quiz $quiz;

    private Student $siswa;

    protected function setUp(): void
    {
        parent::setUp();

        $guru = User::factory()->create(['role' => 'guru']);
        $kelas = StudentClass::create(['name' => 'Kelas 4']);
        $mapel = Subject::create(['name' => 'IPAS']);
        $this->siswa = Student::create(['nisn' => '2324.01.003', 'name' => 'Rina', 'student_class_id' => $kelas->id]);

        $this->quiz = Quiz::create([
            'user_id' => $guru->id, 'subject_id' => $mapel->id, 'student_class_id' => $kelas->id,
            'title' => 'Kuis', 'share_code' => 'ABCDE', 'status' => 'active', 'approved_at' => now(),
            'time_limit_minutes' => 30,
        ]);
        $q = Question::create(['quiz_id' => $this->quiz->id, 'question_text' => '2+2', 'type' => 'multiple_choice', 'points' => 10]);
        $q->options()->create(['option_text' => '4', 'is_correct' => true]);
        $q->options()->create(['option_text' => '5', 'is_correct' => false]);
    }

    private function login(string $ip, array $headers = [], string $email = 'guru@sekolah.test')
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $ip])
            ->withHeaders($headers)
            ->postJson('/api/login', ['email' => $email, 'password' => 'salah']);
    }

    public function test_header_x_forwarded_for_palsu_tidak_melewati_batas_login(): void
    {
        // Email berbeda tiap kali, jadi yang diuji hanya batas per IP (10 per menit)
        for ($i = 1; $i <= 10; $i++) {
            $this->login('203.0.113.5', ['X-Forwarded-For' => "10.0.0.$i"], "akun$i@sekolah.test")->assertUnprocessable();
        }

        $this->login('203.0.113.5', ['X-Forwarded-For' => '10.0.0.99'], 'akun99@sekolah.test')->assertStatus(429);
    }

    public function test_akun_dikunci_setelah_banyak_salah_walau_dari_ip_berbeda(): void
    {
        User::factory()->create(['email' => 'guru@sekolah.test', 'password' => Hash::make('benar123'), 'role' => 'guru']);

        for ($i = 1; $i <= 20; $i++) {
            $this->login("198.51.100.$i")->assertUnprocessable();
        }

        // Password benar pun ditolak sementara, dari IP mana pun
        $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.1'])
            ->postJson('/api/login', ['email' => 'guru@sekolah.test', 'password' => 'benar123'])
            ->assertStatus(429)
            ->assertJsonPath('errors.email.0', fn ($m) => str_contains($m, 'Terlalu banyak percobaan'));
    }

    public function test_login_berhasil_setelah_salah_sekali(): void
    {
        User::factory()->create(['email' => 'guru@sekolah.test', 'password' => Hash::make('benar123'), 'role' => 'guru']);

        $this->login('203.0.113.7')->assertUnprocessable();
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.7'])
            ->postJson('/api/login', ['email' => 'guru@sekolah.test', 'password' => 'benar123'])
            ->assertOk()->assertJsonStructure(['access_token']);
    }

    private function verify(string $nis)
    {
        return $this->postJson('/api/student/quiz/ABCDE/verify', ['student_id' => $this->siswa->id, 'nisn' => $nis]);
    }

    public function test_nis_salah_lima_kali_mengunci_nama_itu(): void
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->verify("2324.01.00$i".'9')->assertUnprocessable();
        }

        // NIS yang benar pun ditunda supaya tebakan berikutnya tidak bisa dicoba
        $this->verify('2324.01.003')->assertStatus(429)
            ->assertJsonPath('errors.nisn.0', fn ($m) => str_contains($m, 'minta bantuan guru'));
    }

    public function test_siswa_yang_sudah_lolos_verifikasi_tetap_bisa_mengumpulkan_saat_namanya_dikunci(): void
    {
        $token = $this->verify('2324.01.003')->assertOk()->json('attempt_token');
        $this->assertNotEmpty($token);

        // Orang lain menebak NIS siswa ini sampai terkunci
        for ($i = 1; $i <= 5; $i++) {
            $this->verify('9999')->assertUnprocessable();
        }

        $answers = [['question_id' => $this->quiz->questions()->first()->id, 'option_id' => null]];

        // Tanpa token (atau token palsu) ikut terkunci
        $this->postJson('/api/student/quiz/ABCDE/submit', [
            'student_id' => $this->siswa->id, 'nisn' => '2324.01.003', 'attempt_token' => '9999999999.'.str_repeat('a', 64),
            'answers' => $answers, 'time_spent_seconds' => 30,
        ])->assertStatus(429);

        $this->postJson('/api/student/quiz/ABCDE/submit', [
            'student_id' => $this->siswa->id, 'nisn' => '2324.01.003', 'attempt_token' => $token,
            'answers' => $answers, 'time_spent_seconds' => 30,
        ])->assertCreated();
    }

    public function test_ganti_password_mengeluarkan_sesi_di_perangkat_lain(): void
    {
        $user = User::factory()->create(['password' => Hash::make('lama1234'), 'role' => 'guru']);
        $lain = $user->createToken('laptop')->plainTextToken;
        $sekarang = $user->createToken('hp')->plainTextToken;

        $this->withToken($sekarang)->postJson('/api/profile/update', [
            'name' => $user->name, 'email' => $user->email,
            'current_password' => 'lama1234', 'new_password' => 'baru5678',
        ])->assertOk();

        $this->assertSame(1, $user->tokens()->count());
        $this->app['auth']->forgetGuards();
        $this->withToken($lain)->getJson('/api/quizzes')->assertUnauthorized();
    }

    public function test_token_login_punya_masa_berlaku(): void
    {
        $this->assertSame(60 * 24 * 14, (int) config('sanctum.expiration'));
    }

    public function test_api_tanpa_login_dibalas_401_walau_tanpa_header_accept(): void
    {
        $this->get('/api/quizzes')->assertUnauthorized();
    }
}
