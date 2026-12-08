<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Superadmin = akun sistem: mengelola akun, master data, dan data siswa, tanpa fitur kuis.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['guru', 'orang_tua', 'superadmin'])->default('guru')->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['guru', 'orang_tua'])->default('guru')->change();
        });
    }
};
