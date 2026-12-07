<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Satu kuis bisa dibuka untuk beberapa kelas sekaligus (misal seluruh level 4) dengan satu tautan.
     * quizzes.student_class_id tetap kelas utama; tabel ini menyimpan kelas tambahannya.
     */
    public function up(): void
    {
        Schema::create('quiz_student_class', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quiz_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_class_id')->constrained()->restrictOnDelete();
            $table->unique(['quiz_id', 'student_class_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quiz_student_class');
    }
};
