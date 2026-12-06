import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import AdminLayout from '../Layouts/AdminLayout';
import { Book, Users, Trash2, Plus, Loader2 } from 'lucide-react';
import { LEVELS, ROMBELS, classLevel } from '../format';
import { RevealText } from '../motion';

export default function MasterData() {
    const [subjects, setSubjects] = useState([]);
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);

    const [newSubject, setNewSubject] = useState('');
    const [newClass, setNewClass] = useState({ level: '', rombel: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);
    // Pesan di bawah form (pengganti alert) + item baru disorot supaya terlihat berhasil
    const [notice, setNotice] = useState({ subject: null, class: null });
    const [highlightId, setHighlightId] = useState(null);
    const highlightRef = useRef(null);

    useEffect(() => {
        if (highlightId && highlightRef.current) {
            highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        if (!highlightId) return;
        const t = setTimeout(() => setHighlightId(null), 4000);
        return () => clearTimeout(t);
    }, [highlightId, subjects, classes]);

    const errorText = (error, fallback) => {
        if (error.response?.status === 403) return 'Hanya akun guru yang bisa menambah atau menghapus data ini.';
        const errors = error.response?.data?.errors;
        return errors ? Object.values(errors).flat()[0] : (error.response?.data?.message || fallback);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const response = await axios.get('/api/master-data');
            setSubjects(response.data.subjects);
            setClasses(response.data.classes);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddSubject = async (e) => {
        e.preventDefault();
        if (!newSubject.trim()) return;
        setIsSubmitting(true);
        setNotice(n => ({ ...n, subject: null }));
        try {
            const { data } = await axios.post('/api/master-data/subjects', { name: newSubject.trim() });
            setNewSubject('');
            await fetchData();
            setHighlightId(`s${data.id}`);
            setNotice(n => ({ ...n, subject: { ok: true, text: `Mata pelajaran "${data.name}" berhasil ditambahkan.` } }));
        } catch (error) {
            setNotice(n => ({ ...n, subject: { ok: false, text: errorText(error, 'Gagal menambahkan mata pelajaran.') } }));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteSubject = async (id) => {
        if (!confirm('Hapus mata pelajaran ini?')) return;
        try {
            await axios.delete(`/api/master-data/subjects/${id}`);
            fetchData();
        } catch (error) {
            setNotice(n => ({ ...n, subject: { ok: false, text: errorText(error, 'Gagal menghapus mata pelajaran.') } }));
        }
    };

    const handleAddClass = async (e) => {
        e.preventDefault();
        if (!newClass.level || !newClass.rombel) return;
        setIsSubmitting(true);
        setNotice(n => ({ ...n, class: null }));
        try {
            const { data } = await axios.post('/api/master-data/classes', newClass);
            setNewClass(c => ({ ...c, rombel: '' }));
            await fetchData();
            setHighlightId(`c${data.id}`);
            setNotice(n => ({ ...n, class: { ok: true, text: `Kelas ${data.name} berhasil ditambahkan.` } }));
        } catch (error) {
            setNotice(n => ({ ...n, class: { ok: false, text: errorText(error, 'Gagal menambahkan kelas.') } }));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteClass = async (id) => {
        if (!confirm('Hapus kelas ini?')) return;
        try {
            await axios.delete(`/api/master-data/classes/${id}`);
            fetchData();
        } catch (error) {
            setNotice(n => ({ ...n, class: { ok: false, text: errorText(error, 'Gagal menghapus kelas.') } }));
        }
    };

    const classesByLevel = LEVELS
        .map(level => ({ level, items: classes.filter(c => classLevel(c) === level) }))
        .filter(g => g.items.length > 0);
    const otherClasses = classes.filter(c => !LEVELS.includes(classLevel(c)));
    const Notice = ({ value }) => value ? (
        <p role="status" className={`-mt-4 mb-4 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 border ${value.ok ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-600 border-red-100'}`}>{value.text}</p>
    ) : null;
    const isNew = (key) => highlightId === key;
    const selectCls = 'bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:border-[#1b6d39] focus:outline-none focus:ring-1 focus:ring-[#1b6d39] text-xs sm:text-sm font-medium';

    return (
        <AdminLayout>
            
            <div className="mb-6 sm:mb-8">
                <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-1"><RevealText>Master Data</RevealText></h1>
                <p className="text-sm sm:text-base text-gray-500">Kelola daftar Mata Pelajaran dan Kelas untuk form kuis.</p>
            </div>

            {loading ? (
                <div className="flex justify-center items-center py-20">
                    <Loader2 className="animate-spin text-[#1b6d39]" size={40} />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
                    
                    {/* Mata Pelajaran */}
                    <div className="bg-white rounded-xl border border-gray-200/70 p-4 sm:p-6">
                        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-50">
                            <div className="bg-blue-50 text-gray-400 p-2.5 rounded-xl"><Book size={22} /></div>
                            <h2 className="text-lg sm:text-xl font-semibold text-gray-900"><RevealText>Mata Pelajaran</RevealText></h2>
                        </div>

                        <form onSubmit={handleAddSubject} className="flex flex-col sm:flex-row gap-2 mb-6">
                            <input 
                                type="text" 
                                value={newSubject}
                                onChange={(e) => setNewSubject(e.target.value)}
                                placeholder="Tambah Mapel Baru..." 
                                className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 focus:outline-none focus:ring-1 focus:ring-[#1b6d39] text-xs sm:text-sm font-medium"
                            />
                            <button disabled={isSubmitting} type="submit" className="bg-[#1b6d39] hover:bg-[#14532b] text-white px-5 py-2.5 rounded-lg flex items-center justify-center gap-1.5 font-semibold transition-colors text-xs sm:text-sm shrink-0 disabled:opacity-60">
                                {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} {isSubmitting ? 'Menyimpan...' : 'Tambah'}
                            </button>
                        </form>
                        <Notice value={notice.subject} />

                        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                            {subjects.map(subject => (
                                <div key={subject.id} ref={isNew(`s${subject.id}`) ? highlightRef : null} className={`flex justify-between items-center p-3 rounded-xl border transition-colors ${isNew(`s${subject.id}`) ? 'bg-green-50 border-green-300' : 'border-gray-100 hover:bg-gray-50'}`}>
                                    <span className="font-medium text-gray-700 text-xs sm:text-sm">{subject.name}</span>
                                    <button onClick={() => handleDeleteSubject(subject.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1.5 rounded-lg hover:bg-red-50">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))}
                            {subjects.length === 0 && <div className="text-center text-gray-400 py-6 text-sm font-medium">Belum ada data</div>}
                        </div>
                    </div>

                    {/* Kelas */}
                    <div className="bg-white rounded-xl border border-gray-200/70 p-4 sm:p-6">
                        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-50">
                            <div className="bg-orange-50 text-gray-400 p-2.5 rounded-xl"><Users size={22} /></div>
                            <h2 className="text-lg sm:text-xl font-semibold text-gray-900"><RevealText>Kelas</RevealText></h2>
                        </div>

                        <form onSubmit={handleAddClass} className="flex flex-col sm:flex-row gap-2 mb-6">
                            <select aria-label="Level" required value={newClass.level} onChange={(e) => setNewClass(c => ({ ...c, level: e.target.value }))} className={`flex-1 ${selectCls}`}>
                                <option value="">-- Level --</option>
                                {LEVELS.map(l => <option key={l} value={l}>Level {l}</option>)}
                            </select>
                            <select aria-label="Rombel" required value={newClass.rombel} onChange={(e) => setNewClass(c => ({ ...c, rombel: e.target.value }))} className={`flex-1 ${selectCls}`}>
                                <option value="">-- Rombel --</option>
                                {ROMBELS.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                            <button disabled={isSubmitting} type="submit" className="bg-[#1b6d39] hover:bg-[#14532b] text-white px-5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 font-semibold transition-colors text-xs sm:text-sm shrink-0 disabled:opacity-60">
                                {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} {isSubmitting ? 'Menyimpan...' : 'Tambah'}
                            </button>
                        </form>
                        <Notice value={notice.class} />

                        <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                            {[...classesByLevel, ...(otherClasses.length ? [{ level: null, items: otherClasses }] : [])].map(group => (
                                <div key={group.level ?? 'lain'}>
                                    <div className="text-xs font-medium text-gray-400 mb-2">{group.level ? `Level ${group.level}` : 'Lainnya'}</div>
                                    <div className="flex flex-wrap gap-2">
                                        {group.items.map(cls => (
                                            <div key={cls.id} ref={isNew(`c${cls.id}`) ? highlightRef : null} className={`flex items-center gap-1 pl-3 pr-1 py-1 rounded-xl border transition-colors ${isNew(`c${cls.id}`) ? 'bg-orange-50 border-orange-300' : 'border-gray-100 hover:bg-gray-50'}`}>
                                                <span className="font-medium text-gray-700 text-xs sm:text-sm">{cls.name}</span>
                                                <button onClick={() => handleDeleteClass(cls.id)} aria-label={`Hapus kelas ${cls.name}`} className="text-gray-400 hover:text-red-500 transition-colors p-1.5 rounded-lg hover:bg-red-50">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                            {classes.length === 0 && <div className="text-center text-gray-400 py-6 text-sm font-medium">Belum ada data</div>}
                        </div>
                    </div>

                </div>
            )}
        </AdminLayout>
    );
}