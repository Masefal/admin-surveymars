<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Quiz;
use App\Models\StudentResult;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index()
    {
        $totalQuiz = Quiz::count();$activeQuiz = Quiz::where('status', 'active')->count();
        
        $recentQuizzes = Quiz::with(['subject', 'studentClass', 'classes:id,name,level'])
                            // Peserta = siswa unik; ronde ulang siswa yang sama tidak dihitung dua kali
                            ->withCount(['studentResults' => fn ($q) => $q->select(DB::raw('count(distinct student_id)'))])
                            ->orderBy('created_at', 'desc')
                            ->take(5)
                            ->get();

        // Kuis buatan orang tua yang harus ditinjau guru sebelum bisa dikerjakan
        $pendingApprovals = Quiz::whereNull('approved_at')
            ->with(['creator:id,name', 'targetStudent:id,name', 'subject:id,name'])
            ->latest()
            ->get(['id', 'title', 'user_id', 'target_student_id', 'subject_id', 'created_at']);

        // Aktivitas terbaru: siswa yang baru selesai mengerjakan kuis
        $recentActivities = StudentResult::with('quiz:id,title')
            ->latest()
            ->take(6)
            ->get(['id', 'quiz_id', 'student_name', 'score', 'created_at'])
            ->map(fn ($r) => [
                'id' => $r->id,
                'quiz_id' => $r->quiz_id,
                'student_name' => $r->student_name,
                'quiz_title' => $r->quiz?->title,
                'score' => $r->score,
                'created_at' => $r->created_at,
            ]);

        return response()->json([
            'recent_activities' => $recentActivities,
            'pending_approvals' => $pendingApprovals,
            'total_quiz' => $totalQuiz,
            'active_quiz' => $activeQuiz,
            'recent_quizzes' => $recentQuizzes
        ]);
    }
}