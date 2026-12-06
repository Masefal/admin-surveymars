import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Loader2, CheckCircle2, ChevronRight, ChevronLeft, Clock, User } from 'lucide-react';
import logo from '../logo';

export default function StudentQuiz() {
    const { quizId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    
    const [quiz, setQuiz] = useState(location.state?.quiz || null);
    const studentId = location.state?.studentId || null;
    const studentName = location.state?.studentName || '';
    const nisn = location.state?.nisn || '';
    const attemptToken = location.state?.attemptToken || null;
    const round = location.state?.round || 1;
    const totalQuestions = location.state?.totalQuestions || quiz?.questions?.length || 0;

    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!studentId || !quiz) {
            navigate(`/q/${quizId}`);
            return;
        }
        if (quiz.time_limit_minutes > 0) setTimeRemaining(quiz.time_limit_minutes * 60);
    }, [studentId, quiz, navigate, quizId]);

    useEffect(() => {
        if (timeRemaining > 0) {
            const timer = setInterval(() => {
                setTimeRemaining(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        handleSubmit();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [timeRemaining]);

    const handleOptionSelect = (optionId) => setAnswers({ ...answers, [quiz.questions[currentQuestionIndex].id]: optionId });

    const handleSubmit = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);

        // Skor dihitung di server; browser hanya mengirim pilihan jawaban
        const timeSpent = (quiz.time_limit_minutes * 60) - timeRemaining;
        const payload = {
            student_id: studentId,
            nisn,
            attempt_token: attemptToken,
            time_spent_seconds: timeSpent > 0 ? timeSpent : 0,
            answers: quiz.questions.map(q => ({ question_id: q.id, option_id: answers[q.id] || null }))
        };

        try {
            const response = await axios.post(`/api/student/quiz/${quizId}/submit`, payload);
            navigate(`/q/${quizId}/result`, {
                state: {
                    result: response.data.result,
                    quiz: response.data.review,
                    studentAnswers: answers,
                    remainingAttempts: response.data.remaining_attempts,
                    round: response.data.round,
                    roundQuestionCount: response.data.round_question_count,
                    roundCorrect: response.data.round_correct,
                    totalQuestions: response.data.total_questions,
                    remainingWrong: response.data.remaining_wrong,
                    canRetry: response.data.can_retry,
                    // Untuk tombol "ulangi soal yang salah" tanpa mengetik NIS lagi
                    student: { id: studentId, nisn },
                    baseQuiz: quiz,
                },
            });
        } catch (error) {
            const errors = error.response?.data?.errors;
            alert((errors && Object.values(errors).flat()[0]) || error.response?.data?.error || 'Gagal mengirimkan kuis.');
            setIsSubmitting(false);
        }
    };

    if (!quiz || !studentId) return null;
    const currentQuestion = quiz.questions[currentQuestionIndex];
    
    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
            {/* HEADER SERAGAM */}
            <header className="bg-white px-4 sm:px-8 py-3.5 sm:py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-2.5 sm:gap-3">
                    <img src={logo} alt="Logo" className="h-7 sm:h-9 w-auto" />
                    <h1 className="font-semibold text-gray-900 text-sm sm:text-base hidden sm:block">SIT Fithrah Insani</h1>
                </div>
                {quiz.time_limit_minutes > 0 && (
                    <div className={`flex items-center gap-1.5 font-mono tabular-nums px-3 h-9 rounded-lg border text-sm shrink-0 ${timeRemaining <= 60 ? 'border-amber-300 text-amber-700 bg-amber-50' : 'border-gray-200 text-gray-900'}`}>
                        <Clock size={14} className="text-gray-400" /> {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                    </div>
                )}
            </header>

            {/* KONTEN SERAGAM */}
            <main className="flex-1 w-full max-w-4xl mx-auto p-4 sm:p-6 md:p-8 flex flex-col justify-center">
                <div className="mb-4 sm:mb-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="font-medium text-gray-900 text-sm sm:text-base truncate">{quiz.title}</h2>
                        <div className="text-sm text-gray-500 mt-0.5">{studentName}</div>
                        {round > 1 && (
                            <div className="mt-1 text-sm text-gray-500">
                                Ronde {round}: {quiz.questions.length} dari {totalQuestions} soal yang belum benar
                            </div>
                        )}
                    </div>
                    <div className="text-sm text-gray-500 shrink-0 tabular-nums pt-0.5">
                        Soal <span className="text-gray-900 font-medium">{currentQuestionIndex + 1}</span> dari {quiz.questions.length}
                    </div>
                  </div>
                  <div className="mt-3 flex gap-1" aria-hidden="true">
                      {quiz.questions.map((q, i) => (
                          <span key={q.id} className={`h-1 flex-1 rounded-full ${i === currentQuestionIndex ? 'bg-gray-900' : answers[q.id] ? 'bg-[#1b6d39]' : 'bg-gray-200'}`} />
                      ))}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 sm:p-8 border border-gray-200/70 mb-6">
                    <h3 className="text-lg sm:text-xl text-gray-900 mb-6 leading-relaxed">
                        {currentQuestion.question_text}
                    </h3>
                    <div className="space-y-2.5">
                        {currentQuestion.options.map((option, i) => (
                            <button
                                key={option.id} onClick={() => handleOptionSelect(option.id)}
                                className={`w-full text-left p-3.5 sm:p-4 rounded-lg border flex items-center gap-3 transition-colors active:scale-[0.99] ${answers[currentQuestion.id] === option.id ? 'border-[#1b6d39] bg-green-50/60 ring-1 ring-[#1b6d39]' : 'border-gray-200 hover:bg-gray-50'}`}
                            >
                                <span className={`h-7 w-7 shrink-0 rounded-md border text-xs font-mono flex items-center justify-center ${answers[currentQuestion.id] === option.id ? 'border-[#1b6d39] bg-[#1b6d39] text-white' : 'border-gray-300 text-gray-500'}`}>{'ABCDEF'[i]}</span>
                                <span className="text-base text-gray-900">{option.option_text}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 sm:gap-0">
                    <button
                        onClick={() => setCurrentQuestionIndex(prev => prev - 1)} disabled={currentQuestionIndex === 0}
                        className="w-full sm:w-auto bg-white border border-gray-200 text-gray-700 font-medium px-5 h-12 rounded-lg flex justify-center items-center gap-2 disabled:opacity-30 transition-colors hover:bg-gray-50 text-base"
                    >
                        <ChevronLeft size={18} /> Sebelumnya
                    </button>

                    {currentQuestionIndex === quiz.questions.length - 1 ? (
                        <button
                            onClick={handleSubmit} disabled={isSubmitting || Object.keys(answers).length < quiz.questions.length}
                            className="w-full sm:w-auto bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium px-6 h-12 rounded-lg disabled:opacity-50 flex justify-center items-center gap-2 transition-colors text-base"
                        >
                            {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'Kumpulkan jawaban'}
                        </button>
                    ) : (
                        <button
                            onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                            className="w-full sm:w-auto bg-gray-900 hover:bg-gray-800 text-white font-medium px-6 h-12 rounded-lg flex justify-center items-center gap-2 transition-colors text-base"
                        >
                            Selanjutnya <ChevronRight size={18} />
                        </button>
                    )}
                </div>
            </main>
        </div>
    );
}