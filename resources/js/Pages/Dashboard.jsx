import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import AdminLayout from '../Layouts/AdminLayout';
import { Plus, ArrowRight } from 'lucide-react';
import StatCard from '../Components/StatCard';
import QuizTypeBadge from '../Components/QuizTypeBadge';
import { formatDuration, latestPerQuiz, quizClassIds, quizClassLabel } from '../format';
import QuizRow from '../Components/QuizRow';
import ActivityItem from '../Components/ActivityItem';
import { RevealText } from '../motion';
import { quizStatus } from '../quizStatus';

// "baru saja", "5 menit lalu", "3 jam lalu", lalu tanggal
const timeAgo = (value) => {
    const date = new Date(value);
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
    if (minutes < 1) return 'Baru saja';
    if (minutes < 60) return `${minutes} menit lalu`;
    if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} jam lalu`;
    if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / 1440)} hari lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function Dashboard() {
    const navigate = useNavigate();
    const [stats, setStats] = useState({ total_quiz: 0, active_quiz: 0 });
    const [recentQuizzes, setRecentQuizzes] = useState([]);
    const [pendingApprovals, setPendingApprovals] = useState([]);
    const [activities, setActivities] = useState([]);
    const [linkedStudent, setLinkedStudent] = useState(null);
    const [loading, setLoading] = useState(true);

    const [children, setChildren] = useState([]);
    const [childResults, setChildResults] = useState([]);
    const [parentQuizzes, setParentQuizzes] = useState([]);

    const fetchParentData = async (studentId = null) => {
        const [studentRes, quizRes] = await Promise.all([
            axios.get('/api/parent/linked-student', { params: studentId ? { student_id: studentId } : {} }),
            axios.get('/api/quizzes')
        ]);
        setChildren(studentRes.data?.students || []);
        setLinkedStudent(studentRes.data?.student || null);
        setChildResults(studentRes.data?.results || []);
        setParentQuizzes(Array.isArray(quizRes.data) ? quizRes.data : []);
    };

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userName = user.name || 'Pengguna';
    const initial = userName.charAt(0).toUpperCase();
    const isParent = user?.role === 'orang_tua';

    useEffect(() => {
        // Superadmin tidak punya dashboard guru; AdminLayout mengarahkannya ke Kelola Akun
        if (user?.role === 'superadmin') return;
        const fetchDashboardData = async () => {
            try {
                if (isParent) {
                    await fetchParentData();
                } else {
                    const response = await axios.get('/api/dashboard-stats');
                    setStats({
                        total_quiz: response.data.total_quiz,
                        active_quiz: response.data.active_quiz
                    });
                    setRecentQuizzes(response.data.recent_quizzes);
                    setPendingApprovals(response.data.pending_approvals || []);
                    setActivities(response.data.recent_activities || []);
                }
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, [isParent]);

    const getStatusStyle = (quiz) => {
        const st = quizStatus(quiz);
        return { text: st.color, label: st.label };
    };

    if (loading) {
        return (
            <AdminLayout>
                <div className="flex justify-center items-center py-20">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1b6d39]"></div>
                </div>
            </AdminLayout>
        );
    }

    // ================= DASBOR KHUSUS ORANG TUA =================
    if (isParent) {
        const scores = latestPerQuiz(childResults).map(r => r.score);
        const parentStats = {
            average: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
            lowCount: scores.filter(s => s < 70).length,
        };
        // Kuis aktif yang boleh dikerjakan anak ini dan belum pernah dikerjakannya
        const doneQuizIds = new Set(childResults.map(r => r.quiz_id));
        const pendingQuizzes = linkedStudent ? parentQuizzes.filter(q =>
            q.status === 'active'
            && !doneQuizIds.has(q.id)
            && (q.target_student_id ? q.target_student_id === linkedStudent.id : quizClassIds(q).includes(Number(linkedStudent.student_class_id)))
        ) : [];

        return (
            <AdminLayout>
                <div className="mb-6 sm:mb-8">
                    <p className="text-sm text-gray-500 mb-1">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <h1 className="text-2xl sm:text-3xl font-medium text-gray-900"><RevealText>Perkembangan anak</RevealText></h1>
                </div>

                {!linkedStudent ? (
                    <div className="bg-white rounded-xl p-8 sm:p-10 border border-gray-200/70 text-center max-w-xl mx-auto my-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-2"><RevealText>Data anak belum terhubung</RevealText></h2>
                        <p className="text-gray-500 text-sm mb-6">Hubungkan akun Anda dengan NIS anak untuk mulai memantau nilai dan membuat kuis personalisasi.</p>
                        <button 
                            onClick={() => navigate('/pantau-anak')}
                            className="bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium px-5 h-10 rounded-lg transition-colors text-sm"
                        >
                            Hubungkan data anak
                        </button>
                    </div>
                ) : (
                    <>
                        {children.length > 1 && (
                            <div className="flex flex-wrap gap-2 mb-6">
                                {children.map(child => (
                                    <button
                                        key={child.id}
                                        onClick={() => fetchParentData(child.id)}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${child.id === linkedStudent.id ? 'bg-[#1b6d39] border-[#1b6d39] text-white' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        {child.name}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                            <div className="bg-white rounded-xl border border-gray-200/70 p-5">
                                <h3 className="text-sm text-gray-500"><RevealText>Anak</RevealText></h3>
                                <div className="mt-3 font-medium text-gray-900 truncate">{linkedStudent.name}</div>
                                <div className="mt-1 text-xs text-gray-500">{linkedStudent.student_class?.name || '-'}</div>
                            </div>
                            <StatCard title="Rata-rata Nilai" value={parentStats.average} subtitle={parentStats.average >= 70 ? 'Di atas KKM 70' : 'Di bawah KKM 70'} />
                            <StatCard title="Kuis Dikerjakan" value={latestPerQuiz(childResults).length} subtitle={`${childResults.length} kali pengerjaan, termasuk ronde ulang`} />
                            <StatCard title="Belum Dikerjakan" value={pendingQuizzes.length} subtitle="Kuis aktif untuk anak" />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                            <div className="bg-white rounded-xl border border-gray-200/70 p-5 sm:p-6">
                                <h3 className="text-base font-medium text-gray-900 mb-1"><RevealText>Kuis yang belum dikerjakan</RevealText></h3>
                                <p className="text-xs text-gray-500 mb-4">Buka link-nya di perangkat anak. Anak akan diminta memilih nama dan mengisi NIS.</p>
                                <div>
                                    {pendingQuizzes.map(quiz => (
                                        <div key={quiz.id} className="flex items-center justify-between gap-3 py-3 border-t border-gray-100 first:border-t-0">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-0.5">
                                                    <QuizTypeBadge quiz={quiz} />
                                                    <span className="text-xs text-gray-500">{quiz.subject?.name}</span>
                                                </div>
                                                <div className="font-medium text-gray-900 text-sm truncate">{quiz.title}</div>
                                            </div>
                                            <a href={`/q/${quiz.share_code}`} target="_blank" rel="noreferrer" className="shrink-0 border border-gray-200 hover:bg-gray-50 text-gray-900 text-xs font-medium px-3 h-8 rounded-lg flex items-center">
                                                Kerjakan
                                            </a>
                                        </div>
                                    ))}
                                    {pendingQuizzes.length === 0 && <div className="text-center py-6 text-gray-500 text-sm">Semua kuis aktif sudah dikerjakan.</div>}
                                </div>
                            </div>

                            <div className="bg-white rounded-xl border border-gray-200/70 p-5 sm:p-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-base font-medium text-gray-900"><RevealText>Nilai terbaru</RevealText></h3>
                                    <Link to="/pantau-anak" className="text-sm text-[#1b6d39] flex items-center gap-1 hover:underline">
                                        Lihat semua <ArrowRight size={14} />
                                    </Link>
                                </div>
                                <div>
                                    {childResults.slice(0, 5).map(result => (
                                        <div key={result.id} className="flex items-center justify-between gap-3 py-3 border-t border-gray-100 first:border-t-0">
                                            <div className="min-w-0">
                                                <div className="font-medium text-gray-900 text-sm truncate">{result.quiz?.title || 'Kuis'}</div>
                                                <div className="text-xs text-gray-400">
                                                    {result.quiz?.subject?.name || 'Tanpa mapel'} · {new Date(result.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} · {formatDuration(result.time_spent_seconds)}
                                                </div>
                                            </div>
                                            <span className="shrink-0 inline-flex items-center gap-2 text-sm font-medium text-gray-900 tabular-nums">
                                                <span className={`h-2 w-2 rounded-full ${result.score >= 70 ? 'bg-[#1b6d39]' : 'bg-amber-500'}`} aria-hidden="true" />{result.score}
                                            </span>
                                        </div>
                                    ))}
                                    {childResults.length === 0 && <div className="text-center py-6 text-gray-500 text-sm">Belum ada kuis yang dikerjakan.</div>}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-gray-200/70 p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <h2 className="text-base font-medium text-gray-900 mb-1"><RevealText>Latihan khusus untuk {linkedStudent.name}</RevealText></h2>
                                <p className="text-sm text-gray-500">
                                    {parentStats.lowCount > 0
                                        ? `${linkedStudent.name} punya ${parentStats.lowCount} nilai di bawah 70. Buat latihan dari soal yang dijawab salah.`
                                        : 'Soal disusun Gemini dari materi guru dan disetujui guru sebelum dikerjakan.'}
                                </p>
                            </div>
                            <Link to="/generate" className="w-full sm:w-auto bg-[#1b6d39] hover:bg-[#14532b] transition-colors text-white font-medium h-10 px-5 rounded-lg flex items-center justify-center gap-2 text-sm shrink-0">
                                <Plus size={16} /> Buat latihan
                            </Link>
                        </div>
                    </>
                )}
            </AdminLayout>
        );
    }

    // ================= DASBOR GURU (DEFAULT) =================
    return (
        <AdminLayout>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
                <div>
                    <p className="text-sm text-gray-500 mb-1">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <h1 className="text-2xl sm:text-3xl font-medium text-gray-900"><RevealText>Dashboard</RevealText></h1>
                </div>
                <Link to="/generate" className="w-full sm:w-auto bg-[#1b6d39] hover:bg-[#14532b] transition-colors text-white font-medium h-10 px-4 rounded-lg flex items-center justify-center gap-2 text-sm shrink-0">
                    <Plus size={16} /> Buat quiz
                </Link>
            </div>

            {pendingApprovals.length > 0 && (
                <div role="status" className="mb-6 bg-white border border-gray-200/70 border-l-4 border-l-blue-600 rounded-xl p-4 sm:p-5">
                    <div className="flex items-center gap-2 font-medium text-gray-900 text-sm sm:text-base mb-1">
                         {pendingApprovals.length} kuis dari orang tua menunggu persetujuan
                    </div>
                    <p className="text-sm text-gray-500 mb-3">Tinjau soal buatan AI sebelum anak bisa mengerjakannya.</p>
                    <ul className="space-y-2">
                        {pendingApprovals.map(q => (
                            <li key={q.id}>
                                <Link to={`/quiz/${q.id}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-white border border-gray-200 rounded-lg px-4 py-3 hover:bg-gray-50 transition-colors">
                                    <span className="font-medium text-gray-900 text-sm break-words">{q.title}</span>
                                    <span className="text-xs text-gray-500">{q.subject?.name} · untuk {q.target_student?.name || '-'} · dari {q.creator?.name || 'orang tua'}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            )}


            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatCard title="Quiz dibuka" value={stats.active_quiz} subtitle="Siswa bisa mengerjakan sekarang" />
                <StatCard title="Total quiz" value={stats.total_quiz} subtitle="Termasuk yang sudah ditutup" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200/70 p-5 sm:p-6">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-base font-medium text-gray-900"><RevealText>Quiz terbaru</RevealText></h3>
                        <Link to="/quizzes" className="text-sm text-[#1b6d39] flex items-center gap-1 hover:underline">
                            Lihat semua <ArrowRight size={14} />
                        </Link>
                    </div>

                    <div className="divide-y divide-gray-100">
                        {recentQuizzes.map((quiz) => {
                            const style = getStatusStyle(quiz);
                            return (
                                <QuizRow key={quiz.id} id={quiz.id} title={quiz.title} kelas={quizClassLabel(quiz)} status={style.label} statusColor={style.text} peserta={`${quiz.student_results_count || 0} peserta`} />
                            );
                        })}
                        {recentQuizzes.length === 0 && <div className="text-center py-8 text-gray-500 text-sm">Belum ada quiz yang dibuat.</div>}
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200/70 p-5 sm:p-6">
                    <h3 className="text-base font-medium text-gray-900 mb-4"><RevealText>Aktivitas terbaru</RevealText></h3>
                    <div className="space-y-1">
                        {activities.map((a) => {
                            const lulus = a.score >= 70;
                            return (
                                <Link key={a.id} to={`/quiz/${a.quiz_id}`} className="block rounded-lg -mx-2 px-2 py-2 hover:bg-gray-50 transition-colors">
                                    <ActivityItem
                                        passed={lulus}
                                        score={a.score}
                                        title={`${a.student_name} · ${a.quiz_title || 'kuis'}`}
                                        time={timeAgo(a.created_at)}
                                    />
                                </Link>
                            );
                        })}
                        {activities.length === 0 && <div className="text-center py-8 text-gray-500 text-sm">Belum ada siswa yang mengerjakan kuis.</div>}
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}