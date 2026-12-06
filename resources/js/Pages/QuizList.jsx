import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import AdminLayout from '../Layouts/AdminLayout';
import { Trash2, Power, Search, Clock, Users, UserRound, PlayCircle, Plus, CalendarDays } from 'lucide-react';
import QuizTypeBadge from '../Components/QuizTypeBadge';
import { RevealText } from '../motion';

// Tanggal dibuat dalam zona waktu perangkat, contoh "6 Des 2026" (tooltip: "6 Des 2026, 10.15")
const formatDate = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const formatDateTime = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Quizzes() {
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [tab, setTab] = useState('umum');

    const umumQuizzes = quizzes.filter(q => !q.target_student_id);
    const personalQuizzes = quizzes.filter(q => q.target_student_id);
    const shownQuizzes = tab === 'umum' ? umumQuizzes : personalQuizzes;
    const tabs = [
        { key: 'umum', label: 'Kuis Umum', hint: 'Untuk satu kelas', count: umumQuizzes.length },
        { key: 'personal', label: 'Kuis Personal', hint: 'Untuk satu siswa (remedial)', count: personalQuizzes.length },
    ];

    const fetchQuizzes = async () => {
        try {
            const response = await axios.get(`/api/quizzes?search=${search}`);
            setQuizzes(response.data);
        } catch (error) {
            console.error("Gagal mengambil data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchQuizzes();
        }, 500);
        return () => clearTimeout(delayDebounceFn);
    }, [search]);

    const toggleStatus = async (id, currentStatus) => {
        const action = currentStatus === 'active' ? 'menutup' : 'mengaktifkan kembali';
        if (!confirm(`Yakin ingin ${action} kuis ini?`)) return;
        
        try {
            await axios.put(`/api/quizzes/${id}/status`);
            fetchQuizzes();
        } catch (error) {
            alert("Gagal merubah status kuis.");
        }
    };

    const deleteQuiz = async (id) => {
        if (!confirm('Hapus kuis ini secara permanen? Semua soal dan nilai siswa pada kuis ini ikut terhapus.')) return;
        
        try {
            await axios.delete(`/api/quizzes/${id}`);
            fetchQuizzes();
        } catch (error) {
            alert("Gagal menghapus kuis.");
        }
    };

    return (
        <AdminLayout>
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-2"><RevealText>Bank soal</RevealText></h1>
                    <p className="text-sm text-gray-500">Semua kuis kelas dan kuis personal, dengan kode untuk siswa.</p>
                </div>
                <div className="flex w-full md:w-auto gap-3">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Cari kuis" 
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 text-sm outline-none"
                        />
                    </div>
                    <Link to="/generate" className="bg-[#1b6d39] text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-[#14532b] transition-colors shrink-0 text-sm">
                        <Plus size={16} /> Buat quiz
                    </Link>
                </div>
            </div>

            <div className="flex gap-2 mb-6 border-b border-gray-200 overflow-x-auto overflow-y-hidden">
                {tabs.map(t => (
                    <button
                        key={t.key}
                        onClick={() => setTab(t.key)}
                        className={`px-4 py-2.5 -mb-px border-b-2 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${tab === t.key ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
                    >
                                                {t.label}
                        <span className="text-xs text-gray-400 tabular-nums">{t.count}</span>
                        <span className="hidden sm:inline text-xs text-gray-400">· {t.hint}</span>
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="flex justify-center items-center h-40">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1b6d39]"></div>
                </div>
            ) : shownQuizzes.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200/70 p-10 text-center">
                                        <h3 className="text-base font-medium text-gray-900 mb-1"><RevealText>{tab === 'umum' ? 'Belum ada kuis umum' : 'Belum ada kuis personal'}</RevealText></h3>
                    <p className="text-gray-500 text-sm">
                        {search ? 'Tidak ada kuis yang cocok dengan pencarian.' : tab === 'umum' ? 'Kuis untuk satu kelas akan muncul di sini.' : 'Kuis remedial untuk satu siswa akan muncul di sini.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {shownQuizzes.map((quiz) => (
                        <div key={quiz.id} className="bg-white rounded-xl border border-gray-200/70  transition-colors flex flex-col overflow-hidden">
                            <div className="p-5 flex-1">
                                <div className="flex justify-between items-start mb-3 gap-2">
                                    <div className="flex flex-wrap gap-1.5">
                                        <QuizTypeBadge quiz={quiz} />
                                        <span className="text-xs text-gray-500 self-center">
                                            {quiz.subject?.name || 'Umum'}
                                        </span>
                                    </div>
                                    <span className={`inline-flex items-center gap-1.5 text-xs shrink-0 ${
                                        !quiz.approved_at ? 'text-blue-700' : quiz.status === 'active' ? 'text-[#1b6d39]' : 'text-gray-500'
                                    }`}>
                                        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                                        {!quiz.approved_at ? 'Menunggu persetujuan' : quiz.status === 'active' ? 'Aktif' : quiz.status === 'draft' ? 'Draf' : 'Selesai'}
                                    </span>
                                </div>
                                <h3 className="font-medium text-gray-900 text-base mb-1 leading-snug"><RevealText>{quiz.title}</RevealText></h3>
                                <p className="text-sm text-gray-500 mb-4 line-clamp-2">{quiz.description || 'Tidak ada deskripsi'}</p>
                                
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mb-4">
                                    <div className="flex items-center gap-1.5"><Users size={14} className="text-gray-400"/> {quiz.target_student ? `Personal: ${quiz.target_student.name}` : (quiz.student_class?.name || '-')}</div>
                                    <div className="flex items-center gap-1.5"><Clock size={14} className="text-gray-400"/> {quiz.time_limit_minutes} Menit</div>
                                    {quiz.created_at && (
                                        <div className="flex items-center gap-1.5" title={`Dibuat ${formatDateTime(quiz.created_at)}`}>
                                            <CalendarDays size={14} className="text-gray-400"/> Dibuat {formatDate(quiz.created_at)}
                                        </div>
                                    )}
                                </div>
                                
                                <div className="flex justify-between items-center pt-3 border-t border-dashed border-gray-200">
                                    <span className="text-xs text-gray-500">Kode kuis</span>
                                    <span className="font-mono text-sm text-gray-900 tracking-widest">{quiz.share_code}</span>
                                </div>
                            </div>
                            
                            <div className={`grid ${quiz.can_manage ? 'grid-cols-3' : 'grid-cols-1'} border-t border-gray-100 divide-x divide-gray-100`}>
                                <Link to={`/quiz/${quiz.id}`} className="flex items-center justify-center h-11 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors">
                                    Detail
                                </Link>
                                {quiz.can_manage && (
                                    <>
                                        <button onClick={() => toggleStatus(quiz.id, quiz.status)} disabled={!quiz.approved_at} title={!quiz.approved_at ? 'Menunggu persetujuan guru' : ''} className="flex items-center justify-center h-11 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                                            {quiz.status === 'active' ? 'Tutup' : 'Buka'}
                                        </button>
                                        <button onClick={() => deleteQuiz(quiz.id)} className="flex items-center justify-center h-11 text-sm text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors">
                                            Hapus
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </AdminLayout>
    );
}