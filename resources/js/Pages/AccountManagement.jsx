import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import AdminLayout from '../Layouts/AdminLayout';
import { Loader2, Search, ShieldCheck } from 'lucide-react';
import { RevealText } from '../motion';
import Pagination from '../Components/Pagination';

const PER_PAGE = 15;

const dateLabel = (iso) => {
    const d = iso ? new Date(iso) : null;
    return d && !isNaN(d) ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
};

const isStaff = (u) => u.role === 'guru' || u.role === 'superadmin';

const CONFIRM = {
    guru: (u) => `Jadikan "${u.name}" guru?\n\nAkun ini bisa membuat kuis, mengelola siswa, dan melihat nilai semua siswa.`,
    superadmin: (u) => `Jadikan "${u.name}" superadmin?\n\nSuperadmin adalah akun sistem: mengelola akun, master data, dan data siswa, tetapi tidak bisa membuat kuis.`,
    orang_tua: (u) => `Cabut akses "${u.name}"?\n\nAkun ini kembali menjadi akun biasa (orang tua). Kuis yang sudah dibuat tetap ada.`,
};

/** Halaman khusus superadmin (akun sistem): mengangkat dan mencabut guru. */
export default function AccountManagement() {
    const me = JSON.parse(localStorage.getItem('user') || '{}');
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState(null);
    const [view, setView] = useState('guru');
    const [search, setSearch] = useState('');
    const [savingId, setSavingId] = useState(null);
    const [page, setPage] = useState(1);

    const load = () => {
        setLoading(true);
        axios.get('/api/accounts')
            .then(res => { setUsers(Array.isArray(res.data) ? res.data : []); setError(''); })
            .catch(err => setError(err.response?.status === 403
                ? 'Halaman ini khusus superadmin.'
                : 'Gagal memuat daftar akun.'))
            .finally(() => setLoading(false));
    };

    useEffect(load, []);

    const staff = users.filter(isStaff);
    const teachers = staff.filter(u => u.role === 'guru');
    const others = users.filter(u => !isStaff(u));
    const unlinked = others.filter(u => !(u.children || []).length).length;

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (view === 'guru' ? staff : others).filter(u => !q
            || u.name.toLowerCase().includes(q)
            || (u.email || '').toLowerCase().includes(q)
            || (u.children || []).some(c => c.name.toLowerCase().includes(q)));
    }, [users, view, search]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const currentPage = Math.min(page, totalPages);
    const firstNo = (currentPage - 1) * PER_PAGE;
    const pageItems = filtered.slice(firstNo, firstNo + PER_PAGE);

    const changeAccess = async (u, access) => {
        if (!window.confirm(`${CONFIRM[access](u)}\n\nAkun ini akan keluar dari semua perangkat dan perlu masuk lagi.`)) return;
        setSavingId(u.id);
        setNotice(null);
        try {
            await axios.put(`/api/accounts/${u.id}/access`, { access });
            setNotice({ ok: true, text: `Akses ${u.name} diperbarui. Minta yang bersangkutan masuk lagi.` });
            load();
        } catch (err) {
            setNotice({ ok: false, text: err.response?.data?.message || 'Gagal mengubah akses akun.' });
        } finally {
            setSavingId(null);
        }
    };

    const actions = (u) => {
        if (u.id === me.id) return <span className="text-xs text-gray-400">Akun Anda</span>;
        const current = u.role;
        const btn = (access, label, tone = 'default') => (
            <button
                key={access}
                type="button"
                disabled={savingId === u.id}
                onClick={() => changeAccess(u, access)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 whitespace-nowrap ${tone === 'danger'
                    ? 'text-red-600 border-red-200 hover:bg-red-50'
                    : tone === 'primary' ? 'text-white bg-[#1b6d39] border-[#1b6d39] hover:bg-[#14532b]' : 'text-gray-700 border-gray-200 hover:bg-gray-50'}`}
            >
                {label}
            </button>
        );
        return (
            <div className="flex flex-wrap gap-1.5 md:justify-end">
                {current === 'orang_tua' && btn('guru', 'Jadikan guru', 'primary')}
                {current === 'guru' && btn('superadmin', 'Jadikan superadmin')}
                {current === 'superadmin' && btn('guru', 'Jadikan guru')}
                {current === 'guru' && btn('orang_tua', 'Cabut akses guru', 'danger')}
                {current === 'superadmin' && btn('orang_tua', 'Cabut akses', 'danger')}
            </div>
        );
    };

    const detail = (u) => (u.role === 'superadmin'
        ? <span className="text-sm text-gray-400">Akun sistem</span>
        : u.role === 'guru'
        ? <span className="text-sm text-gray-600">{u.quizzes_count} kuis dibuat</span>
        : (u.children || []).length ? (
            <div className="flex flex-wrap gap-1.5">
                {u.children.map(c => (
                    <span key={c.id} className="bg-green-50 text-green-800 border border-green-100 px-2 py-0.5 rounded-md text-xs font-medium">
                        {c.name}{c.student_class?.name ? ` (${c.student_class.name})` : ''}
                    </span>
                ))}
            </div>
        ) : <span className="inline-block bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 rounded-md text-xs font-medium">Belum menautkan anak</span>);

    const nameCell = (u) => (
        <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-gray-900 break-words">{u.name}</span>
            {u.role === 'superadmin' && (
                <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-100 px-1.5 py-0.5 rounded text-[11px] font-semibold">
                    <ShieldCheck size={11} /> Superadmin
                </span>
            )}
        </div>
    );

    return (
        <AdminLayout>
            <div className="mb-6 sm:mb-8">
                <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-1"><RevealText>Kelola akun</RevealText></h1>
                <p className="text-sm text-gray-500">Guru baru mendaftar seperti biasa, lalu diangkat menjadi guru dari halaman ini.</p>
            </div>

            {loading && !users.length ? (
                <div className="flex justify-center p-10"><Loader2 className="animate-spin text-[#1b6d39]" size={32} /></div>
            ) : error ? (
                <p className="bg-white rounded-xl border border-gray-200/70 p-6 text-sm text-red-600">{error}</p>
            ) : (<>
                <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
                    {[['Guru', teachers.length], ['Akun orang tua', others.length], ['Belum menautkan anak', unlinked]].map(([label, value]) => (
                        <div key={label} className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200/70">
                            <div className="text-xs sm:text-sm text-gray-500">{label}</div>
                            <div className="mt-3 text-2xl sm:text-3xl font-medium text-gray-900 tabular-nums leading-none">{value}</div>
                        </div>
                    ))}
                </div>

                {notice && (
                    <p role="status" className={`mb-4 text-sm font-medium rounded-xl px-3 py-2 border ${notice.ok ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-600 border-red-100'}`}>{notice.text}</p>
                )}

                <div className="inline-flex bg-gray-100 rounded-lg p-1 mb-4" role="tablist" aria-label="Jenis akun">
                    {[['guru', 'Guru & admin', staff.length], ['lainnya', 'Orang tua & pendaftar', others.length]].map(([key, label, count]) => (
                        <button
                            key={key}
                            type="button"
                            role="tab"
                            aria-selected={view === key}
                            onClick={() => { setView(key); setPage(1); }}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${view === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            {label}
                            <span className={`ml-1.5 text-xs tabular-nums ${view === key ? 'text-gray-500' : 'text-gray-400'}`}>{count}</span>
                        </button>
                    ))}
                </div>

                <div className="bg-white rounded-xl border border-gray-200/70 p-3 sm:p-4 mb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-between">
                        <label className="relative flex-1 sm:max-w-xs">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                placeholder="Cari nama, email, atau anak"
                                aria-label="Cari akun"
                                className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 focus:outline-none"
                            />
                        </label>
                        <p className="text-xs sm:text-sm text-gray-500">
                            {filtered.length ? `Menampilkan ${firstNo + 1}–${firstNo + pageItems.length} dari ${filtered.length} akun` : '0 akun'}
                        </p>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden">
                    <ul className="md:hidden divide-y divide-gray-100">
                        {pageItems.length ? pageItems.map(u => (
                            <li key={u.id} className="p-4 space-y-2">
                                {nameCell(u)}
                                <div className="text-xs text-gray-500 break-all">{u.email} · daftar {dateLabel(u.created_at)}</div>
                                {detail(u)}
                                {actions(u)}
                            </li>
                        )) : <li className="p-8 text-center text-gray-400 text-sm">Tidak ada akun yang cocok.</li>}
                    </ul>

                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm text-left text-gray-500">
                            <thead className="text-xs text-gray-700 bg-gray-50 border-b border-gray-100">
                                <tr>
                                    <th scope="col" className="px-4 lg:px-6 py-4 w-12">No</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4">Nama</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4">Email</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 min-w-[180px]">{view === 'guru' ? 'Kuis' : 'Anak (Kelas)'}</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 whitespace-nowrap">Terdaftar</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 text-right">Akses</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pageItems.length ? pageItems.map((u, i) => (
                                    <tr key={u.id} className="bg-white border-b border-gray-50 hover:bg-gray-50/50">
                                        <td className="px-4 lg:px-6 py-4 text-gray-400">{firstNo + i + 1}</td>
                                        <td className="px-4 lg:px-6 py-4">{nameCell(u)}</td>
                                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">{u.email}</td>
                                        <td className="px-4 lg:px-6 py-4">{detail(u)}</td>
                                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">{dateLabel(u.created_at)}</td>
                                        <td className="px-4 lg:px-6 py-4">{actions(u)}</td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-400">Tidak ada akun yang cocok.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} label="Halaman daftar akun" />
                </div>
            </>)}
        </AdminLayout>
    );
}
