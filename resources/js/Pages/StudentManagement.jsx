import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import AdminLayout from '../Layouts/AdminLayout';
import { Users, Loader2, BarChart2, Plus, X, Pencil, Trash2, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { NeedsAttentionNote, PASSING_PERCENT } from '../Components/MaterialPerformance';
import { nisInput, classLevel } from '../format';
import ClassPicker from '../Components/ClassPicker';
import ParentAccounts from '../Components/ParentAccounts';
import { RevealText } from '../motion';

const EMPTY_FORM = { name: '', nisn: '', student_class_id: '' };
const PER_PAGE = 15;
const CLASS_KEY = 'kelolaSiswa.kelas';

const readSaved = () => { try { return localStorage.getItem(CLASS_KEY) || ''; } catch { return ''; } };
const saveClass = (v) => { try { localStorage.setItem(CLASS_KEY, v); } catch { /* abaikan */ } };

export default function StudentManagement() {
    const [students, setStudents] = useState([]);
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    // null = tambah siswa baru; berisi id = sedang mengubah siswa tersebut
    const [editingId, setEditingId] = useState(null);
    const [formError, setFormError] = useState('');
    const [deletingId, setDeletingId] = useState(null);

    const [formData, setFormData] = useState(EMPTY_FORM);
    // Tampilan per kelas: 'all' = semua kelas, selain itu id kelas
    const [activeClass, setActiveClass] = useState(readSaved);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    // 'siswa' = daftar siswa, 'ortu' = akun orang tua yang sudah mendaftar
    const [view, setView] = useState('siswa');

    const fetchData = async () => {
        setLoading(true);
        try {
            const studentRes = await axios.get('/api/students');
            const studentData = studentRes.data;
            if (Array.isArray(studentData)) {
                setStudents(studentData);
            } else if (studentData && Array.isArray(studentData.data)) {
                setStudents(studentData.data);
            } else {
                setStudents([]);
            }

            const masterRes = await axios.get('/api/master-data');
            const masterData = masterRes.data;
            if (masterData && Array.isArray(masterData.classes)) {
                setClasses(masterData.classes);
            } else if (Array.isArray(masterData)) {
                setClasses(masterData);
            } else {
                setClasses([]);
            }
        } catch (error) {
            console.error("Gagal mengambil data:", error);
            setStudents([]);
            setClasses([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Hanya kelas yang punya siswa, diurutkan per level lalu nama (4A, 4B, ... 4I)
    const classTabs = useMemo(() => {
        const counts = new Map();
        students.forEach(s => counts.set(String(s.student_class_id), (counts.get(String(s.student_class_id)) || 0) + 1));
        return classes
            .filter(c => counts.has(String(c.id)))
            .map(c => ({ id: String(c.id), name: c.name, level: Number(classLevel(c)) || 0, count: counts.get(String(c.id)) }))
            .sort((a, b) => (a.level - b.level) || a.name.localeCompare(b.name));
    }, [students, classes]);

    // Kelas dikelompokkan per tingkat: Kelas 2 -> 2A, 2B, ...; Kelas 4 -> 4A, ...
    const levelTabs = useMemo(() => {
        const map = new Map();
        classTabs.forEach(t => {
            if (!map.has(t.level)) map.set(t.level, { level: t.level, count: 0, classes: [] });
            const g = map.get(t.level);
            g.count += t.count;
            g.classes.push(t);
        });
        return [...map.values()];
    }, [classTabs]);

    // activeClass: 'all' = semua kelas, 'lvl:N' = semua rombel di tingkat N, selain itu id kelas
    const activeLevel = activeClass.startsWith('lvl:')
        ? Number(activeClass.slice(4))
        : classTabs.find(t => t.id === activeClass)?.level ?? null;
    const activeLevelTab = levelTabs.find(g => g.level === activeLevel);
    const isSingleClass = classTabs.some(t => t.id === activeClass);

    // Pilihan kelas yang tersimpan tidak valid lagi (kelas kosong/dihapus) -> pakai tingkat pertama
    useEffect(() => {
        if (loading) return;
        const valid = activeClass === 'all' || isSingleClass || (activeClass.startsWith('lvl:') && activeLevelTab);
        if (!valid) {
            setActiveClass(levelTabs[0] ? `lvl:${levelTabs[0].level}` : 'all');
        }
    }, [loading, activeClass, isSingleClass, activeLevelTab, levelTabs]);

    const chooseClass = (id) => { setActiveClass(id); saveClass(id); setPage(1); };

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        const qDigits = q.replace(/\D/g, '');
        return students
            .filter(s => activeClass === 'all'
                || (isSingleClass ? String(s.student_class_id) === activeClass
                    : (activeLevelTab?.classes || []).some(t => t.id === String(s.student_class_id))))
            .filter(s => !q
                || s.name.toLowerCase().includes(q)
                || (qDigits && String(s.nisn || '').replace(/\D/g, '').includes(qDigits)))
            .sort((a, b) => !isSingleClass
                ? ((a.student_class?.name || '').localeCompare(b.student_class?.name || '') || a.name.localeCompare(b.name))
                : a.name.localeCompare(b.name));
    }, [students, activeClass, search, isSingleClass, activeLevelTab]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const currentPage = Math.min(page, totalPages);
    const pageItems = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
    const firstNo = filtered.length ? (currentPage - 1) * PER_PAGE + 1 : 0;
    const lastNo = Math.min(currentPage * PER_PAGE, filtered.length);
    const emptyText = search ? `Tidak ada siswa yang cocok dengan "${search}".` : 'Belum ada siswa di kelas ini.';

    const openAdd = () => {
        setEditingId(null);
        // Tambah siswa langsung ke kelas yang sedang dibuka
        setFormData({ ...EMPTY_FORM, student_class_id: isSingleClass ? activeClass : '' });
        setFormError('');
        setShowModal(true);
    };

    const openEdit = (student) => {
        setEditingId(student.id);
        setFormData({ name: student.name, nisn: student.nisn || '', student_class_id: student.student_class_id });
        setFormError('');
        setShowModal(true);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: name === 'nisn' ? nisInput(value) : value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!/^[0-9]+(\.[0-9]+)*$/.test(formData.nisn)) {
            setFormError('NIS hanya berisi angka dan titik, contoh 2324.01.003.');
            return;
        }
        if (!formData.student_class_id) {
            setFormError('Pilih level dan kelas siswa.');
            return;
        }
        setSubmitting(true);
        setFormError('');

        try {
            if (editingId) {
                await axios.put(`/api/students/${editingId}`, formData);
            } else {
                await axios.post('/api/students', formData);
            }
            setShowModal(false);
            setFormData(EMPTY_FORM);
            setEditingId(null);
            fetchData();
        } catch (error) {
            const errors = error.response?.data?.errors;
            setFormError(errors ? Object.values(errors).flat()[0] : (error.response?.data?.message || 'Gagal menyimpan data siswa.'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (student) => {
        const ok = window.confirm(
            `Hapus siswa "${student.name}"?\n\nSemua nilai dan riwayat kuis siswa ini, termasuk kuis personal khusus untuknya, ikut terhapus dan tidak bisa dikembalikan.`
        );
        if (!ok) return;
        setDeletingId(student.id);
        try {
            await axios.delete(`/api/students/${student.id}`);
            setStudents(prev => prev.filter(s => s.id !== student.id));
        } catch (error) {
            alert(error.response?.data?.message || 'Gagal menghapus siswa.');
        } finally {
            setDeletingId(null);
        }
    };

    const actionButtons = (student, compact = false) => (
        <div className="flex items-center justify-end gap-1.5">
            <Link
                to={`/students/${student.id}/report`}
                className="whitespace-nowrap inline-flex items-center gap-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 px-3 h-8 rounded-lg font-medium transition-colors text-xs"
            >
                {compact ? 'Rapor' : 'Lihat rapor'}
            </Link>
            <button
                type="button"
                onClick={() => openEdit(student)}
                aria-label={`Ubah data ${student.name}`}
                title="Ubah"
                className="p-2 rounded-lg text-gray-500 hover:text-[#1b6d39] hover:bg-green-50 transition-colors"
            >
                <Pencil size={16} />
            </button>
            <button
                type="button"
                onClick={() => handleDelete(student)}
                disabled={deletingId === student.id}
                aria-label={`Hapus ${student.name}`}
                title="Hapus"
                className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
            >
                {deletingId === student.id ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />}
            </button>
        </div>
    );

    return (
        <AdminLayout>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-1"><RevealText>Kelola siswa</RevealText></h1>
                    <p className="text-sm text-gray-500">Daftar siswa dan performa per materi. Materi dengan ketuntasan di bawah {PASSING_PERCENT}% ditandai perlu perhatian khusus.</p>
                </div>
                {view === 'siswa' && (
                    <button
                        onClick={openAdd}
                        className="bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium h-10 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm whitespace-nowrap shrink-0"
                    >
                        <Plus size={16} /> Tambah siswa
                    </button>
                )}
            </div>

            <div className="inline-flex bg-gray-100 rounded-lg p-1 mb-4" role="tablist" aria-label="Tampilan">
                {[['siswa', 'Siswa'], ['ortu', 'Akun orang tua']].map(([key, label]) => (
                    <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={view === key}
                        onClick={() => setView(key)}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${view === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {view === 'ortu' ? (
                <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden">
                    <ParentAccounts />
                </div>
            ) : (<>
            {!loading && students.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200/70 p-3 sm:p-4 mb-4 space-y-3">
                    <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Pilih tingkat kelas">
                        {[{ key: 'all', label: 'Semua kelas', count: students.length },
                          ...levelTabs.map(g => ({ key: `lvl:${g.level}`, level: g.level, label: g.level ? `Kelas ${g.level}` : 'Lainnya', count: g.count }))].map(t => {
                            const active = t.key === 'all' ? activeClass === 'all' : activeLevel === t.level;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => chooseClass(t.key)}
                                    className={`shrink-0 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${active ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                                >
                                    {t.label}
                                    <span className={`ml-1.5 text-xs tabular-nums ${active ? 'text-white/70' : 'text-gray-400'}`}>{t.count}</span>
                                </button>
                            );
                        })}
                    </div>
                    {activeLevelTab && (
                        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Pilih rombel">
                            <span className="text-xs text-gray-500 mr-1">Rombel:</span>
                            {[{ id: `lvl:${activeLevelTab.level}`, label: 'Semua', count: activeLevelTab.count },
                              ...activeLevelTab.classes.map(c => ({ id: c.id, label: c.name.replace(/^\d+\s*/, '') || c.name, count: c.count }))].map(t => (
                                <button
                                    key={t.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={activeClass === t.id}
                                    title={t.id.startsWith('lvl:') ? `Semua rombel kelas ${activeLevelTab.level}` : `Kelas ${activeLevelTab.level}${t.label}`}
                                    onClick={() => chooseClass(t.id)}
                                    className={`min-w-[2.5rem] px-2.5 py-1 rounded-md text-xs sm:text-sm font-medium border transition-colors ${activeClass === t.id ? 'bg-[#1b6d39] text-white border-[#1b6d39]' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                                >
                                    {t.label}
                                    <span className={`ml-1 text-xs tabular-nums ${activeClass === t.id ? 'text-white/70' : 'text-gray-400'}`}>{t.count}</span>
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-between">
                        <label className="relative flex-1 sm:max-w-xs">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                placeholder="Cari nama atau NIS"
                                aria-label="Cari siswa"
                                className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 focus:outline-none"
                            />
                        </label>
                        <p className="text-xs sm:text-sm text-gray-500">
                            {filtered.length ? `Menampilkan ${firstNo}–${lastNo} dari ${filtered.length} siswa` : '0 siswa'}
                        </p>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden">
                {loading ? (
                    <div className="flex justify-center items-center p-10">
                        <Loader2 className="animate-spin text-[#1b6d39]" size={32} />
                    </div>
                ) : (
                    <>
                    {/* Layar kecil: kartu per siswa supaya tidak perlu geser ke samping */}
                    <ul className="md:hidden divide-y divide-gray-100">
                        {pageItems.length > 0 ? pageItems.map((student) => (
                            <li key={student.id} className="p-4 space-y-3">
                                <div className="min-w-0">
                                    <div className="font-medium text-gray-900 break-words">{student.name}</div>
                                    <div className="text-xs text-gray-500 mt-0.5">NIS {student.nisn || '-'} · {student.student_class?.name || '-'}</div>
                                </div>
                                <NeedsAttentionNote items={student.needs_attention || []} hasData={(student.material_performance || []).length > 0} limit={2} />
                                {actionButtons(student, true)}
                            </li>
                        )) : (
                            <li className="p-8 text-center text-gray-400 text-sm">{emptyText}</li>
                        )}
                    </ul>
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm text-left text-gray-500">
                            <thead className="text-xs text-gray-700 bg-gray-50 border-b border-gray-100">
                                <tr>
                                    <th scope="col" className="px-4 lg:px-6 py-4 whitespace-nowrap w-12">No</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 whitespace-nowrap">NIS</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 whitespace-nowrap">Nama Siswa</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 whitespace-nowrap">Kelas</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 min-w-[240px]">Materi Perlu Perhatian</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pageItems.length > 0 ? (
                                    pageItems.map((student, i) => (
                                        <tr key={student.id} className="bg-white border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                                            <td className="px-4 lg:px-6 py-4 text-gray-400 whitespace-nowrap">{firstNo + i}</td>
                                            <td className="px-4 lg:px-6 py-4 font-medium text-gray-600 whitespace-nowrap">{student.nisn || '-'}</td>
                                            <td className="px-4 lg:px-6 py-4 font-medium text-gray-900 min-w-[140px]">{student.name}</td>
                                            <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                                                <span className="bg-green-50 text-green-700 px-2.5 py-1 rounded-md text-xs font-semibold border border-green-100">
                                                    {student.student_class?.name || '-'}
                                                </span>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4">
                                                <NeedsAttentionNote items={student.needs_attention || []} hasData={(student.material_performance || []).length > 0} limit={2} />
                                            </td>
                                            <td className="px-4 lg:px-6 py-4 text-right">
                                                {actionButtons(student)}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-8 text-center text-gray-400">
                                            {emptyText}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {totalPages > 1 && (
                        <nav className="flex items-center justify-between gap-2 px-4 py-3 border-t border-gray-100" aria-label="Halaman daftar siswa">
                            <button
                                type="button"
                                onClick={() => setPage(currentPage - 1)}
                                disabled={currentPage === 1}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent"
                            >
                                <ChevronLeft size={16} /> <span className="hidden sm:inline">Sebelumnya</span>
                            </button>
                            <div className="flex items-center gap-1">
                                {Array.from({ length: totalPages }, (_, n) => n + 1).map(n => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setPage(n)}
                                        aria-current={n === currentPage ? 'page' : undefined}
                                        className={`w-8 h-8 rounded-lg text-sm font-medium ${n === currentPage ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => setPage(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent"
                            >
                                <span className="hidden sm:inline">Berikutnya</span> <ChevronRight size={16} />
                            </button>
                        </nav>
                    )}
                    </>
                )}
            </div>
            </>)}

            {showModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center p-4">
                    <div role="dialog" aria-modal="true" className="bg-white w-full max-w-md rounded-2xl shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-5 border-b border-gray-100 bg-gray-50/50">
                            <h3 className="font-semibold text-gray-900 text-lg"><RevealText>{editingId ? 'Ubah Data Siswa' : 'Tambah Data Siswa'}</RevealText></h3>
                            <button onClick={() => setShowModal(false)} aria-label="Tutup" className="text-gray-400 hover:text-gray-600">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-5 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">NIS</label>
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    maxLength={20}
                                    name="nisn"
                                    value={formData.nisn}
                                    onChange={handleChange}
                                    placeholder="Contoh: 2324.01.003"
                                    required
                                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-[#1b6d39] outline-none"
                                />
                                <p className="text-xs text-gray-400 mt-1">NIS sekolah, angka dan titik sesuai daftar hadir.</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Nama Lengkap</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="Nama Siswa"
                                    required
                                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-[#1b6d39] outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Kelas</label>
                                <ClassPicker
                                    classes={classes}
                                    value={formData.student_class_id}
                                    onChange={(id) => setFormData(f => ({ ...f, student_class_id: id }))}
                                    required
                                />
                            </div>
                            {formError && <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">{formError}</p>}
                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium py-3 rounded-lg flex justify-center items-center gap-2 transition-colors disabled:opacity-50"
                                >
                                    {submitting ? <Loader2 className="animate-spin" size={20} /> : (editingId ? 'Simpan Perubahan' : 'Simpan Data')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
