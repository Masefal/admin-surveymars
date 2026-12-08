<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\QuizGeneratorController;
use App\Http\Controllers\Api\QuizController;
use App\Http\Controllers\Api\StudentApiController;
use App\Http\Controllers\Api\MasterDataController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\AccountController;

Route::middleware('throttle:10,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Portal siswa (tanpa login)
Route::middleware('throttle:30,1')->group(function () {
    Route::get('/student/quiz/{share_code}', [StudentApiController::class, 'getQuizByCode']);
    Route::post('/student/quiz/{share_code}/verify', [StudentApiController::class, 'verifyStudent']);
    Route::post('/student/quiz/{share_code}/submit', [StudentApiController::class, 'submitResult']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/profile/update', [AuthController::class, 'updateProfile']);

    // Fitur kuis: guru dan orang tua; isi datanya difilter per peran di controller/policy.
    // Superadmin (akun sistem) tidak memakai fitur kuis.
    Route::middleware('role:guru,orang_tua')->group(function () {
        Route::post('/generate-quiz', [QuizGeneratorController::class, 'generate'])->middleware('throttle:10,1');

        Route::get('/quizzes', [QuizController::class, 'index']);
        Route::post('/quizzes', [QuizController::class, 'store']);
        Route::get('/quizzes/{id}', [QuizController::class, 'show']);
        Route::put('/quizzes/{id}/status', [QuizController::class, 'updateStatus']);
        Route::post('/quizzes/{id}/approve', [QuizController::class, 'approve'])->middleware('role:guru');
        Route::put('/quizzes/{id}/settings', [QuizController::class, 'updateSettings']);
        Route::delete('/quizzes/{id}', [QuizController::class, 'destroy']);
        Route::post('/quizzes/{id}/questions', [QuizController::class, 'addQuestion']);
        Route::put('/questions/{id}', [QuizController::class, 'updateQuestion']);
        Route::delete('/questions/{id}', [QuizController::class, 'deleteQuestion']);
    });

    Route::get('/master-data', [MasterDataController::class, 'index']);
    Route::get('/students', [StudentController::class, 'index']);
    Route::get('/students/{id}/report', [StudentController::class, 'report']);

    Route::get('/dashboard-stats', [DashboardController::class, 'index'])->middleware('role:guru');

    // Data dasar sekolah: guru dan superadmin
    Route::middleware('role:guru,superadmin')->group(function () {
        Route::post('/master-data/subjects', [MasterDataController::class, 'storeSubject']);
        Route::delete('/master-data/subjects/{id}', [MasterDataController::class, 'destroySubject']);
        Route::post('/master-data/classes', [MasterDataController::class, 'storeClass']);
        Route::delete('/master-data/classes/{id}', [MasterDataController::class, 'destroyClass']);
        Route::post('/master-data/materials', [MasterDataController::class, 'storeMaterial']);
        Route::put('/master-data/materials/{id}', [MasterDataController::class, 'updateMaterial']);

        Route::get('/parents', [StudentController::class, 'parents']);
        Route::post('/students', [StudentController::class, 'store']);
        Route::put('/students/{id}', [StudentController::class, 'update']);
        Route::delete('/students/{id}', [StudentController::class, 'destroy']);
    });

    Route::middleware('role:superadmin')->group(function () {
        Route::get('/accounts', [AccountController::class, 'index']);
        Route::put('/accounts/{id}/access', [AccountController::class, 'updateAccess']);
        Route::post('/accounts/{id}/reset-password', [AccountController::class, 'resetPassword'])->middleware('throttle:20,1');
    });

    Route::middleware('role:orang_tua')->group(function () {
        Route::post('/parent/link', [StudentController::class, 'linkChild'])->middleware('throttle:5,1');
        Route::get('/parent/linked-student', [StudentController::class, 'getLinkedStudent']);
    });
});
