import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, Clock, KeyRound, Loader2, PlayCircle, RotateCcw, User } from 'lucide-react';
import { startRound, verifyErrorMessage } from '../studentRound';
import { nisInput, quizClassLabel } from '../format';
import logo from '../logo';
import { RevealText } from '../motion';

export default function StudentLanding() {
    const { quizId } = useParams();
    const navigate = useNavigate();
    const [quiz, setQuiz] = useState(null);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedStudent, setSelectedStudent] = useState('');
    const [error, setError] = useState('');
    const [nisn, setNisn] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [verifyError, setVerifyError] = useState('');
    const [completedMessage, setCompletedMessage] = useState('');

    useEffect(() => {
        axios.get(`/api/student/quiz/${quizId}`)
            .then(response => {
                setQuiz(response.data.quiz);
                setStudents(response.data.students || []);
                setLoading(false);
            })
            .catch(err => {
                setError('Kuis tidak ditemukan atau sudah ditutup.');
                setLoading(false);
            });
    }, [quizId]);

    const handleStart = async () => {
        if (!selectedStudent || !nisn) {
            alert('Pilih nama dan isi NIS kamu terlebih dahulu');
            return;
        }
        setVerifying(true);
        setVerifyError('');
        setCompletedMessage('');
        try {
            const res = await startRound({ quizCode: quizId, quiz, studentId: selectedStudent, nisn: nisn.trim(), navigate });
            if (res.completed) {
                setCompletedMessage(`${res.student.name}, semua soal kuis ini sudah kamu jawab benar, jadi tidak perlu mengulang lagi.`);
                setVerifying(false);
            }
        } catch (err) {
            setVerifyError(verifyErrorMessage(err));
            setVerifying(false);
        }
    };

    if (loading) return <div className="min-h-screen flex justify-center items-center bg-gray-50"><Loader2 className="animate-spin text-[#1b6d39]" size={40} /></div>;
    
    if (error || !quiz) return (
        <div className="min-h-screen flex justify-center items-center bg-gray-50 p-4">
            <div className="bg-white p-8 rounded-xl text-center max-w-sm w-full border border-gray-200/70"><h2 className="text-xl font-semibold text-gray-900 mb-2"><RevealText>Kuis tidak bisa dibuka</RevealText></h2><p className="text-gray-500">{error}</p></div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
            {/* HEADER SERAGAM */}
            <header className="bg-white px-4 sm:px-8 py-3.5 sm:py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-2.5 sm:gap-3">
                    <img src={logo} alt="Logo" className="h-7 sm:h-9 w-auto" />
                    <h1 className="font-semibold text-gray-900 text-sm sm:text-base hidden sm:block">SIT Fithrah Insani</h1>
                </div>
                <div className="font-medium text-gray-400 text-xs sm:text-sm hidden sm:block">Kuis siswa</div>
            </header>

            {/* KONTEN SERAGAM */}
            <main className="flex-1 w-full max-w-4xl mx-auto p-4 sm:p-6 md:p-8 flex flex-col justify-center">
                <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden grid md:grid-cols-[5fr_7fr]">
                    <div className="p-6 sm:p-8 md:p-10 border-b md:border-b-0 md:border-r border-gray-100 bg-[#fbfbf9] flex flex-col justify-between gap-8">
                        <div>
                            <p className="text-sm text-gray-500 mb-2">{quiz.subject?.name} · {quizClassLabel(quiz)}</p>
                            <h2 className="text-2xl sm:text-3xl font-medium text-gray-900 leading-tight"><RevealText>{quiz.title}</RevealText></h2>
                        </div>
                        <dl className="grid grid-cols-3 gap-4 border-t border-gray-200/70 pt-5">
                            <div>
                                <dt className="text-xs text-gray-500">Soal</dt>
                                <dd className="mt-1 text-xl font-medium text-gray-900 tabular-nums">{quiz.questions?.length || 0}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-gray-500">Waktu</dt>
                                <dd className="mt-1 text-xl font-medium text-gray-900 tabular-nums">{quiz.time_limit_minutes}<span className="text-sm text-gray-500 font-normal"> mnt</span></dd>
                            </div>
                            {quiz.max_attempts && (
                                <div>
                                    <dt className="text-xs text-gray-500">Kesempatan</dt>
                                    <dd className="mt-1 text-xl font-medium text-gray-900 tabular-nums">{quiz.max_attempts}<span className="text-sm text-gray-500 font-normal"> kali</span></dd>
                                </div>
                            )}
                        </dl>
                    </div>

                    <div className="p-6 sm:p-8 md:p-10 flex flex-col justify-center">
                        <h1 className="text-base font-medium text-gray-900 mb-6">Sebelum mulai, isi data kamu</h1>
                        {quiz.max_attempts !== 1 && (
                            <p className="-mt-2 mb-6 text-sm text-gray-500">Kalau mengulang, yang muncul hanya soal yang belum kamu jawab benar.</p>
                        )}

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1.5">
                                    Nama kamu
                                </label>
                                <select 
                                    value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}
                                    className="w-full border border-gray-200 rounded-lg px-3.5 h-12 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none transition-colors bg-white text-gray-900 text-base"
                                >
                                    <option value="">Pilih namamu</option>
                                    {students.map(s => <option key={s.id} value={s.id}>{s.class_name ? `${s.name} (${s.class_name})` : s.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1.5">
                                    NIS kamu
                                </label>
                                <input
                                    type="text" inputMode="decimal" maxLength={20} autoComplete="off"
                                    value={nisn} onChange={(e) => setNisn(nisInput(e.target.value))}
                                    placeholder="Contoh: 2324.01.003"
                                    className="w-full border border-gray-200 rounded-lg px-3.5 h-12 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none transition-colors bg-white text-gray-900 text-base"
                                />
                            </div>
                            {verifyError && <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg p-3">{verifyError}</p>}
                            {completedMessage && <p role="status" className="text-sm text-[#1b6d39] bg-green-50 border border-green-100 rounded-lg p-3">{completedMessage}</p>}
                            <button
                                onClick={handleStart} disabled={!selectedStudent || !nisn || verifying}
                                className="w-full bg-[#1b6d39] hover:bg-[#14532b] active:scale-[0.98] text-white font-medium h-12 rounded-lg flex items-center justify-center gap-2 transition-[background-color,transform] disabled:opacity-50 text-base"
                            >
                                {verifying && <Loader2 className="animate-spin" size={18} />} Mulai mengerjakan
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}