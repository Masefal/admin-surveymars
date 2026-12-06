import React, { useState } from 'react';
import { formatDuration } from '../format';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Trophy, CheckCircle2, XCircle, Clock, AlertCircle, RotateCcw, Loader2, Lock } from 'lucide-react';
import { startRound, verifyErrorMessage } from '../studentRound';
import logo from '../logo';
import { RevealText } from '../motion';

export default function StudentResult() {
    const location = useLocation();
    const navigate = useNavigate();
    const { quizId } = useParams();
    const {
        result, quiz, studentAnswers, remainingAttempts,
        round = 1, roundQuestionCount, roundCorrect, remainingWrong = 0, canRetry = false,
        student, baseQuiz,
    } = location.state || {};
    const [retrying, setRetrying] = useState(false);
    const [retryError, setRetryError] = useState('');

    const handleRetry = async () => {
        setRetrying(true);
        setRetryError('');
        try {
            await startRound({ quizCode: quizId, quiz: baseQuiz, studentId: student.id, nisn: student.nisn, navigate });
        } catch (err) {
            setRetryError(verifyErrorMessage(err));
            setRetrying(false);
        }
    };

    if (!result || !quiz) return (
        <div className="min-h-screen flex justify-center items-center bg-gray-50 p-6">
            <div className="bg-white p-8 rounded-xl text-center max-w-sm w-full border border-gray-200/70"><AlertCircle className="mx-auto text-red-500 mb-4" size={44} /><h2 className="text-xl font-semibold mb-2 text-gray-900"><RevealText>Sesi berakhir</RevealText></h2><p className="text-gray-500 text-sm">Hasil kuis tidak ditemukan.</p></div>
        </div>
    );

    const getFeedbackMessage = () => {
        if (result.score >= 80) return 'Bagus sekali. Pertahankan cara belajarmu.';
        if (result.score >= 70) return 'Kamu sudah mencapai KKM. Baca pembahasan untuk soal yang masih salah.';
        return 'Belum mencapai KKM 70. Baca pembahasan di bawah, lalu tanyakan ke guru bagian yang belum jelas.';
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
            {/* HEADER SERAGAM */}
            <header className="bg-white px-4 sm:px-8 py-3.5 sm:py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-2.5 sm:gap-3">
                    <img src={logo} alt="Logo" className="h-7 sm:h-9 w-auto" />
                    <h1 className="font-semibold text-gray-900 text-sm sm:text-base hidden sm:block">SIT Fithrah Insani</h1>
                </div>
                <div className="font-medium text-gray-400 text-xs sm:text-sm hidden sm:block">Hasil kuis</div>
            </header>

            {/* KONTEN SERAGAM */}
            <main className="flex-1 w-full max-w-4xl mx-auto p-4 sm:p-6 md:p-8">
                <div className="bg-white rounded-xl p-6 sm:p-8 border border-gray-200/70 mb-6 sm:mb-8 max-w-2xl mx-auto">
                    <div>
                        <p className="text-sm text-gray-500 mb-1">{round > 1 ? `Ronde ${round} selesai` : 'Kuis selesai'}</p>
                        <h2 className="text-xl sm:text-2xl font-medium text-gray-900"><RevealText>{result.student_name}</RevealText></h2>

                        <div className="mt-6 flex items-end justify-between gap-4">
                            <div>
                                <p className="text-sm text-gray-500 mb-2">{canRetry ? 'Skor sementara, semua ronde' : 'Skor akhir'}</p>
                                <div className="text-7xl sm:text-8xl font-medium text-gray-900 tabular-nums leading-none">{result.score}</div>
                            </div>
                            <span className={`mb-1 inline-flex items-center gap-1.5 text-sm ${result.score >= 70 ? 'text-[#1b6d39]' : 'text-amber-700'}`}>
                                <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
                                {result.score >= 70 ? 'Tuntas' : 'Belum tuntas'}
                            </span>
                        </div>
                        <div className="relative mt-5 h-2 rounded bg-gray-100" aria-hidden="true">
                            <div className={`h-full rounded ${result.score >= 70 ? 'bg-[#1b6d39]' : 'bg-amber-500'}`} style={{ width: `${Math.max(0, Math.min(100, result.score))}%` }} />
                            <span className="absolute -top-1.5 -bottom-1.5 left-[70%] w-px bg-gray-900" />
                        </div>
                        <div className="mt-2 flex justify-between text-xs text-gray-400 tabular-nums" aria-hidden="true">
                            <span>0</span><span className="ml-[40%] text-gray-600">KKM 70</span><span>100</span>
                        </div>
                        {round > 1 && roundQuestionCount != null && (
                            <p className="text-sm text-gray-500 mt-4">Ronde ini: {roundCorrect} dari {roundQuestionCount} soal benar</p>
                        )}

                        <p className={`mt-6 text-sm text-gray-700 ${remainingAttempts != null ? 'mb-2' : 'mb-6'}`}>{getFeedbackMessage()}</p>
                        {remainingAttempts != null && (
                            <p className="text-sm text-gray-500 mb-6">
                                {remainingAttempts > 0 ? `Sisa kesempatan mengerjakan: ${remainingAttempts} kali` : 'Kesempatan mengerjakan kuis ini sudah habis.'}
                            </p>
                        )}

                        {canRetry && student && baseQuiz && (
                            <div className="mb-6 border border-gray-200 rounded-lg p-4 text-left">
                                <p className="text-sm font-medium text-gray-900 mb-1">Masih ada {remainingWrong} soal yang belum benar.</p>
                                <p className="text-sm text-gray-500 mb-3">Di ronde berikutnya hanya soal-soal itu yang muncul. Kunci jawabannya ditampilkan setelah semua benar atau kesempatan habis.</p>
                                {retryError && <p className="text-xs font-medium text-red-600 mb-2">{retryError}</p>}
                                <button onClick={handleRetry} disabled={retrying} className="w-full bg-[#1b6d39] hover:bg-[#14532b] active:scale-[0.98] transition-[background-color,transform] text-white font-medium h-11 rounded-lg flex justify-center items-center gap-2 text-sm disabled:opacity-50">
                                    {retrying ? <Loader2 className="animate-spin" size={18} /> : <RotateCcw size={18} />} Ulangi {remainingWrong} soal yang belum benar
                                </button>
                            </div>
                        )}
                        {!canRetry && remainingWrong === 0 && round > 1 && (
                            <p className="mb-6 text-sm text-[#1b6d39]">Semua soal kuis ini sudah kamu jawab benar.</p>
                        )}

                        <dl className="grid grid-cols-3 border-t border-gray-100 pt-5">
                            <div>
                                <dt className="text-xs text-gray-500">{round > 1 ? 'Sudah benar' : 'Benar'}</dt>
                                <dd className="mt-1 text-xl font-medium text-gray-900 tabular-nums">{result.correct_answers}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-gray-500">{round > 1 ? 'Belum benar' : 'Salah'}</dt>
                                <dd className="mt-1 text-xl font-medium text-gray-900 tabular-nums">{result.wrong_answers}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-gray-500">Waktu</dt>
                                <dd className="mt-1 text-xl font-medium text-gray-900 tabular-nums">{formatDuration(result.time_spent_seconds)}</dd>
                            </div>
                        </dl>
                    </div>
                </div>

                <div className="w-full">
                    <div className="flex items-center justify-between mb-4 sm:mb-6 px-1">
                        <h3 className="text-base sm:text-lg font-medium text-gray-900"><RevealText>{round > 1 ? 'Pembahasan ronde ' + round : 'Pembahasan soal'}</RevealText></h3>
                        <span className="text-sm text-gray-500 tabular-nums">{quiz.questions?.length} soal</span>
                    </div>
                    
                    <div className="space-y-4 sm:space-y-6">
                        {quiz.questions?.map((q, index) => {
                            const selectedOptionId = studentAnswers?.[q.id];
                            const selectedOption = q.options?.find(o => o.id === selectedOptionId);
                            const correctOption = q.options?.find(o => o.is_correct);
                            const isCorrect = !q.key_hidden && selectedOption?.is_correct === true;

                            return (
                                <div key={q.id} className="bg-white p-5 sm:p-6 rounded-xl border border-gray-200/70">
                                    <div className="flex flex-col gap-2 sm:gap-3 mb-4 sm:mb-5">
                                        <div className="flex">
                                            <div className={`inline-flex items-center gap-1.5 text-xs ${isCorrect ? 'text-[#1b6d39]' : 'text-amber-700'}`}>
                                                <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
                                                {isCorrect ? 'Jawaban benar' : 'Jawaban salah'}
                                            </div>
                                        </div>
                                        <h4 className="text-gray-900 text-base leading-relaxed mt-1">
                                            <span className="text-gray-400 mr-2">{index + 1}.</span> {q.question_text}
                                        </h4>
                                    </div>

                                    <div className="mb-4 sm:mb-5 flex flex-col sm:flex-row gap-2 sm:gap-3">
                                        <div className="flex-1 p-3 sm:p-4 rounded-lg border border-gray-200">
                                            <span className="block text-xs text-gray-500 mb-1">Jawaban kamu</span>
                                            <span className={`text-sm sm:text-base ${isCorrect ? 'text-gray-900' : 'text-gray-500 line-through decoration-amber-500'}`}>{selectedOption ? selectedOption.option_text : 'Tidak dijawab'}</span>
                                        </div>
                                        {!isCorrect && !q.key_hidden && correctOption && (
                                            <div className="flex-1 p-3 sm:p-4 rounded-lg border border-[#1b6d39]/30">
                                                <span className="block text-xs text-gray-500 mb-1">Kunci jawaban</span>
                                                <span className="text-sm sm:text-base text-gray-900">{correctOption.option_text}</span>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {q.key_hidden ? (
                                        <div className="flex items-start gap-2 p-3 sm:p-4 rounded-lg border border-gray-200 text-sm text-gray-600">
                                            <Lock size={16} className="shrink-0 mt-0.5 text-gray-400" />
                                            <span>Belum benar. Soal ini akan muncul lagi di ronde berikutnya, jadi kunci dan pembahasannya belum ditampilkan.</span>
                                        </div>
                                    ) : (
                                    <div className="w-full">
                                        <div className="border-l-2 border-[#1b6d39] pl-4 text-sm sm:text-base text-gray-700 leading-relaxed">
                                            <div className="text-xs text-gray-500 mb-1">Penjelasan</div>
                                            <p>{q.explanation || 'Tidak ada penjelasan khusus.'}</p>
                                        </div>
                                    </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </main>
        </div>
    );
}