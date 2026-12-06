<?php

namespace Tests\Feature;

use App\Models\Quiz;
use App\Models\StudentClass;
use App\Models\StudentResult;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class GuardAndActivityTest extends TestCase
{
    use RefreshDatabase;

    public function test_topik_iseng_ditolak_tanpa_soal(): void
    {
        config(['services.gemini.api_key' => 'test-key']);
        Http::fake(['*' => Http::response([
            'candidates' => [['finishReason' => 'STOP', 'content' => ['parts' => [[
                'text' => json_encode(['ditolak' => true, 'alasan' => 'Konteks berisi pertanyaan pancingan tentang tokoh politik.']),
            ]]]]],
        ])]);

        Sanctum::actingAs(User::factory()->create(['role' => 'guru']));

        $this->postJson('/api/generate-quiz', [
            'mapel' => 'PKN', 'kelas' => 'Kelas 4', 'topik' => 'Presiden',
            'deskripsi' => 'Mengapa prabowo gini gini', 'jumlah_soal' => 5,
        ])->assertStatus(422)->assertJsonFragment(['error' => 'Topik atau konteks tidak dapat dibuatkan soal: Konteks berisi pertanyaan pancingan tentang tokoh politik. Ubah topik/konteks menjadi materi pelajaran.']);

        Http::assertSent(fn ($req) => str_contains($req['contents'][0]['parts'][0]['text'], 'PEMERIKSAAN KELAYAKAN'));
    }

    public function test_dashboard_menampilkan_siswa_yang_baru_mengerjakan(): void
    {
        $guru = User::factory()->create(['role' => 'guru']);
        $quiz = Quiz::create([
            'user_id' => $guru->id, 'subject_id' => Subject::create(['name' => 'SBdP'])->id,
            'student_class_id' => StudentClass::create(['name' => 'Kelas 4'])->id,
            'title' => 'Daily Test SBdP', 'share_code' => 'ABCDE', 'status' => 'active',
            'approved_at' => now(), 'time_limit_minutes' => 30,
        ]);
        StudentResult::create(['quiz_id' => $quiz->id, 'student_name' => 'Budi', 'score' => 85]);

        Sanctum::actingAs($guru);

        $this->getJson('/api/dashboard-stats')->assertOk()
            ->assertJsonPath('recent_activities.0.student_name', 'Budi')
            ->assertJsonPath('recent_activities.0.quiz_title', 'Daily Test SBdP')
            ->assertJsonPath('recent_activities.0.score', 85);
    }
}
