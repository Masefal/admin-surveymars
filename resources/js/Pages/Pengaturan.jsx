import React, { useState } from 'react';
import axios from 'axios';
import AdminLayout from '../Layouts/AdminLayout';
import { User, Lock, CheckCircle2 } from 'lucide-react';
import PasswordInput from '../Components/PasswordInput';
import { RevealText } from '../motion';

export default function Pengaturan() {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const initial = (user.name || 'Admin').charAt(0).toUpperCase();

    const [formData, setFormData] = useState({
        name: user.name || '',
        email: user.email || '',
        current_password: '',
        new_password: ''
    });

    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [isEditingPassword, setIsEditingPassword] = useState(false);
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        try {
            const response = await axios.post('/api/profile/update', formData);
            localStorage.setItem('user', JSON.stringify(response.data.user));
            alert('Profil berhasil diperbarui');
            window.location.reload(); 
        } catch (error) {
            alert(error.response?.data?.error || error.response?.data?.message || 'Terjadi kesalahan saat menyimpan.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AdminLayout>
            <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-6 sm:mb-8"><RevealText>Pengaturan</RevealText></h1>

            <div className="bg-white rounded-xl border border-gray-200/70 p-5 sm:p-6 max-w-2xl">
                <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
                    <div className="h-12 w-12 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center font-medium text-lg shrink-0">{initial}</div>
                    <div>
                        <h2 className="text-base font-medium text-gray-900"><RevealText>{user.name}</RevealText></h2>
                        <p className="text-gray-500 text-sm">{user.email} · <span className="capitalize">{(user.role || 'guru').replace('_', ' ')}</span></p>
                    </div>
                </div>

                <div className="divide-y divide-gray-100">
                    <div className="py-4">
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <div className="flex items-center">
                                                                <div>
                                    <div className="font-medium text-gray-900 text-sm">Nama dan email</div>
                                    <div className="text-sm text-gray-500">Yang tampil di aplikasi dan dipakai untuk masuk</div>
                                </div>
                            </div>
                            <button onClick={() => setIsEditingProfile(!isEditingProfile)} className="text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 px-3 h-8 rounded-lg transition-colors">
                                {isEditingProfile ? 'Tutup' : 'Ubah'}
                            </button>
                        </div>
                        {isEditingProfile && (
                            <div className="mt-4 space-y-3 pt-3 border-t border-gray-200/60">
                                <div>
                                    <label className="text-xs font-medium text-gray-500">Nama lengkap</label>
                                    <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 outline-none focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 text-sm mt-1" />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-gray-500">Email</label>
                                    <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 outline-none focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 text-sm mt-1" />
                                </div>
                            </div>
                        )}
                    </div>
                    
                    <div className="py-4">
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <div className="flex items-center">
                                                                <div>
                                    <div className="font-medium text-gray-900 text-sm">Password</div>
                                    <div className="text-sm text-gray-500">Minimal 6 karakter</div>
                                </div>
                            </div>
                            <button onClick={() => setIsEditingPassword(!isEditingPassword)} className="text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 px-3 h-8 rounded-lg transition-colors">
                                {isEditingPassword ? 'Tutup' : 'Ubah'}
                            </button>
                        </div>
                        {isEditingPassword && (
                            <div className="mt-4 space-y-3 pt-3 border-t border-gray-200/60">
                                <div>
                                    <label className="text-xs font-medium text-gray-500">Password lama</label>
                                    <PasswordInput placeholder="Password lama" autoComplete="current-password" value={formData.current_password} onChange={(e) => setFormData({...formData, current_password: e.target.value})} wrapperClassName="mt-1" className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 outline-none focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 text-sm" />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-gray-500">Password baru</label>
                                    <PasswordInput placeholder="Minimal 6 karakter" autoComplete="new-password" value={formData.new_password} onChange={(e) => setFormData({...formData, new_password: e.target.value})} wrapperClassName="mt-1" className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 outline-none focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 text-sm" />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                
                {(isEditingProfile || isEditingPassword) && (
                    <div className="mt-6 sm:mt-8 flex justify-end">
                        <button onClick={handleSave} disabled={saving} className="w-full sm:w-auto bg-[#1b6d39] text-white px-6 py-3 rounded-lg font-medium hover:bg-[#14532b] transition-colors flex items-center justify-center gap-2 disabled:bg-gray-400 text-sm shadow-sm">
                            {saving ? 'Menyimpan…' : 'Simpan perubahan'}
                        </button>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}