import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import AdminLayout from '../Layouts/AdminLayout';
import { Search, Plus, ChevronRight } from 'lucide-react';
import { RevealText } from '../motion';
import { QUIZ_STATUS, quizStatusKey, toggleLabel, toggleHint } from '../quizStatus';
import { quizClassLabel } from '../format';

// Tanggal dibuat dalam zona waktu perangkat, contoh "6 Des 2026" (tooltip: "6 Des 2026, 10.15")
const formatDate = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const formatDateTime = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const STATUS = QUIZ_STATUS;
const statusKey = quizStatusKey;
const PAGE_SIZE = 20;

export default function Quizzes() {
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [tab, setTab] = useState('umum');
    const [statusFilter, setStatusFilter] = useState('berjalan');
    const [subjectFilter, setSubjectFilter] = useState('');
    const [limit, setLimit] = useState(PAGE_SIZE);

    const umumQuizzes = quizzes.filter(q => !q.target_student_id);
    const personalQuizzes = quizzes.filter(q => q.target_student_id);
    const typeQuizzes = (tab === 'umum' ? umumQuizzes : personalQuizzes)
        .filter(q => !subjectFilter || String(q.subject_id) === subjectFilter);
    const tabs = [
        { key: 'umum', label: 'Kuis kelas', hint: 'Dikerjakan semua siswa di satu kelas, misalnya daily test atau latihan PSAS.', count: umumQuizzes.length },
        { key: 'personal', label: 'Kuis personal', hint: 'Hanya untuk satu siswa: remedial dari guru atau latihan buatan orang tua. Siswa lain tidak bisa membukanya.', count: personalQuizzes.length },
    ];
    const statusTabs = [
        { key: 'berjalan', label: 'Belum ditutup', count: typeQuizzes.filter(q => statusKey(q) !== 'ditutup').length },
        { key: 'ditutup', label: 'Ditutup', count: typeQuizzes.filter(q => statusKey(q) === 'ditutup').length },
        { key: 'semua', label: 'Semua', count: typeQuizzes.length },
    ];
    const shownQuizzes = typeQuizzes
        .filter(q => statusFilter === 'semua' || (statusFilter === 'ditutup') === (statusKey(q) === 'ditutup'))
        .sort((a, b) => (STATUS[statusKey(a)].order - STATUS[statusKey(b)].order) || (new Date(b.created_at) - new Date(a.created_at)));
    const subjects = [...new Map(quizzes.filter(q => q.subject).map(q => [String(q.subject_id), q.subject.name])).entries()]
        .sort((a, b) => a[1].localeCompare(b[1]));

    useEffect(() => { setLimit(PAGE_SIZE); }, [tab, statusFilter, subjectFilter, search]);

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
        const message = currentStatus === 'active'
            ? 'Tutup kuis ini? Siswa tidak bisa mengerjakan lagi. Nilai yang sudah masuk tetap tersimpan.'
            : 'Buka kuis ini? Siswa bisa mulai mengerjakan lewat tautan atau kode.';
        if (!confirm(message)) return;
        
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
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-6">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-1"><RevealText>Bank soal</RevealText></h1>
                    <p className="text-sm text-gray-500">Semua kuis yang pernah dibuat, beserta kode untuk siswa.</p>
                </div>
                <Link to="/generate" className="bg-[#1b6d39] text-white px-4 h-10 rounded-lg font-medium flex items-center gap-2 hover:bg-[#14532b] transition-colors shrink-0 text-sm">
                    <Plus size={16} /> Buat quiz
                </Link>
            </div>

            <div className="flex gap-2 mb-4 border-b border-gray-200 overflow-x-auto overflow-y-hidden">
                {tabs.map(t => (
                    <button
                        key={t.key}
                        onClick={() => setTab(t.key)}
                        className={`px-4 py-2.5 -mb-px border-b-2 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${tab === t.key ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
                    >
                        {t.label}
                        <span className="text-xs text-gray-400 tabular-nums">{t.count}</span>
                    </button>
                ))}
            </div>

            <p className="text-sm text-gray-500 mb-4">{tabs.find(t => t.key === tab).hint}</p>

            <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-3">
                <div className="inline-flex p-1 rounded-lg bg-gray-100 self-start" role="tablist" aria-label="Status kuis">
                    {statusTabs.map(t => (
                        <button
                            key={t.key}
                            role="tab"
                            aria-selected={statusFilter === t.key}
                            onClick={() => setStatusFilter(t.key)}
                            className={`px-3 h-8 rounded-md text-sm flex items-center gap-1.5 transition-colors ${statusFilter === t.key ? 'bg-white text-gray-900 font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)]' : 'text-gray-500 hover:text-gray-800'}`}
                        >
                            {t.label} <span className="text-xs text-gray-400 tabular-nums">{t.count}</span>
                        </button>
                    ))}
                </div>
                <div className="flex gap-2 lg:ml-auto">
                    <select
                        value={subjectFilter}
                        onChange={(e) => setSubjectFilter(e.target.value)}
                        aria-label="Filter mata pelajaran"
                        className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15"
                    >
                        <option value="">Semua mapel</option>
                        {subjects.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                    <div className="relative flex-1 lg:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            type="search"
                            placeholder="Cari judul kuis"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-3 h-10 rounded-lg border border-gray-200 bg-white text-sm outline-none focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15"
                        />
                    </div>
                </div>
            </div>

            <details className="mb-4 group">
                <summary className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 cursor-pointer select-none list-none">
                    Arti status kuis <span className="transition-transform group-open:rotate-90">›</span>
                </summary>
                <dl className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2 text-xs bg-white border border-gray-200/70 rounded-lg p-3">
                    {Object.values(STATUS).map(st => (
                        <div key={st.label} className="flex gap-2">
                            <dt className={`inline-flex items-center gap-1.5 shrink-0 w-40 ${st.color}`}><span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{st.label}</dt>
                            <dd className="text-gray-500">{st.hint}</dd>
                        </div>
                    ))}
                </dl>
            </details>

            {loading ? (
                <div className="flex justify-center items-center h-40">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1b6d39]"></div>
                </div>
            ) : shownQuizzes.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200/70 p-10 text-center">
                    <h3 className="text-base font-medium text-gray-900 mb-1">
                        {statusFilter === 'ditutup' ? 'Belum ada kuis yang ditutup' : statusFilter === 'berjalan' ? 'Tidak ada kuis yang belum ditutup' : 'Belum ada kuis'}
                    </h3>
                    <p className="text-gray-500 text-sm">
                        {search || subjectFilter ? 'Tidak ada kuis yang cocok dengan pencarian atau filter mapel.' : tab === 'umum' ? 'Kuis untuk satu kelas akan muncul di sini.' : 'Kuis untuk satu siswa akan muncul di sini.'}
                    </p>
                </div>
            ) : (
                <div className="bg-white rounded-xl border border-gray-200/70">
                    <div className="hidden md:grid grid-cols-[minmax(0,1fr)_170px_90px_90px_150px] gap-4 px-5 py-2.5 border-b border-gray-100 text-xs text-gray-500">
                        <span>Kuis</span><span>Status</span><span>Kode</span><span className="text-right">Pengerjaan</span><span className="text-right">Aksi</span>
                    </div>
                    <ul className="divide-y divide-gray-100">
                        {shownQuizzes.slice(0, limit).map((quiz) => {
                            const st = STATUS[statusKey(quiz)];
                            return (
                                <li key={quiz.id} className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_170px_90px_90px_150px] gap-x-4 gap-y-2 items-center px-5 py-3.5 hover:bg-gray-50/70 transition-colors">
                                    <Link to={`/quiz/${quiz.id}`} className="min-w-0 group">
                                        <div className={`text-sm font-medium truncate group-hover:underline ${statusKey(quiz) === 'ditutup' ? 'text-gray-500' : 'text-gray-900'}`}>{quiz.title}</div>
                                        <div className="mt-0.5 text-xs text-gray-500 truncate" title={quiz.created_at ? `Dibuat ${formatDateTime(quiz.created_at)}` : undefined}>
                                            {quiz.subject?.name || 'Tanpa mapel'} · {quiz.target_student ? quiz.target_student.name : quizClassLabel(quiz)}
                                            {quiz.created_at && <> · {formatDate(quiz.created_at)}</>}
                                        </div>
                                    </Link>
                                    <span title={st.hint} className={`inline-flex items-center gap-1.5 text-xs justify-self-end md:justify-self-start ${st.color}`}>
                                        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{st.label}
                                    </span>
                                    <span className="hidden md:block font-mono text-sm text-gray-700 tracking-wider">{quiz.share_code}</span>
                                    <span className="hidden md:block text-right text-sm text-gray-700 tabular-nums">{quiz.student_results_count || 0}</span>
                                    <div className="col-span-2 md:col-span-1 flex items-center justify-between md:justify-end gap-1">
                                        <span className="md:hidden font-mono text-xs text-gray-500 tracking-wider">{quiz.share_code} · {quiz.student_results_count || 0} pengerjaan</span>
                                        <div className="flex items-center gap-1">
                                            {quiz.can_manage && quiz.approved_at && (
                                                <button onClick={() => toggleStatus(quiz.id, quiz.status)} title={toggleHint(quiz)} className="px-2.5 h-8 rounded-md text-xs text-gray-700 hover:bg-gray-100 transition-colors">
                                                    {toggleLabel(quiz)}
                                                </button>
                                            )}
                                            {quiz.can_manage && (
                                                <button onClick={() => deleteQuiz(quiz.id)} className="px-2.5 h-8 rounded-md text-xs text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors">
                                                    Hapus
                                                </button>
                                            )}
                                            <Link to={`/quiz/${quiz.id}`} aria-label={`Detail ${quiz.title}`} className="h-8 w-8 rounded-md flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
                                                <ChevronRight size={16} />
                                            </Link>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                    {shownQuizzes.length > limit && (
                        <div className="border-t border-gray-100 p-3 text-center">
                            <button onClick={() => setLimit(l => l + PAGE_SIZE)} className="text-sm text-gray-700 hover:text-gray-900 px-3 h-8 rounded-md hover:bg-gray-100 transition-colors">
                                Tampilkan {Math.min(PAGE_SIZE, shownQuizzes.length - limit)} lagi <span className="text-gray-400 tabular-nums">dari {shownQuizzes.length - limit}</span>
                            </button>
                        </div>
                    )}
                </div>
            )}
        </AdminLayout>
    );
}
