<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Kelola akun: hanya superadmin yang boleh mengangkat atau mencabut guru (route role:superadmin). */
class AccountController extends Controller
{
    public function index(Request $request)
    {
        $users = User::query()
            ->withCount('quizzes')
            ->with(['children' => fn ($q) => $q->select('id', 'name', 'student_class_id', 'parent_id')->orderBy('name'), 'children.studentClass:id,name'])
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'created_at']);

        return response()->json($users);
    }

    /**
     * Ubah peran akun: 'orang_tua' (akun biasa), 'guru', atau 'superadmin' (akun sistem tanpa fitur kuis).
     * Sesi akun itu dikeluarkan supaya menu di perangkatnya ikut berubah saat masuk lagi.
     */
    public function updateAccess(Request $request, $id)
    {
        $data = $request->validate([
            'access' => 'required|in:orang_tua,guru,superadmin',
        ], ['access.in' => 'Pilihan akses tidak dikenal.']);

        $user = User::findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Anda tidak bisa mengubah akses akun Anda sendiri.'], 422);
        }

        DB::transaction(function () use ($user, $data) {
            $user->role = $data['access'];
            $user->save();
            $user->tokens()->delete();
        });

        return response()->json([
            'message' => 'Akses akun diperbarui.',
            'user' => $user->only(['id', 'name', 'email', 'role']),
        ]);
    }

    /**
     * Password lama tidak bisa dilihat (tersimpan sebagai hash), jadi superadmin membuatkan password sementara.
     * Password ditampilkan sekali ke superadmin untuk diteruskan; pemilik akun lalu menggantinya di Pengaturan.
     */
    public function resetPassword(Request $request, $id)
    {
        $user = User::findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Ganti password akun Anda sendiri lewat menu Pengaturan.'], 422);
        }

        $password = self::temporaryPassword();

        DB::transaction(function () use ($user, $password) {
            $user->password = $password; // di-hash oleh cast 'hashed'
            $user->save();
            $user->tokens()->delete();
        });

        return response()->json([
            'message' => 'Password sementara dibuat.',
            'password' => $password,
        ]);
    }

    /** Mudah dibacakan lewat WA: tanpa huruf/angka yang mirip (0/O, 1/l/I). */
    private static function temporaryPassword(): string
    {
        $chars = 'abcdefghjkmnpqrstuvwxyz23456789';
        $pick = fn (int $n) => implode('', array_map(fn () => $chars[random_int(0, strlen($chars) - 1)], range(1, $n)));

        return 'Kuis-'.$pick(4).'-'.$pick(4);
    }
}
