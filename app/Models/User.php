<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var arrayint, string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role'
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isGuru(): bool
    {
        return $this->role === 'guru';
    }

    /** Akun sistem: mengelola akun, master data, dan data siswa, tanpa fitur kuis. */
    public function isSuperadmin(): bool
    {
        return $this->role === 'superadmin';
    }

    /** Boleh melihat dan mengelola semua data siswa (guru dan superadmin). */
    public function managesStudents(): bool
    {
        return $this->isGuru() || $this->isSuperadmin();
    }

    public function quizzes()
    {
        return $this->hasMany(Quiz::class, 'user_id');
    }

    public function isOrangTua(): bool
    {
        return $this->role === 'orang_tua';
    }

    public function children()
    {
        return $this->hasMany(Student::class, 'parent_id');
    }
}