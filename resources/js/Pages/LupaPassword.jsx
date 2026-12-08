import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import logo from '../logo';
import { RevealText } from '../motion';

const STEPS = [
    ['Hubungi admin sekolah', 'Sampaikan nama dan email akun Anda ke admin sekolah (Bu Erna) lewat WhatsApp.'],
    ['Terima password sementara', 'Admin membuatkan password baru dari menu Kelola Akun dan mengirimkannya ke Anda.'],
    ['Masuk lalu ganti password', 'Setelah masuk, buka menu Pengaturan dan ganti dengan password pilihan Anda sendiri.'],
];

/** Password lama tidak bisa dilihat siapa pun; pengguna meminta password baru ke admin sekolah. */
export default function LupaPassword() {
    return (
        <div className="min-h-screen bg-[#f7f7f5] flex font-sans">
            <div className="flex-1 flex flex-col justify-center px-6 py-12 lg:flex-none lg:w-[520px] lg:px-16 bg-white border-r border-gray-200/70">
                <div className="mx-auto w-full max-w-sm">
                    <div className="flex items-center gap-3 mb-12">
                        <img src={logo} alt="Logo SIT Fithrah Insani" className="h-9 w-9" />
                        <div className="leading-tight">
                            <span className="block text-sm font-semibold text-gray-900">SIT Fithrah Insani</span>
                            <span className="block text-xs text-gray-500">Kuis & nilai siswa</span>
                        </div>
                    </div>

                    <h1 className="text-3xl font-medium text-gray-900 mb-2"><RevealText>Lupa password</RevealText></h1>
                    <p className="text-sm text-gray-500 mb-8">Demi keamanan, password lama tidak bisa dilihat siapa pun, termasuk admin. Admin sekolah bisa membuatkan password baru untuk Anda.</p>

                    <div data-card className="rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-green-800 flex gap-3">
                        <MessageCircle size={18} className="shrink-0 mt-0.5" />
                        <p>Kirim pesan ke admin sekolah berisi <span className="font-medium">nama</span> dan <span className="font-medium">email akun</span> Anda, lalu tunggu password sementara dikirimkan.</p>
                    </div>

                    <ol className="mt-8 space-y-5 lg:hidden">
                        {STEPS.map(([title, desc], i) => <Step key={title} n={i + 1} title={title} desc={desc} />)}
                    </ol>

                    <Link to="/" className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-[#1b6d39] hover:underline">
                        <ArrowLeft size={15} /> Kembali ke halaman masuk
                    </Link>
                </div>
            </div>

            <div className="hidden lg:flex flex-1 items-center justify-center p-16">
                <div className="w-full max-w-md">
                    <h2 className="text-4xl font-medium text-gray-900 leading-[1.1] mb-10">
                        <RevealText>Mendapatkan password baru</RevealText>
                    </h2>
                    <ol className="space-y-6">
                        {STEPS.map(([title, desc], i) => <Step key={title} n={i + 1} title={title} desc={desc} />)}
                    </ol>
                </div>
            </div>
        </div>
    );
}

function Step({ n, title, desc }) {
    return (
        <li data-card className="flex gap-4">
            <span className="h-7 w-7 shrink-0 rounded-full border border-gray-300 text-xs text-gray-600 flex items-center justify-center tabular-nums">{n}</span>
            <div>
                <div className="text-sm font-medium text-gray-900">{title}</div>
                <p className="mt-1 text-sm text-gray-500">{desc}</p>
            </div>
        </li>
    );
}
