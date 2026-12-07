import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import AdminLayout from '../Layouts/AdminLayout';
import { MessageCircle, QrCode, Link as LinkIcon, Check } from 'lucide-react';
import QrShareModal from '../Components/QrShareModal';
import { RevealText } from '../motion';
import { quizStatus } from '../quizStatus';

export default function QuizDibagikan() {
    const location = useLocation();
    const { quiz, quizzes } = location.state || {};
    const [copied, setCopied] = useState(false);
    const [copiedCode, setCopiedCode] = useState(null);
    const [showQr, setShowQr] = useState(false);
    
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userName = user.name || 'Admin';
    const initial = userName.charAt(0).toUpperCase();

    const shareUrl = quiz ? `${window.location.origin}/q/${quiz.share_code}` : '';

    const handleCopy = () => {
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleWhatsApp = () => {
        const text = `Yuk kerjakan kuis *${quiz?.title || 'Kuis'}* (${quiz?.subject?.name || 'Mapel'})!\n\nKlik link berikut untuk mulai mengerjakan:\n${shareUrl}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    };

    const handleQR = () => setShowQr(true);

    const linkFor = (q) => `${window.location.origin}/q/${q.share_code}`;
    const copyOne = (q) => {
        navigator.clipboard.writeText(linkFor(q));
        setCopiedCode(q.share_code);
        setTimeout(() => setCopiedCode(null), 2000);
    };
    const copyAll = () => {
        const text = `Kuis *${quiz?.title || 'Kuis'}* (${quiz?.subject?.name || 'Mapel'})\n\n`
            + quizzes.map(q => `${q.student_class?.name || '-'}: ${linkFor(q)}`).join('\n');
        navigator.clipboard.writeText(text);
        setCopiedCode('*');
        setTimeout(() => setCopiedCode(null), 2000);
    };

    // Kuis dibuat untuk beberapa kelas sekaligus: tiap kelas punya kode sendiri
    if (quiz && Array.isArray(quizzes) && quizzes.length > 1) {
        return (
            <AdminLayout>
                <div className="mb-6">
                    <p className="text-sm text-gray-500 mb-1">{quiz.subject?.name || '-'} · {quizzes.length} kelas{quiz.time_limit_minutes > 0 ? ` · ${quiz.time_limit_minutes} menit` : ' · tanpa batas waktu'}</p>
                    <h1 className="text-2xl sm:text-3xl font-medium text-gray-900"><RevealText>{quiz.title || 'Bagikan kuis'}</RevealText></h1>
                </div>

                <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
                        <div>
                            <h2 className="text-base font-medium text-gray-900">Tautan per kelas</h2>
                            <p className="text-sm text-gray-500">Bagikan tautan atau kode yang sesuai ke tiap kelas. Siswa hanya melihat nama di kelasnya sendiri.</p>
                        </div>
                        <button onClick={copyAll} className="bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium h-10 px-4 rounded-lg flex items-center justify-center gap-2 shrink-0 text-sm">
                            {copiedCode === '*' ? <><Check size={16} /> Disalin</> : 'Salin semua tautan'}
                        </button>
                    </div>
                    <ul className="divide-y divide-gray-100">
                        {quizzes.map(q => (
                            <li key={q.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                                <span className="w-14 font-medium text-gray-900">{q.student_class?.name || '-'}</span>
                                <span className="font-mono text-lg tracking-[0.12em] text-gray-900">{q.share_code}</span>
                                <span className="flex-1 min-w-0 truncate text-sm text-gray-500 font-mono">{linkFor(q)}</span>
                                <button onClick={() => copyOne(q)} className="h-9 px-3 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">
                                    {copiedCode === q.share_code ? 'Disalin' : 'Salin'}
                                </button>
                                <Link to={`/quiz/${q.id}`} className="h-9 px-3 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 inline-flex items-center">Detail</Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </AdminLayout>
        );
    }

    // Dibuka langsung (tanpa data kuis dari halaman sebelumnya), misalnya setelah refresh
    if (!quiz) {
        return (
            <AdminLayout>
                <div className="bg-white rounded-xl border border-gray-200/70 p-10 text-center max-w-xl">
                    <h1 className="text-base font-medium text-gray-900 mb-1">Pilih kuis yang ingin dibagikan</h1>
                    <p className="text-sm text-gray-500 mb-5">Buka kuis dari Bank soal, lalu tekan Bagikan.</p>
                    <Link to="/quizzes" className="inline-flex items-center h-10 px-4 rounded-lg bg-[#1b6d39] hover:bg-[#14532b] text-white text-sm font-medium transition-colors">Ke Bank soal</Link>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <div className="mb-6">
                <p className="text-sm text-gray-500 mb-1">{quiz?.subject?.name || '-'} · {quiz?.student_class?.name || '-'}{quiz?.time_limit_minutes > 0 ? ` · ${quiz.time_limit_minutes} menit` : ' · tanpa batas waktu'}</p>
                <h1 className="text-2xl sm:text-3xl font-medium text-gray-900"><RevealText>{quiz?.title || 'Bagikan kuis'}</RevealText></h1>
            </div>

            <div className="bg-white rounded-xl border border-gray-200/70 p-5 sm:p-8 mb-6 grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
                <div className="min-w-0">
                    <span className={`inline-flex items-center gap-1.5 text-sm ${quiz?.status === 'active' && quiz?.approved_at ? 'text-[#1b6d39]' : 'text-gray-500'}`}>
                        <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
                        {quizStatus(quiz).label}. {quizStatus(quiz).hint}
                    </span>
                    <h2 className="mt-4 text-base font-medium text-gray-900">Tautan untuk siswa</h2>
                    <p className="mt-1 text-sm text-gray-500">Siswa tidak perlu akun. Buka tautan, pilih nama, isi NIS, lalu mulai.</p>
                    <div className="mt-4 flex flex-col sm:flex-row items-stretch gap-2 max-w-xl">
                        <div className="flex-1 min-w-0 truncate rounded-lg border border-gray-200 bg-gray-50 px-3.5 h-11 flex items-center text-sm text-gray-700 font-mono">
                            {shareUrl}
                        </div>
                        <button
                            onClick={handleCopy}
                            className="bg-[#1b6d39] hover:bg-[#14532b] active:scale-[0.98] transition-[background-color,transform] text-white font-medium h-11 px-5 rounded-lg flex items-center justify-center gap-2 shrink-0 text-sm"
                        >
                            {copied ? <><Check size={16} /> Disalin</> : 'Salin tautan'}
                        </button>
                    </div>
                </div>
                <div className="md:border-l md:border-gray-100 md:pl-8 text-center md:text-left">
                    <div className="text-sm text-gray-500">Kode kuis</div>
                    <div className="mt-2 font-mono text-5xl sm:text-6xl text-gray-900 tracking-[0.12em] leading-none">{quiz?.share_code}</div>
                    <div className="mt-3 text-xs text-gray-500">Tulis di papan tulis</div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button type="button" onClick={handleWhatsApp} className="text-left bg-white p-5 rounded-xl border border-gray-200/70 hover:bg-gray-50 transition-colors">
                    <div className="font-medium text-gray-900 text-sm">WhatsApp</div>
                    <div className="mt-1 text-sm text-gray-500">Kirim ke grup kelas</div>
                </button>
                <button type="button" onClick={handleQR} className="text-left bg-white p-5 rounded-xl border border-gray-200/70 hover:bg-gray-50 transition-colors">
                    <div className="font-medium text-gray-900 text-sm">QR code</div>
                    <div className="mt-1 text-sm text-gray-500">Tampilkan di layar kelas</div>
                </button>
                <button type="button" onClick={handleCopy} className="text-left bg-white p-5 rounded-xl border border-gray-200/70 hover:bg-gray-50 transition-colors">
                    <div className="font-medium text-gray-900 text-sm">Salin tautan</div>
                    <div className="mt-1 text-sm text-gray-500">Tempel di chat atau LMS</div>
                </button>
            </div>

            {showQr && quiz && (
                <QrShareModal url={shareUrl} title={quiz.title} code={quiz.share_code} onClose={() => setShowQr(false)} />
            )}
        </AdminLayout>
    );
}