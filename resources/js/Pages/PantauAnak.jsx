import React, { useState, useEffect } from 'react';
import { formatDuration, nisInput, latestPerQuiz } from '../format';
import axios from 'axios';
import { Link as LinkIcon, AlertCircle, Loader2, User, FileText, CheckCircle2, XCircle, Clock, BarChart2, TrendingDown, Award } from 'lucide-react';
import AdminLayout from '../Layouts/AdminLayout';
import { MaterialPerformanceList, PASSING_PERCENT } from '../Components/MaterialPerformance';
import { RevealText } from '../motion';

export default function PantauAnak() {
    const [children, setChildren] = useState([]);
    const [student, setStudent] = useState(null);
    const [results, setResults] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [weakMaterials, setWeakMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isLinking, setIsLinking] = useState(false);
    const [showLinkForm, setShowLinkForm] = useState(false);
    const [nisn, setNisn] = useState('');
    const [linkCode, setLinkCode] = useState('');
    const [error, setError] = useState('');

    const fetchLinkedStudent = async (studentId = null) => {
        setLoading(true);
        try {
            const response = await axios.get('/api/parent/linked-student', { params: studentId ? { student_id: studentId } : {} });
            setChildren(response.data?.students || []);
            setStudent(response.data?.student || null);
            setResults(response.data?.results || []);
            setMaterials(response.data?.material_performance || []);
            setWeakMaterials(response.data?.needs_attention || []);
        } catch (err) {
            setStudent(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLinkedStudent();
    }, []);

    const handleLinkStudent = async (e) => {
        e.preventDefault();
        setIsLinking(true);
        setError('');

        try {
            const response = await axios.post('/api/parent/link', { nisn, kode: linkCode });
            setNisn('');
            setLinkCode('');
            setShowLinkForm(false);
            setIsLinking(false);
            fetchLinkedStudent(response.data?.student?.id);
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal menghubungkan. Pastikan NIS dan kode orang tua benar.');
            setIsLinking(false);
        }
    };

    const linkForm = (
        <form onSubmit={handleLinkStudent} className="max-w-sm mx-auto">
            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-4 flex items-center gap-2 text-sm font-medium text-left">
                    <AlertCircle size={18} className="shrink-0" /> {error}
                </div>
            )}
            <div className="mb-3">
                <input
                    type="text"
                    inputMode="decimal"
                    maxLength={20}
                    autoComplete="off"
                    value={nisn}
                    onChange={(e) => setNisn(nisInput(e.target.value))}
                    placeholder="NIS Anak, contoh 2324.01.003"
                    required
                    className="w-full border border-gray-200 rounded-lg px-4 py-3.5 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none font-medium text-gray-700 text-center"
                />
            </div>
            <div className="mb-3">
                <input
                    type="text"
                    value={linkCode}
                    onChange={(e) => setLinkCode(e.target.value.toUpperCase().replace(/[^0-9A-Z-]/g, '').slice(0, 9))}
                    placeholder="Kode orang tua, contoh K7M2-QX9P"
                    autoComplete="off"
                    spellCheck={false}
                    required
                    className="w-full border border-gray-200 rounded-lg px-4 py-3.5 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none font-medium font-mono tracking-wider text-gray-700 text-center"
                />
            </div>
            <p className="text-xs text-gray-400 mb-5">
                Kode orang tua diberikan oleh wali kelas bersama NIS anak. Belum punya? Hubungi wali kelas.
            </p>
            <button
                type="submit"
                disabled={isLinking || !nisn || !linkCode}
                className="w-full bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium py-3.5 rounded-lg flex justify-center items-center gap-2 transition-colors disabled:opacity-50"
            >
                {isLinking ? <Loader2 className="animate-spin" size={20} /> : 'Hubungkan Sekarang'}
            </button>
        </form>
    );

    const getAcademicStats = () => {
        // Ronde ulang dari kuis yang sama tidak dihitung sebagai kuis terpisah
        const latest = latestPerQuiz(results);
        if (!latest.length) return { average: 0 };
        const totalScore = latest.reduce((acc, curr) => acc + curr.score, 0);
        return { average: Math.round(totalScore / latest.length) };
    };

    if (loading) {
        return (
            <AdminLayout>
                <div className="min-h-[60vh] flex justify-center items-center">
                    <Loader2 className="animate-spin text-[#1b6d39]" size={40} />
                </div>
            </AdminLayout>
        );
    }

    const stats = getAcademicStats();

    return (
        <AdminLayout>
            <div className="mb-2 text-sm font-medium text-gray-400">Dasbor Orang Tua / Pantau Nilai Anak</div>
            
            <div className="mb-8">
                <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-1 flex items-center gap-2">
                    <BarChart2 className="text-[#1b6d39]" /> Pantau Nilai Anak
                </h1>
                <p className="text-gray-500">Pantau perkembangan, nilai rata-rata, dan evaluasi hasil belajar anak Anda.</p>
            </div>

            {!student ? (
                <div className="bg-white rounded-xl p-8 sm:p-12 border border-gray-200/70 max-w-2xl mx-auto text-center">
                    <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <LinkIcon className="text-[#1b6d39]" size={32} />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-900 mb-3"><RevealText>Hubungkan Data Anak</RevealText></h2>
                    <p className="text-gray-500 mb-8 max-w-md mx-auto">
                        Anda belum menghubungkan data peserta didik ke akun Anda. Masukkan NIS anak dan kode orang tua dari wali kelas untuk melihat laporan nilai.
                    </p>

                    {linkForm}
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="flex flex-wrap items-center gap-2">
                        {children.map(child => (
                            <button
                                key={child.id}
                                onClick={() => fetchLinkedStudent(child.id)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${child.id === student.id ? 'bg-[#1b6d39] border-[#1b6d39] text-white' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                            >
                                {child.name}
                            </button>
                        ))}
                        <button
                            onClick={() => { setShowLinkForm(!showLinkForm); setError(''); }}
                            className="px-4 py-2 rounded-xl text-sm font-medium border border-dashed border-gray-300 text-gray-500 hover:bg-gray-50"
                        >
                            {showLinkForm ? 'Batal' : '+ Tambah Anak'}
                        </button>
                    </div>

                    {showLinkForm && (
                        <div className="bg-white rounded-xl border border-gray-200/70 p-6 sm:p-8">
                            {linkForm}
                        </div>
                    )}

                    <div className="bg-white rounded-xl border border-gray-200/70 p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
                        <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center shrink-0 border-4 border-blue-100">
                            <User className="text-gray-400" size={32} />
                        </div>
                        <div className="text-center sm:text-left flex-1">
                            <h2 className="text-2xl font-semibold text-gray-900 mb-1"><RevealText>{student.name}</RevealText></h2>
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-sm font-medium text-gray-500">
                                <span className="bg-gray-100 px-3 py-1 rounded-lg text-gray-700">NIS: {student.nisn}</span>
                                <span className="bg-green-50 text-green-700 px-3 py-1 rounded-lg border border-green-100">{student.student_class?.name || 'Tidak ada kelas'}</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white rounded-xl border border-gray-200/70 p-6 flex items-center gap-5">
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center shrink-0 ${stats.average >= PASSING_PERCENT ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'}`}>
                                <Award size={32} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-400 mb-1">Rata-rata Nilai</p>
                                <div className="flex items-end gap-2">
                                    <span className={`text-4xl font-semibold ${stats.average >= PASSING_PERCENT ? 'text-green-600' : 'text-orange-600'}`}>{stats.average}</span>
                                    <span className="text-gray-500 font-medium mb-1">/ 100</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-gray-200/70 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
                            <div className="flex-1">
                                <p className="text-sm font-medium text-gray-400 mb-1">Materi Perlu Perhatian Khusus</p>
                                {weakMaterials.length > 0 ? (
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {weakMaterials.map((m, i) => (
                                            <span key={i} title={m.subject || ''} className="bg-red-50 text-red-600 border border-red-100 px-3 py-1.5 rounded-lg text-sm font-medium">
                                                {m.material} ({m.percent}%)
                                            </span>
                                        ))}
                                    </div>
                                ) : materials.length > 0 ? (
                                    <p className="text-sm font-medium text-green-600 mt-2 bg-green-50 px-3 py-1.5 rounded-lg inline-block border border-green-100">
                                        Semua materi tuntas (≥{PASSING_PERCENT}%)
                                    </p>
                                ) : (
                                    <p className="text-sm text-gray-400 mt-2">Belum ada nilai.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="font-semibold text-gray-900 text-lg flex items-center gap-2">
                                <BarChart2 className="text-[#1b6d39]" size={20} /> Performa per Materi
                            </h3>
                            <p className="text-xs text-gray-400 mt-1">Persentase soal yang dijawab benar pada setiap materi. Di bawah {PASSING_PERCENT}% perlu remedial.</p>
                        </div>
                        <MaterialPerformanceList items={materials} />
                    </div>

                    <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="font-semibold text-gray-900 text-lg flex items-center gap-2">
                                <FileText className="text-[#1b6d39]" size={20} /> Riwayat Kuis
                            </h3>
                        </div>
                        
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-gray-500">
                                <thead className="text-xs text-gray-700 bg-gray-50 border-b border-gray-100">
                                    <tr>
                                        <th scope="col" className="px-6 py-4">Kuis</th>
                                        <th scope="col" className="px-6 py-4 text-center">Nilai</th>
                                        <th scope="col" className="px-6 py-4 text-center">Detail</th>
                                        <th scope="col" className="px-6 py-4 text-right">Waktu Pengerjaan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.length > 0 ? (
                                        latestPerQuiz(results).map((result) => (
                                            <tr key={result.id} className="bg-white border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                                                <td className="px-6 py-4 font-medium text-gray-900">
                                                    <span className="block">{result.quiz?.title || 'Kuis tidak diketahui'}</span>
                                                    <span className="text-xs text-gray-400 font-medium">{result.quiz?.subject?.name || 'Tanpa mapel'}{result.rounds > 1 ? ` · ${result.rounds} ronde` : ''}</span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full font-semibold ${result.score >= 70 ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                                                        {result.score}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center justify-center gap-3">
                                                        <span className="flex items-center gap-1 text-green-600 font-medium"><CheckCircle2 size={16}/> {result.correct_answers}</span>
                                                        <span className="flex items-center gap-1 text-red-500 font-medium"><XCircle size={16}/> {result.wrong_answers}</span>
                                                        <span className="flex items-center gap-1 text-gray-400 font-medium"><Clock size={16}/> {formatDuration(result.time_spent_seconds)}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right text-xs font-medium text-gray-400">
                                                    {new Date(result.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="px-6 py-8 text-center text-gray-400 font-medium">
                                                Anak Anda belum mengerjakan kuis apa pun.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}