<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|unique:users',
            'password' => 'required|string|min:6',
        ]);

        // Pendaftaran mandiri hanya untuk orang tua. Akun guru dibuat lewat seeder.
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'orang_tua',
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json(['access_token' => $token, 'user' => $user], 201);
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        // Batas percobaan per akun, bukan hanya per IP: 5x salah dari satu perangkat dikunci 1 menit,
        // 20x salah dari mana pun dikunci 1 jam, supaya password tidak bisa ditebak terus-menerus.
        $email = Str::lower(trim($request->email));
        $limits = [
            ['key' => 'login:'.$email.'|'.$request->ip(), 'max' => 5, 'decay' => 60],
            ['key' => 'login-akun:'.$email, 'max' => 20, 'decay' => 3600],
        ];

        foreach ($limits as $limit) {
            if (RateLimiter::tooManyAttempts($limit['key'], $limit['max'])) {
                $minutes = max(1, (int) ceil(RateLimiter::availableIn($limit['key']) / 60));
                throw ValidationException::withMessages([
                    'email' => ["Terlalu banyak percobaan masuk. Coba lagi dalam {$minutes} menit."],
                ])->status(429);
            }
        }

        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            foreach ($limits as $limit) {
                RateLimiter::hit($limit['key'], $limit['decay']);
            }

            throw ValidationException::withMessages([
                'email' => ['Email atau password salah.'],
            ]);
        }

        RateLimiter::clear($limits[0]['key']);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json(['access_token' => $token, 'user' => $user]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Berhasil logout']);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email,'.$user->id,
            'current_password' => 'nullable|required_with:new_password',
            'new_password' => 'nullable|min:6',
        ]);

        $user->name = $request->name;
        $user->email = $request->email;

        if ($request->filled('new_password')) {
            if (!Hash::check($request->current_password, $user->password)) {
                return response()->json(['error' => 'Password lama tidak sesuai'], 400);
            }
            $user->password = Hash::make($request->new_password);

            // Sesi di perangkat lain ikut keluar setelah password diganti
            $current = $user->currentAccessToken();
            $user->tokens()
                ->when($current instanceof PersonalAccessToken, fn ($q) => $q->whereKeyNot($current->id))
                ->delete();
        }

        $user->save();

        return response()->json(['message' => 'Profil diperbarui', 'user' => $user]);
    }
}