import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import axios from 'axios';
import Login from './Pages/Login';
import Dashboard from './Pages/Dashboard';
import QuizList from './Pages/QuizList';
import MasterData from './Pages/MasterData';
import GenerateQuiz from './Pages/GenerateQuiz';
import ReviewSoal from './Pages/ReviewSoal';
import QuizDibagikan from './Pages/QuizDibagikan';
import QuizDetail from './Pages/QuizDetail';
import StudentLanding from './Pages/StudentLanding';
import StudentQuiz from './Pages/StudentQuiz';
import StudentResult from './Pages/StudentResult';
import Pengaturan from './Pages/Pengaturan';
import StudentManagement from './Pages/StudentManagement';
import PantauAnak from './Pages/PantauAnak';
import StudentReport from './Pages/StudentReport';
import AccountManagement from './Pages/AccountManagement';
import LupaPassword from './Pages/LupaPassword';
import { MotionRoot } from './motion';
import 'lenis/dist/lenis.css';

axios.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

axios.interceptors.response.use(
    response => response,
    error => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

// Tautan yang salah ketik tidak lagi menampilkan layar putih
function NotFound() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center bg-[#f7f7f5]">
            <h1 className="text-2xl font-medium text-gray-900">Halaman tidak ditemukan</h1>
            <p className="text-gray-500 text-sm max-w-sm">Periksa kembali tautan yang Anda buka. Untuk mengerjakan kuis, gunakan tautan atau kode dari guru.</p>
            <Link to="/" className="bg-[#1b6d39] hover:bg-[#14532b] text-white text-sm font-medium px-5 h-10 inline-flex items-center rounded-lg">Kembali ke beranda</Link>
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <MotionRoot />
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/lupa-password" element={<LupaPassword />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/quizzes" element={<QuizList />} />
                <Route path="/master-data" element={<MasterData />} />
                <Route path="/generate" element={<GenerateQuiz />} />
                <Route path="/review" element={<ReviewSoal />} />
                <Route path="/dibagikan" element={<QuizDibagikan />} />
                <Route path="/quiz/:id" element={<QuizDetail />} />
                <Route path="/pengaturan" element={<Pengaturan />} />
                <Route path="/q/:quizId" element={<StudentLanding />} />
                <Route path="/q/:quizId/play" element={<StudentQuiz />} />
                <Route path="/q/:quizId/result" element={<StudentResult />} />
                <Route path="/kelola-siswa" element={<StudentManagement />} />
                <Route path="/kelola-akun" element={<AccountManagement />} />
                <Route path="/pantau-anak" element={<PantauAnak />} />
                <Route path="/students/:id/report" element={<StudentReport />} />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}

const rootElement = document.getElementById('app');
if (rootElement) {
    // Dipakai ulang saat HMR supaya createRoot tidak dipanggil dua kali pada elemen yang sama
    window.__quizRoot ??= ReactDOM.createRoot(rootElement);
    window.__quizRoot.render(<App />);
}