import React, { useState, useEffect } from 'react';
import { formatDuration, quizClassLabel } from '../format';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import AdminLayout from '../Layouts/AdminLayout';
import { ArrowLeft, Users, Clock, Trophy, ChevronDown, ChevronUp, CheckCircle2, XCircle, Send, BarChart3, Target, AlertTriangle, ListChecks, Edit, Trash2, Plus, X, RotateCcw, UserRound } from 'lucide-react';
import { ATTEMPT_OPTIONS, attemptLabel } from '../attempts';
import { RevealText } from '../motion';

export default function QuizDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expandedRow, setExpandedRow] = useState(null);
    const [activeTab, setActiveTab] = useState('analitik');
    const [remedialMenuOpen, setRemedialMenuOpen] = useState(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formMode, setFormMode] = useState('add');
    const [formData, setFormData] = useState({
        id: null,
        question_text: '',
        options: [
            { option_text: '', is_correct: true },
            { option_text: '', is_correct: false },
            { option_text: '', is_correct: false },
            { option_text: '', is_correct: false }
        ]
    });

    const [materials, setMaterials] = useState([]);

    const fetchDetail = () => {
        axios.get(`/api/quizzes/${id}`)
            .then(response => { setQuiz(response.data); setLoading(false); })
            .catch(() => setLoading(false));
    };

    // Materi mapel kuis ini, untuk memilih materi saat menambah/mengubah soal manual
    useEffect(() => {
        if (!quiz?.subject_id) return;
        axios.get('/api/master-data')
            .then(res => setMaterials((res.data.materials || []).filter(m => m.subject_id === quiz.subject_id)))
            .catch(() => setMaterials([]));
    }, [quiz?.subject_id]);

    // Materi yang paling banyak dipakai di kuis ini menjadi pilihan awal soal baru
    const defaultMaterialId = () => {
        const counts = {};
        (quiz?.questions || []).forEach(q => { if (q.material_id) counts[q.material_id] = (counts[q.material_id] || 0) + 1; });
        const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
        return top ? parseInt(top[0]) : (materials.length === 1 ? materials[0].id : '');
    };

    useEffect(() => {
        fetchDetail();
    }, [id]);

    const toggleStatus = async () => {
        try {
            const res = await axios.put(`/api/quizzes/${id}/status`);
            setQuiz(prev => ({ ...prev, status: res.data.quiz.status }));
        } catch (error) {
            alert('Gagal mengubah status kuis.');
        }
    };

    const isGuru = JSON.parse(localStorage.getItem('user') || '{}')?.role === 'guru';
    const [approving, setApproving] = useState(false);

    const approveQuiz = async () => {
        if (!window.confirm('Setujui kuis ini? Pastikan Anda sudah memeriksa semua soal di tab Daftar Soal.')) return;
        setApproving(true);
        try {
            const res = await axios.post(`/api/quizzes/${id}/approve`);
            setQuiz(prev => ({ ...prev, ...res.data.quiz }));
        } catch (error) {
            alert(error.response?.data?.message || 'Gagal menyetujui kuis.');
        } finally {
            setApproving(false);
        }
    };

    const toggleRow = (idx) => setExpandedRow(expandedRow === idx ? null : idx);

    const updateAttempts = async (value) => {
        try {
            await axios.put(`/api/quizzes/${id}/settings`, { max_attempts: value ? parseInt(value) : null });
            setQuiz(prev => ({ ...prev, max_attempts: value ? parseInt(value) : null }));
        } catch (error) {
            alert('Gagal menyimpan kesempatan mengerjakan.');
        }
    };

    // Data lama tersimpan sebagai string JSON, data baru sudah berupa array
    const parseAnswers = (data) => {
        if (Array.isArray(data)) return data;
        try { return JSON.parse(data) || []; } catch { return []; }
    };

    const handleDeleteQuestion = async (questionId) => {
        if (!confirm('Yakin ingin menghapus soal ini?')) return;
        try {
            await axios.delete(`/api/questions/${questionId}`);
            fetchDetail();
        } catch (error) {
            alert('Gagal menghapus soal.');
        }
    };

    const openAddModal = () => {
        setFormMode('add');
        setFormData({
            id: null,
            material_id: defaultMaterialId(),
            question_text: '',
            options: [
                { option_text: '', is_correct: true },
                { option_text: '', is_correct: false },
                { option_text: '', is_correct: false },
                { option_text: '', is_correct: false }
            ]
        });
        setIsModalOpen(true);
    };

    const openEditModal = (question) => {
        setFormMode('edit');
        setFormData({
            id: question.id,
            material_id: question.material_id || '',
            question_text: question.question_text,
            options: question.options.map(opt => ({ option_text: opt.option_text, is_correct: opt.is_correct }))
        });
        setIsModalOpen(true);
    };

    const handleOptionChange = (index, value) => {
        const newOptions = [...formData.options];
        newOptions[index].option_text = value;
        setFormData({ ...formData, options: newOptions });
    };

    const setCorrectOption = (index) => {
        const newOptions = formData.options.map((opt, i) => ({
            ...opt,
            is_correct: i === index
        }));
        setFormData({ ...formData, options: newOptions });
    };

    const saveQuestion = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        const payload = { ...formData, material_id: formData.material_id ? parseInt(formData.material_id) : null };
        try {
            if (formMode === 'add') {
                await axios.post(`/api/quizzes/${id}/questions`, payload);
            } else {
                await axios.put(`/api/questions/${formData.id}`, payload);
            }
            setIsModalOpen(false);
            fetchDetail();
        } catch (error) {
            const errors = error.response?.data?.errors;
            alert(errors ? Object.values(errors).flat()[0] : 'Gagal menyimpan soal.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <AdminLayout><div className="p-10 text-center text-gray-500 font-medium flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1b6d39]"></div></div></AdminLayout>;
    if (!quiz) return <AdminLayout><div className="p-10 text-center text-gray-500 font-medium">Kuis tidak ditemukan.</div></AdminLayout>;

    const results = quiz.student_results || [];
    
    // PERBAIKAN GRAFIK: Hanya ambil nilai terakhir untuk setiap siswa unik
    const uniqueStudentsMap = new Map();
    results.forEach(r => {
        const key = r.student_id || r.student_name;
        if (!uniqueStudentsMap.has(key)) {
            uniqueStudentsMap.set(key, r);
        }
    });
    const latestUniqueResults = Array.from(uniqueStudentsMap.values());

    const averageScore = latestUniqueResults.length > 0 ? Math.round(latestUniqueResults.reduce((acc, curr) => acc + curr.score, 0) / latestUniqueResults.length) : 0;
    // Siswa perlu remedial bila nilai kuis < 70 ATAU ada materi mapel ini yang masih lemah.
    // Nilai akhir bisa 100 setelah ronde ulang, tetapi materi tetap dinilai dari percobaan pertama.
    const weakByStudent = quiz.weak_materials_by_student || {};
    const strugglingStudents = latestUniqueResults.filter(r => r.score < 70 || (r.student_id && weakByStudent[r.student_id]?.length));
    // Hasil lama tanpa student_id tidak bisa dijadikan target kuis personal
    const remedialCandidates = strugglingStudents.filter(r => r.student_id);

    const startRemedial = (r) => navigate('/generate', {
        state: {
            remedial: {
                title: quiz.title,
                classId: quiz.student_class_id,
                className: quiz.student_class?.name,
                subjectId: quiz.subject_id,
                subjectName: quiz.subject?.name,
                student: { student_id: r.student_id, student_name: r.student_name, score: r.score }
            }
        }
    });
    const questions = quiz.questions || [];

    return (
        <AdminLayout>
            <div className="mb-4 sm:mb-6 flex items-center gap-3 sm:gap-4">
                <Link to="/quizzes" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"><ArrowLeft size={16} /> Bank soal</Link>
            </div>

            {!quiz.approved_at && (
                <div role="status" className="mb-4 sm:mb-6 bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2 text-sm text-blue-900">
                        <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                        {isGuru ? (
                            <span>
                                <strong>Kuis buatan orang tua{quiz.creator?.name ? ` (${quiz.creator.name})` : ''} menunggu persetujuan Anda.</strong>{' '}
                                Periksa tab <strong>Daftar Soal</strong>: kunci jawaban, materi, dan kesesuaian dengan kisi-kisi. Setelah disetujui, kuis langsung bisa dikerjakan siswa.
                            </span>
                        ) : (
                            <span>
                                <strong>Menunggu persetujuan guru.</strong>{' '}
                                Soal buatan AI ditinjau guru dulu supaya tidak ada yang keliru. Anak bisa mengerjakan setelah guru menyetujui.
                            </span>
                        )}
                    </div>
                    {isGuru && (
                        <button onClick={approveQuiz} disabled={approving} className="shrink-0 bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium text-sm px-4 py-2 rounded-lg disabled:opacity-50">
                            {approving ? 'Menyetujui…' : 'Setujui dan buka kuis'}
                        </button>
                    )}
                </div>
            )}

            {quiz.approved_at && quiz.status !== 'active' && (
                <div role="status" className="mb-4 sm:mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2 text-sm text-amber-800">
                        <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                        <span>
                            <strong>{quiz.status === 'draft' ? 'Kuis belum dibuka.' : 'Kuis sudah ditutup.'}</strong>{' '}
                            {quiz.status === 'draft' ? 'Siswa belum bisa mengerjakan.' : 'Siswa tidak bisa mengerjakan lagi, nilai yang sudah masuk tetap tersimpan.'} {quiz.status === 'draft' && quiz.can_manage ? 'Tinjau daftar soal dulu, lalu buka kuis sebelum tautannya dibagikan.' : ''}
                        </span>
                    </div>
                    {quiz.can_manage && (
                        <button onClick={toggleStatus} className="shrink-0 bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium text-sm px-4 py-2 rounded-lg">
                            Buka kuis
                        </button>
                    )}
                </div>
            )}

            <div className="bg-white border border-gray-200/70 rounded-xl p-5 sm:p-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center relative gap-4 sm:gap-6">
                <div className="relative z-10">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs mb-3 ${quiz.target_student_id ? 'border-blue-200 text-blue-700' : 'border-gray-200 text-gray-600'}`}>
                        {quiz.target_student_id ? 'Kuis personal' : 'Kuis kelas'}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-1.5"><RevealText>{quiz.title}</RevealText></h1>
                    <p className="text-gray-600 text-sm">
                        {quiz.subject?.name} · {quizClassLabel(quiz)}
                    </p>
                    <p className="text-gray-500 text-sm mt-1">
                        {quiz.target_student_id
                            ? <>Hanya untuk <strong>{quiz.target_student?.name}</strong>. Siswa lain tidak bisa mengerjakan kuis ini.</>
                            : <>Untuk semua siswa {quizClassLabel(quiz)}.</>}
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
                        Kesempatan per siswa
                        {quiz.can_manage ? (
                            <select
                                value={quiz.max_attempts ?? ''}
                                onChange={(e) => updateAttempts(e.target.value)}
                                className="bg-white border border-gray-200 rounded-md px-2 h-8 text-sm text-gray-900 outline-none focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15"
                            >
                                {ATTEMPT_OPTIONS.map(o => <option key={o.value} value={o.value} className="text-gray-900">{o.label}</option>)}
                            </select>
                        ) : (
                            <span className="text-gray-900">{attemptLabel(quiz.max_attempts)}</span>
                        )}
                    </div>
                </div>
                
                <div className="relative z-10 flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto justify-between md:justify-end border-t border-gray-100 pt-4 md:border-0 md:pt-0">
                    {/* PERBAIKAN TOMBOL: Hanya muncul jika ada siswa yang remedial */}
                    {remedialCandidates.length > 0 && (
                        <div className="relative w-full sm:w-auto">
                            <button
                                onClick={() => remedialCandidates.length === 1 ? startRemedial(remedialCandidates[0]) : setRemedialMenuOpen(!remedialMenuOpen)}
                                className="w-full sm:w-auto bg-white border border-gray-200 hover:bg-gray-50 transition-colors text-gray-900 px-4 h-10 rounded-lg font-medium flex items-center justify-center gap-2 shrink-0 text-sm"
                            >
                                Buat remedial
                                {remedialCandidates.length > 1 && <ChevronDown size={16} />}
                            </button>
                            {remedialMenuOpen && (
                                <div className="absolute right-0 mt-2 w-full sm:w-64 bg-white rounded-xl border border-gray-200/70 py-2 z-20 text-gray-800">
                                    <p className="px-4 pb-2 text-xs font-medium text-gray-400">Pilih siswa</p>
                                    {remedialCandidates.map(r => (
                                        <button
                                            key={r.student_id}
                                            onClick={() => startRemedial(r)}
                                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                                        >
                                            <span className="flex justify-between gap-2">{r.student_name} <span className="text-amber-700 tabular-nums">{r.score}</span></span>
                                            {weakByStudent[r.student_id]?.length > 0 && (
                                                <span className="block text-xs text-gray-500">
                                                    Lemah: {weakByStudent[r.student_id].map(m => `${m.material} ${m.percent}%`).join(', ')}
                                                </span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    {quiz.approved_at && <button
                        onClick={() => navigate('/dibagikan', { state: { quiz: quiz } })}
                        className="w-full sm:w-auto bg-[#1b6d39] hover:bg-[#14532b] transition-colors text-white px-4 h-10 rounded-lg font-medium flex items-center justify-center gap-2 shrink-0 text-sm"
                    >
                        <Send size={16} /> Bagikan
                    </button>}
                </div>
            </div>

            <div className="flex gap-2 mb-6 border-b border-gray-200 pb-px overflow-x-auto">
                <button 
                    onClick={() => setActiveTab('analitik')} 
                    className={`px-4 py-2.5 -mb-px font-medium text-sm whitespace-nowrap transition-colors border-b-2 ${activeTab === 'analitik' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                >
                    Hasil siswa
                </button>
                <button 
                    onClick={() => setActiveTab('soal')} 
                    className={`px-4 py-2.5 -mb-px font-medium text-sm whitespace-nowrap transition-colors border-b-2 ${activeTab === 'soal' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                >
                    Daftar soal <span className="text-gray-400 font-normal tabular-nums">{questions.length}</span>
                </button>
            </div>

            {activeTab === 'analitik' && (
                <div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                        <div className="bg-white p-5 rounded-xl border border-gray-200/70">
                            <div className="text-sm text-gray-500">Siswa mengerjakan</div>
                            <div className="mt-3 text-3xl font-medium text-gray-900 tabular-nums leading-none">{latestUniqueResults.length}</div>
                        </div>
                        <div className="bg-white p-5 rounded-xl border border-gray-200/70">
                            <div className="text-sm text-gray-500">Rata-rata kelas</div>
                            <div className="mt-3 text-3xl font-medium text-gray-900 tabular-nums leading-none">{averageScore}</div>
                            <div className="mt-2 text-xs text-gray-500">KKM 70</div>
                        </div>
                        <div className="bg-white p-5 rounded-xl border border-gray-200/70">
                            <div className="text-sm text-gray-500">Di bawah KKM</div>
                            <div className={`mt-3 text-3xl font-medium tabular-nums leading-none ${strugglingStudents.length ? 'text-amber-700' : 'text-gray-900'}`}>{strugglingStudents.length}</div>
                            <div className="mt-2 text-xs text-gray-500">Bisa dibuatkan remedial</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-200/70 p-5 sm:p-6 mb-6">
                        <div className="flex items-baseline justify-between gap-3 mb-5">
                            <h3 className="text-base font-medium text-gray-900"><RevealText>Nilai terakhir tiap siswa</RevealText></h3>
                            <span className="inline-flex items-center gap-1.5 text-xs text-gray-500"><span className="h-3 w-px bg-gray-900" aria-hidden="true" /> KKM 70</span>
                        </div>
                        {latestUniqueResults.length === 0 ? (
                            <div className="text-center text-gray-500 py-10 text-sm">Belum ada data partisipasi siswa.</div>
                        ) : (
                            <div className="space-y-3">
                                {latestUniqueResults.map((res, index) => (
                                    <div key={index} className="flex flex-col sm:flex-row sm:items-center gap-3">
                                        <div className="w-full sm:w-48 text-sm text-gray-700 truncate">
                                            {res.student_name}
                                        </div>
                                        <div className="flex-1 flex items-center gap-3">
                                            <div className="relative w-full bg-gray-100 rounded h-2.5">
                                                <div className={`h-full rounded ${res.score >= 70 ? 'bg-[#1b6d39]' : 'bg-amber-500'}`} style={{ width: `${res.score}%` }}></div>
                                                <span className="absolute -top-1 -bottom-1 left-[70%] w-px bg-gray-900" aria-hidden="true" />
                                            </div>
                                            <span className="text-sm font-medium w-10 text-right tabular-nums text-gray-900">{res.score}</span>
                                            {res.score < 70 && res.student_id ? (
                                                <button
                                                    onClick={() => startRemedial(res)}
                                                    className="shrink-0 w-24 text-xs font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 h-8 rounded-lg flex items-center justify-center"
                                                >
                                                    Remedial
                                                </button>
                                            ) : (
                                                <span className="shrink-0 w-24 hidden sm:block" />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden mb-10">
                        <div className="px-5 sm:px-6 py-4 border-b border-gray-100">
                            <h3 className="text-base font-medium text-gray-900"><RevealText>Riwayat pengerjaan</RevealText></h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[500px]">
                                <thead>
                                    <tr className="text-gray-500 text-xs border-b border-gray-100">
                                        <th className="p-3.5 sm:p-4 font-medium pl-4 sm:pl-6">Nama siswa</th>
                                        <th className="p-3.5 sm:p-4 font-medium text-center">Waktu</th>
                                        <th className="p-3.5 sm:p-4 font-medium text-center">Benar / salah</th>
                                        <th className="p-3.5 sm:p-4 font-medium text-right pr-4 sm:pr-6">Skor</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.map((result, idx) => (
                                        <React.Fragment key={idx}>
                                            <tr onClick={() => toggleRow(idx)} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors cursor-pointer group text-xs sm:text-sm">
                                                <td className="p-3.5 sm:p-4 text-gray-900 pl-4 sm:pl-6 flex items-center gap-2">
                                                    {expandedRow === idx ? <ChevronUp size={16} className="text-gray-400"/> : <ChevronDown size={16} className="text-gray-400"/>}
                                                    <span className="truncate max-w-[150px] sm:max-w-none">{result.student_name}</span>
                                                </td>
                                                <td className="p-3.5 sm:p-4 text-center text-gray-500">
                                                    <span className="tabular-nums">{formatDuration(result.time_spent_seconds)}</span>
                                                </td>
                                                <td className="p-3.5 sm:p-4 text-center font-medium">
                                                    <span className="tabular-nums text-gray-700">{result.correct_answers}<span className="text-gray-300 mx-1.5">/</span>{result.wrong_answers}</span>
                                                </td>
                                                <td className="p-3.5 sm:p-4 text-right pr-4 sm:pr-6">
                                                    <span className="inline-flex items-center gap-2 font-medium text-sm text-gray-900 tabular-nums">
                                                        <span className={`h-2 w-2 rounded-full ${result.score >= 70 ? 'bg-[#1b6d39]' : 'bg-amber-500'}`} aria-hidden="true" />{result.score}
                                                    </span>
                                                </td>
                                            </tr>
                                            {expandedRow === idx && result.answers_data && (
                                                <tr className="bg-gray-50/50 border-b border-gray-100">
                                                    <td colSpan="4" className="p-4 sm:p-6">
                                                        <div className="bg-white rounded-xl border border-gray-200 p-4">
                                                            <div className="space-y-3">
                                                                {parseAnswers(result.answers_data).map((ans, i) => {
                                                                    const question = questions.find(q => q.id === ans.question_id);
                                                                    const studentAnswer = question?.options?.find(o => o.id === ans.selected_option_id)?.option_text || 'Tidak dijawab';
                                                                    const correctAnswer = question?.options?.find(o => o.is_correct)?.option_text || '-';
                                                                    return (
                                                                    <div key={i} className={`p-3 rounded-lg border flex gap-3 ${ans.is_correct ? 'bg-green-50/50 border-green-100' : 'bg-red-50/50 border-red-100'}`}>
                                                                        <div className="mt-0.5 shrink-0">{ans.is_correct ? <CheckCircle2 size={18} className="text-green-600"/> : <XCircle size={18} className="text-red-500"/>}</div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="font-medium text-gray-900 text-sm mb-1">{ans.question_text}</p>
                                                                            <p className="text-xs font-medium text-gray-600">Jawaban siswa: <span className={ans.is_correct ? 'text-green-700 font-medium' : 'text-red-600 font-medium line-through'}>{studentAnswer}</span></p>
                                                                            {!ans.is_correct && <p className="text-xs font-medium text-[#1b6d39] mt-0.5">Kunci: {correctAnswer}</p>}
                                                                        </div>
                                                                    </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))}
                                    {results.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-gray-500 text-sm">Belum ada siswa yang mengerjakan kuis ini.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'soal' && (
                <div>
                    {quiz.can_manage && <div className="flex justify-end mb-4">
                        <button onClick={openAddModal} className="bg-[#1b6d39] hover:bg-[#14532b] text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 text-sm transition-colors shadow-sm">
                            <Plus size={18} /> Tambah Soal Manual
                        </button>
                    </div>}
                    
                    {questions.length === 0 ? (
                        <div className="bg-white rounded-xl border border-gray-200/70 p-10 text-center text-gray-500">Belum ada soal di kuis ini.</div>
                    ) : (
                        <div className="space-y-4 mb-10">
                            {questions.map((q, i) => (
                                <div key={q.id} className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6 relative group hover:border-[#1b6d39]/50 transition-colors">
                                    {quiz.can_manage && <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => openEditModal(q)} className="p-2 bg-blue-50 text-gray-400 rounded-lg hover:bg-blue-100 transition-colors" title="Edit Soal"><Edit size={16} /></button>
                                        <button onClick={() => handleDeleteQuestion(q.id)} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors" title="Hapus Soal"><Trash2 size={16} /></button>
                                    </div>}
                                    <h4 className="text-base sm:text-lg font-medium text-gray-900 mb-4 pr-20">{i + 1}. {q.question_text}</h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {q.options?.map((opt, oIdx) => (
                                            <div key={opt.id} className={`p-3 rounded-xl border-2 flex items-center gap-3 ${opt.is_correct ? 'bg-green-50/50 border-[#1b6d39]' : 'bg-gray-50 border-transparent'}`}>
                                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${opt.is_correct ? 'border-[#1b6d39]' : 'border-gray-300'}`}>
                                                    {opt.is_correct && <div className="w-2.5 h-2.5 bg-[#1b6d39] rounded-full"></div>}
                                                </div>
                                                <span className={`text-sm font-medium ${opt.is_correct ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>{String.fromCharCode(65 + oIdx)}. {opt.option_text}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-sm relative">
                        <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X size={24} /></button>
                        
                        <div className="p-6 sm:p-8">
                            <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-6"><RevealText>{formMode === 'add' ? 'Tambah Soal Baru' : 'Edit Soal'}</RevealText></h2>
                            
                            <form onSubmit={saveQuestion} className="space-y-6">
                                {materials.length > 0 && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Materi Soal</label>
                                        <select
                                            required
                                            value={formData.material_id || ''}
                                            onChange={(e) => setFormData({ ...formData, material_id: e.target.value })}
                                            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 bg-white outline-none focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 text-sm"
                                        >
                                            <option value="">-- Pilih materi --</option>
                                            {materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                        </select>
                                    </div>
                                )}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Pertanyaan</label>
                                    <textarea 
                                        required
                                        rows="3"
                                        value={formData.question_text}
                                        onChange={(e) => setFormData({...formData, question_text: e.target.value})}
                                        className="w-full border border-gray-200 rounded-lg p-3 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none text-gray-800 transition-colors resize-none"
                                        placeholder="Tulis soal di sini..."
                                    ></textarea>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-3">Pilihan Jawaban (Tandai yang benar)</label>
                                    <div className="space-y-3">
                                        {formData.options.map((opt, idx) => (
                                            <div key={idx} className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-colors ${opt.is_correct ? 'border-[#1b6d39] bg-green-50/30' : 'border-gray-200 bg-white'}`}>
                                                <button 
                                                    type="button"
                                                    onClick={() => setCorrectOption(idx)}
                                                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${opt.is_correct ? 'border-[#1b6d39]' : 'border-gray-300'}`}
                                                >
                                                    {opt.is_correct && <div className="w-3 h-3 bg-[#1b6d39] rounded-full"></div>}
                                                </button>
                                                <span className="font-medium text-gray-400 w-5">{String.fromCharCode(65 + idx)}.</span>
                                                <input 
                                                    type="text" 
                                                    required
                                                    value={opt.option_text}
                                                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                                                    placeholder={`Opsi ${String.fromCharCode(65 + idx)}`}
                                                    className="flex-1 bg-transparent outline-none text-gray-800 font-medium"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl font-medium text-gray-600 hover:bg-gray-100 transition-colors">Batal</button>
                                    <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 rounded-lg font-medium text-white bg-[#1b6d39] hover:bg-[#14532b] transition-colors disabled:opacity-50">
                                        {isSubmitting ? 'Menyimpan...' : 'Simpan Soal'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}