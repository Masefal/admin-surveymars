<?php

namespace Tests\Feature;

use App\Models\Quiz;
use App\Models\Student;
use App\Models\StudentClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Guru membuat satu kuis untuk beberapa kelas sekaligus: tiap kelas mendapat salinan sendiri.
 */
class MultiClassQuizTest extends TestCase
{
    use RefreshDatabase;

    private User $guru;
    private Subject $mapel;

    protected function setUp(): void
    {
        parent::setUp();

        $this->guru = User::factory()->create(['role' => 'guru']);
        $this->mapel = Subject::create(['name' => 'Matematika']);
    }

    private function payload(array $quizInfo): array
    {
        return [
            'quizInfo' => ['subject_id' => $this->mapel->id, 'topik' => 'Pecahan', ...$quizInfo],
            'questions' => [[
                'question_text' => '1/2 + 1/2 = ?',
                'options' => [['option_text' => '1', 'is_correct' => true], ['option_text' => '2', 'is_correct' => false]],
            ], [
                'question_text' => '2 x 3 = ?',
                'options' => [['option_text' => '5', 'is_correct' => false], ['option_text' => '6', 'is_correct' => true]],
            ]],
        ];
    }

    public function test_kuis_dibuat_untuk_semua_kelas_yang_dipilih(): void
    {
        $kelas = collect(['2A', '2B', '2C'])->map(fn ($n) => StudentClass::create(['name' => $n, 'level' => '2']));
        Sanctum::actingAs($this->guru);

        $res = $this->postJson('/api/quizzes', $this->payload(['student_class_ids' => $kelas->pluck('id')->all()]))
            ->assertCreated()
            ->assertJsonCount(3, 'quizzes');

        $this->assertSame($kelas->first()->id, $res->json('quiz.student_class_id'));

        $quizzes = Quiz::with('questions.options')->get();
        $this->assertCount(3, $quizzes);
        $this->assertEqualsCanonicalizing($kelas->pluck('id')->all(), $quizzes->pluck('student_class_id')->all());
        $this->assertCount(3, $quizzes->pluck('share_code')->unique());

        foreach ($quizzes as $quiz) {
            $this->assertSame('active', $quiz->status);
            $this->assertNotNull($quiz->approved_at);
            $this->assertCount(2, $quiz->questions);
            $this->assertSame(4, $quiz->questions->sum(fn ($q) => $q->options->count()));
        }
    }

    public function test_satu_kelas_lama_tetap_berjalan(): void
    {
        $kelas = StudentClass::create(['name' => '4C', 'level' => '4']);
        Sanctum::actingAs($this->guru);

        $this->postJson('/api/quizzes', $this->payload(['student_class_id' => $kelas->id]))
            ->assertCreated()
            ->assertJsonCount(1, 'quizzes')
            ->assertJsonPath('quiz.student_class_id', $kelas->id);
    }

    public function test_kuis_personal_tetap_satu_kelas_milik_siswa(): void
    {
        $a = StudentClass::create(['name' => '4A', 'level' => '4']);
        $b = StudentClass::create(['name' => '4B', 'level' => '4']);
        $siswa = Student::create(['nisn' => '2222222222', 'name' => 'Sari', 'student_class_id' => $b->id]);
        Sanctum::actingAs($this->guru);

        $this->postJson('/api/quizzes', $this->payload([
            'student_class_ids' => [$a->id, $b->id],
            'target_student_id' => $siswa->id,
        ]))->assertCreated()->assertJsonCount(1, 'quizzes');

        $this->assertSame([$b->id], Quiz::pluck('student_class_id')->all());
    }

    public function test_kelas_tidak_valid_ditolak_dan_tidak_ada_kuis_tersimpan(): void
    {
        $kelas = StudentClass::create(['name' => '2A', 'level' => '2']);
        Sanctum::actingAs($this->guru);

        $this->postJson('/api/quizzes', $this->payload(['student_class_ids' => [$kelas->id, 99999]]))
            ->assertUnprocessable();
        $this->postJson('/api/quizzes', $this->payload(['student_class_ids' => []]))
            ->assertUnprocessable();

        $this->assertSame(0, Quiz::count());
    }
}
