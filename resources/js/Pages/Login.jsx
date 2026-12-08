import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, Loader2 } from 'lucide-react';
import PasswordInput from '../Components/PasswordInput';
import logo from '../logo';
import { RevealText } from '../motion';

export default function Login() {
    const navigate = useNavigate();
    const [isRegister, setIsRegister] = useState(false);
    const [loading, setLoading] = useState(false);

    const [formData, setFormData] = useState({ name: '', email: '', password: '' });

    useEffect(() => {
        if (localStorage.getItem('token')) {
            navigate('/dashboard');
        }
    }, [navigate]);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const url = isRegister ? '/api/register' : '/api/login';
            const response = await axios.post(url, formData);

            localStorage.setItem('token', response.data.access_token);
            localStorage.setItem('user', JSON.stringify(response.data.user));

            navigate('/dashboard');
        } catch (error) {
            alert(error.response?.data?.message || 'Email atau password salah');
        } finally {
            setLoading(false);
        }
    };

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

                    <h1 className="text-3xl font-medium text-gray-900 mb-2">
                        <RevealText>{isRegister ? 'Daftar akun orang tua' : 'Masuk'}</RevealText>
                    </h1>
                    <p className="text-sm text-gray-500 mb-8">
                        {isRegister ? 'Akun guru dibuatkan oleh pihak sekolah.' : 'Untuk guru dan orang tua siswa.'}
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {isRegister && (
                            <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1.5">Nama lengkap</label>
                                <input type="text" name="name" required placeholder="Misal: Bu Siti atau Pak Budi" onChange={handleChange} className="w-full bg-white border border-gray-200 rounded-lg px-3.5 h-11 text-sm focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none transition-colors" />
                            </div>
                        )}
                        <div>
                            <label className="block text-sm font-medium text-gray-900 mb-1.5">Email</label>
                            <input type="email" name="email" required placeholder="email@contoh.com" onChange={handleChange} className="w-full bg-white border border-gray-200 rounded-lg px-3.5 h-11 text-sm focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none transition-colors" />
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="block text-sm font-medium text-gray-900">Password</label>
                                {!isRegister && (
                                    <Link to="/lupa-password" className="text-sm font-medium text-[#1b6d39] hover:underline">Lupa password?</Link>
                                )}
                            </div>
                            <PasswordInput name="password" required placeholder="Minimal 6 karakter" autoComplete={isRegister ? 'new-password' : 'current-password'} onChange={handleChange} className="w-full bg-white border border-gray-200 rounded-lg px-3.5 h-11 text-sm focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none transition-colors" />
                        </div>

                        <button type="submit" disabled={loading} className="w-full bg-[#1b6d39] hover:bg-[#14532b] active:scale-[0.98] text-white text-sm font-medium rounded-lg h-11 flex justify-center items-center gap-2 transition-[background-color,transform] disabled:opacity-60">
                            {loading ? <Loader2 className="animate-spin" size={18} /> : (isRegister ? 'Daftar' : <>Masuk <ArrowRight size={16} /></>)}
                        </button>
                    </form>

                    <p className="mt-6 text-sm text-gray-500">
                        {isRegister ? 'Sudah punya akun? ' : 'Orang tua belum punya akun? '}
                        <button onClick={() => setIsRegister(!isRegister)} className="font-medium text-[#1b6d39] hover:underline">
                            {isRegister ? 'Masuk' : 'Daftar'}
                        </button>
                    </p>
                </div>
            </div>

            <div className="hidden lg:flex flex-1 items-center justify-center p-16">
                <div className="w-full max-w-md">
                    <h2 className="text-4xl font-medium text-gray-900 leading-[1.1] mb-10">
                        <RevealText>Kuis per materi untuk siswa SIT Fithrah Insani</RevealText>
                    </h2>
                    <ol className="space-y-6">
                        {[
                            ['Guru menulis kisi-kisi materi', 'Soal disusun Gemini hanya dari kisi-kisi itu, lalu ditinjau guru sebelum dibuka.'],
                            ['Siswa masuk dengan nama dan NIS', 'Cukup buka tautan atau kode kuis dari guru, tanpa akun.'],
                            ['Nilai dibaca per materi', 'Materi di bawah KKM 70 ditandai dan bisa dibuatkan latihan ulang.'],
                        ].map(([title, desc], i) => (
                            <li key={title} className="flex gap-4">
                                <span className="h-7 w-7 shrink-0 rounded-full border border-gray-300 text-xs text-gray-600 flex items-center justify-center tabular-nums">{i + 1}</span>
                                <div>
                                    <div className="text-sm font-medium text-gray-900">{title}</div>
                                    <p className="mt-1 text-sm text-gray-500">{desc}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </div>
    );
}