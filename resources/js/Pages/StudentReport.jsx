import React, { useState, useEffect } from 'react';
import { formatDuration, latestPerQuiz } from '../format';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import AdminLayout from '../Layouts/AdminLayout';
import { ArrowLeft, BookOpen, Target, Trophy, Clock, AlertCircle } from 'lucide-react';
import { MaterialPerformanceList, NeedsAttentionNote } from '../Components/MaterialPerformance';
import { RevealText } from '../motion';

export default function StudentReport() {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        axios.get(`/api/students/${id}/report`)
            .then(response => {
                setData(response.data);
            })
            .catch(error => console.error(error))
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) return <AdminLayout><div className="p-10 text-center text-gray-500 font-medium flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1b6d39]"></div></div></AdminLayout>;
    if (!data || !data.student) return <AdminLayout><div className="p-10 text-center font-medium text-red-500">Data siswa tidak ditemukan.</div></AdminLayout>;

    const { student } = data;
    // Ronde ulang dari kuis yang sama digabung: tampilkan hasil terakhir per kuis
    const history = latestPerQuiz(data.history || []);
    const materials = data.material_performance || [];
    const weakMaterials = data.needs_attention || [];
    const totalQuizzes = history.length;
    const averageScore = totalQuizzes > 0 ? Math.round(history.reduce((acc, curr) => acc + curr.score, 0) / totalQuizzes) : 0;
    const needsHelp = weakMaterials.length > 0;

    return (
        <AdminLayout>
            <Link to="/kelola-siswa" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-900 mb-4 text-sm transition-colors">
                <ArrowLeft size={16} /> Kelola siswa
            </Link>

            <div className="mb-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-1"><RevealText>{student.name}</RevealText></h1>
                        <p className="text-sm text-gray-500">Kelas {student.student_class?.name || '-'}</p>
                    </div>
                    {needsHelp && (
                        <div className="inline-flex items-center gap-2 text-sm text-amber-800 border border-amber-200 bg-amber-50 px-3 h-8 rounded-lg">
                            <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" /> Perlu perhatian khusus
                        </div>
                    )}
                </div>
            </div>

            {student.parent_link_code && (
                <div className="bg-white rounded-xl border border-gray-200/70 p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <div className="text-sm font-medium text-gray-900">Akun orang tua</div>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {student.parent
                                ? `Sudah terhubung dengan akun ${student.parent.name}.`
                                : 'Belum terhubung. Berikan NIS dan kode ini kepada orang tua untuk menu Pantau Anak.'}
                        </p>
                    </div>
                    {!student.parent && (
                        <div className="text-right">
                            <div className="text-xs text-gray-500">NIS {student.nisn} · Kode orang tua</div>
                            <div className="font-mono text-lg tracking-wider text-gray-900 select-all">{student.parent_link_code}</div>
                        </div>
                    )}
                </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white p-5 rounded-xl border border-gray-200/70">
                    <div className="text-sm text-gray-500">Kuis dikerjakan</div>
                    <div className="mt-3 text-3xl font-medium text-gray-900 tabular-nums leading-none">{totalQuizzes}</div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-200/70">
                    <div className="text-sm text-gray-500">Rata-rata</div>
                    <div className="mt-3 text-3xl font-medium text-gray-900 tabular-nums leading-none">{averageScore}</div>
                    <div className="mt-2 text-xs text-gray-500">KKM 70</div>
                </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden mb-8">
                <div className="px-5 sm:px-6 py-4 border-b border-gray-100 space-y-3">
                    <h3 className="text-base font-medium text-gray-900">Nilai per materi</h3>
                    {materials.length > 0 && <NeedsAttentionNote items={weakMaterials} />}
                </div>
                <MaterialPerformanceList items={materials} />
            </div>

            <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden">
                <div className="p-4 sm:p-6 border-b border-gray-100 bg-gray-50/50">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900"><RevealText>Riwayat Kuis</RevealText></h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-500 text-xs sm:text-sm border-b border-gray-100">
                                <th className="p-4 font-medium">Topik Kuis</th>
                                <th className="p-4 font-medium">Mata Pelajaran</th>
                                <th className="p-4 font-medium text-center">Waktu</th>
                                <th className="p-4 font-medium text-right">Skor</th>
                            </tr>
                        </thead>
                        <tbody>
                            {history.length > 0 ? history.map((res, idx) => (
                                <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50/50 text-sm">
                                    <td className="p-4 font-medium text-gray-900">
                                        {res.quiz?.title || 'Kuis Dihapus'}
                                        {res.rounds > 1 && <span className="ml-2 text-xs font-semibold text-gray-400">({res.rounds} ronde)</span>}
                                    </td>
                                    <td className="p-4 text-gray-600">{res.quiz?.subject?.name || '-'}</td>
                                    <td className="p-4 text-center text-gray-500">
                                        <div className="flex items-center justify-center gap-1.5">
                                            <Clock size={14}/> {formatDuration(res.time_spent_seconds)}
                                        </div>
                                    </td>
                                    <td className="p-4 text-right">
                                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg font-semibold  ${res.score >= 70 ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                                            {res.score}
                                        </span>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" className="p-8 text-center text-gray-400 font-medium">Siswa ini belum mengerjakan kuis apa pun.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}