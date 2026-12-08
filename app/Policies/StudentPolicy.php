<?php

namespace App\Policies;

use App\Models\Student;
use App\Models\User;

class StudentPolicy
{
    /**
     * Guru dan superadmin boleh melihat semua siswa, orang tua hanya anaknya sendiri.
     */
    public function view(User $user, Student $student): bool
    {
        return $user->managesStudents() || (int) $student->parent_id === (int) $user->id;
    }
}
