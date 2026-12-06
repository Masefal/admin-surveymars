import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import AdminLayout from '../Layouts/AdminLayout';
import { MessageCircle, QrCode, Link as LinkIcon, Check } from 'lucide-react';
import QrShareModal from '../Components/QrShareModal';
import { RevealText } from '../motion';

export default function QuizDibagikan() {
    const location = useLocation();
    const { quiz } = location.state || {};
    const [copied, setCopied] = useState(false);
    const [showQr, setShowQr] = useState(false);
    
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userName = user.name || 'Admin';
    const initial = userName.charAt(0).toUpperCase();

    const shareUrl = quiz ? `${window.location.origin}/q/${quiz.share_code}` : `${window.location.origin}/q/UNKNOWN`;

    const getSubjectImage = (mapel) => {
        const m = mapel?.toLowerCase() || ''
        if (m.includes('matematika') || m.includes('mtk')) return 'https://images.unsplash.com/photo-1509228468518-180dd4864904?q=80&w=400&auto=format&fit=crop';
        if (m.includes('alam') || m.includes('ipa') || m.includes('sains')) return 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?q=80&w=400&auto=format&fit=crop';
        if (m.includes('sosial') || m.includes('ips') || m.includes('sejarah')) return 'https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=400&auto=format&fit=crop';
        if (m.includes('pancasila') || m.includes('pkn') || m.includes('kewarganegaraan')) return 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?q=80&w=400&auto=format&fit=crop';
        if (m.includes('bahasa') || m.includes('inggris') || m.includes('indonesia')) return 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?q=80&w=400&auto=format&fit=crop';
        if (m.includes('agama') || m.includes('pai')) return 'https://images.unsplash.com/photo-1609599006353-e629aaab315d?q=80&w=400&auto=format&fit=crop';
        if (m.includes('olahraga') || m.includes('pjok') || m.includes('jasmani')) return 'https://images.unsplash.com/photo-1461896836934-ffe1c749214e?q=80&w=400&auto=format&fit=crop';
        if (m.includes('seni') || m.includes('sbdp') || m.includes('prakarya')) return 'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?q=80&w=400&auto=format&fit=crop';
        
        let shortName = m.replace('ilmu ', '').replace('pelajaran ', '').replace('mata ', '');
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(shortName || 'Kuis')}&background=random&color=fff&size=400&font-size=0.33`;
    };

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
                        {quiz && !quiz.approved_at ? 'Menunggu persetujuan guru' : quiz?.status === 'active' ? 'Aktif, siswa bisa mengerjakan' : 'Ditutup'}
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