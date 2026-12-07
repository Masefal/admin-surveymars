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
 * Guru membuka satu kuis (satu tautan) untuk beberapa kelas sekaligus.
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

    public function test_satu_kuis_satu_tautan_untuk_semua_kelas_yang_dipilih(): void
    {
        $kelas = collect(['2A', '2B', '2C'])->map(fn ($n) => StudentClass::create(['name' => $n, 'level' => '2']));
        $siswa = $kelas->map(fn ($k, $i) => Student::create(['nisn' => '30000'.$i, 'name' => 'Siswa '.$k->name, 'student_class_id' => $k->id]));
        $lain = StudentClass::create(['name' => '2D', 'level' => '2']);
        Student::create(['nisn' => '399999', 'name' => 'Bukan peserta', 'student_class_id' => $lain->id]);
        Sanctum::actingAs($this->guru);

        $res = $this->postJson('/api/quizzes', $this->payload(['student_class_ids' => $kelas->pluck('id')->all()]))
            ->assertCreated()
            ->assertJsonPath('quiz.student_class_id', $kelas->first()->id)
            ->assertJsonCount(2, 'quiz.classes');

        $this->assertSame(1, Quiz::count());
        $quiz = Quiz::first();
        $this->assertEqualsCanonicalizing($kelas->pluck('id')->all(), $quiz->classIds());
        $this->assertSame('active', $quiz->status);

        // Halaman siswa: nama dari ketiga kelas, lengkap dengan kelasnya; kelas lain tidak ikut
        $this->getJson('/api/student/quiz/'.$quiz->share_code)
            ->assertOk()
            ->assertJsonCount(3, 'students')
            ->assertJsonFragment(['name' => 'Siswa 2C', 'class_name' => '2C'])
            ->assertJsonMissing(['name' => 'Bukan peserta']);
    }

    public function test_kelas_tambahan_terlihat_oleh_orang_tua_kelas_itu(): void
    {
        $a = StudentClass::create(['name' => '4A', 'level' => '4']);
        $b = StudentClass::create(['name' => '4B', 'level' => '4']);
        $ortu = User::factory()->create(['role' => 'orang_tua']);
        Student::create(['nisn' => '410001', 'name' => 'Anak 4B', 'student_class_id' => $b->id, 'parent_id' => $ortu->id]);
        Sanctum::actingAs($this->guru);
        $this->postJson('/api/quizzes', $this->payload(['student_class_ids' => [$a->id, $b->id]]))->assertCreated();

        Sanctum::actingAs($ortu);
        $this->getJson('/api/quizzes')->assertOk()->assertJsonCount(1);
    }

    public function test_kelas_yang_dipakai_kuis_tidak_bisa_dihapus(): void
    {
        $a = StudentClass::create(['name' => '4A', 'level' => '4']);
        $b = StudentClass::create(['name' => '4B', 'level' => '4']);
        Sanctum::actingAs($this->guru);
        $this->postJson('/api/quizzes', $this->payload(['student_class_ids' => [$a->id, $b->id]]))->assertCreated();

        $this->deleteJson('/api/master-data/classes/'.$b->id)->assertStatus(422);
        $this->assertNotNull(StudentClass::find($b->id));
    }

    public function test_satu_kelas_lama_tetap_berjalan(): void
    {
        $kelas = StudentClass::create(['name' => '4C', 'level' => '4']);
        Sanctum::actingAs($this->guru);

        $this->postJson('/api/quizzes', $this->payload(['student_class_id' => $kelas->id]))
            ->assertCreated()
            ->assertJsonPath('quiz.student_class_id', $kelas->id)
            ->assertJsonCount(0, 'quiz.classes');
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
        ]))->assertCreated()->assertJsonCount(0, 'quiz.classes');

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
