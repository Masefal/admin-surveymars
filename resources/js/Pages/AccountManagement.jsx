import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate } from 'motion';
import axios from 'axios';
import AdminLayout from '../Layouts/AdminLayout';
import { AlertTriangle, Check, Copy, KeyRound, Loader2, MessageCircle, Search, ShieldCheck, X } from 'lucide-react';
import { RevealText } from '../motion';
import Pagination from '../Components/Pagination';

const PER_PAGE = 15;

const dateLabel = (iso) => {
    const d = iso ? new Date(iso) : null;
    return d && !isNaN(d) ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
};

// Email boleh terpotong ke baris baru tepat setelah @, bukan di tengah kata
const emailParts = (email = '') => {
    const at = email.indexOf('@');
    return at < 0 ? email : <>{email.slice(0, at + 1)}<wbr />{email.slice(at + 1)}</>;
};

const isStaff = (u) => u.role === 'guru' || u.role === 'superadmin';

// Kerangka jendela: latar buram, muncul halus, tutup dengan Esc atau klik di luar
function ModalShell({ label, role = 'dialog', onClose, size = 'max-w-md', children }) {
    const backdrop = useRef(null);
    const panel = useRef(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;

    // Hanya saat dibuka: animasi tidak diulang tiap halaman induk dirender ulang
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && closeRef.current();
        document.addEventListener('keydown', onKey);
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            animate(backdrop.current, { opacity: [0, 1] }, { duration: 0.2 });
            animate(panel.current, { opacity: [0, 1], y: [12, 0], scale: [0.97, 1] }, { duration: 0.3, ease: [0.22, 1, 0.36, 1] });
        }
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    return (
        <div ref={backdrop} className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-[2px] flex justify-center items-end sm:items-center p-3 sm:p-4" onClick={onClose}>
            <div ref={panel} role={role} aria-modal="true" aria-label={label}
                className={`bg-white w-full ${size} rounded-2xl border border-gray-200/70 shadow-xl overflow-hidden`}
                onClick={(e) => e.stopPropagation()}>
                {children}
            </div>
        </div>
    );
}

// Password baru hanya ditampilkan sekali, siap diteruskan lewat WA
function TempPasswordModal({ result, onClose }) {
    const [copied, setCopied] = useState('');
    const { user, password } = result;
    const message = [
        `Assalamu'alaikum, ${user.name}. Password akun Kuis SIT Fithrah Insani Anda sudah dibuatkan yang baru.`,
        '',
        `Email: ${user.email}`,
        `Password sementara: ${password}`,
        '',
        `Silakan masuk di ${window.location.origin}, lalu ganti password di menu Pengaturan.`,
    ].join('\n');

    const copy = async (text, key) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(key);
            setTimeout(() => setCopied(''), 2000);
        } catch {
            window.prompt('Salin teks berikut:', text);
        }
    };

    return (
        <ModalShell label="Password sementara" onClose={onClose}>
            <div className="flex items-start gap-3 p-5 pb-4">
                <span className="h-10 w-10 shrink-0 rounded-full bg-green-50 text-[#1b6d39] flex items-center justify-center"><KeyRound size={18} /></span>
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900">Password sementara dibuat</h3>
                    <p className="text-sm text-gray-500 break-words">Untuk <span className="font-medium text-gray-800">{user.name}</span> · {user.email}</p>
                </div>
                <button onClick={onClose} aria-label="Tutup" className="-mr-1 -mt-1 p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"><X size={18} /></button>
            </div>

            <div className="px-5 space-y-3">
                <div className="flex items-stretch rounded-xl border border-gray-200 bg-gray-50 overflow-hidden">
                    <code className="flex-1 px-4 py-3 font-mono text-lg tracking-wider text-gray-900 select-all break-all">{password}</code>
                    <button type="button" onClick={() => copy(password, 'pw')}
                        className={`px-4 border-l border-gray-200 text-sm font-medium inline-flex items-center gap-1.5 transition-colors ${copied === 'pw' ? 'text-[#1b6d39] bg-green-50' : 'text-gray-700 hover:bg-white'}`}>
                        {copied === 'pw' ? <><Check size={15} /> Tersalin</> : <><Copy size={15} /> Salin</>}
                    </button>
                </div>
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                    Hanya tampil sekali. Kirimkan ke pemilik akun dan minta mereka menggantinya di menu Pengaturan.
                </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2 p-5">
                <button type="button" onClick={() => copy(message, 'msg')}
                    className="sm:flex-1 h-11 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 inline-flex justify-center items-center gap-1.5">
                    {copied === 'msg' ? <><Check size={15} /> Pesan tersalin</> : <><Copy size={15} /> Salin pesan</>}
                </button>
                <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"
                    className="sm:flex-1 bg-[#1b6d39] hover:bg-[#14532b] active:scale-[0.98] text-white text-sm font-medium rounded-lg h-11 inline-flex justify-center items-center gap-2 transition-[background-color,transform]">
                    <MessageCircle size={16} /> Kirim lewat WhatsApp
                </a>
            </div>
        </ModalShell>
    );
}

const CONFIRM = {
    guru: (u) => ({ title: `Jadikan ${u.name} guru?`, body: 'Akun ini bisa membuat kuis, mengelola siswa, dan melihat nilai semua siswa.', label: 'Jadikan guru', icon: ShieldCheck }),
    superadmin: (u) => ({ title: `Jadikan ${u.name} superadmin?`, body: 'Superadmin adalah akun sistem: mengelola akun, master data, dan data siswa, tetapi tidak bisa membuat kuis.', label: 'Jadikan superadmin', icon: ShieldCheck }),
    orang_tua: (u) => ({ title: `Cabut akses ${u.name}?`, body: 'Akun ini kembali menjadi akun biasa (orang tua). Kuis yang sudah dibuat tetap ada.', label: 'Cabut akses', danger: true, icon: AlertTriangle }),
};

// Konfirmasi di dalam halaman (bukan window.confirm) supaya tampil sama di semua browser
function ConfirmDialog({ ask, onCancel }) {
    const Icon = ask.icon || KeyRound;
    return (
        <ModalShell label={ask.title} role="alertdialog" size="max-w-sm" onClose={onCancel}>
            <div className="p-5 flex gap-3">
                <span className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center ${ask.danger ? 'bg-red-50 text-red-600' : 'bg-green-50 text-[#1b6d39]'}`}><Icon size={18} /></span>
                <div className="space-y-1.5">
                    <h3 className="font-semibold text-gray-900 break-words">{ask.title}</h3>
                    <p className="text-sm text-gray-600">{ask.body}</p>
                    <p className="text-sm text-gray-500">Akun ini akan keluar dari semua perangkat dan perlu masuk lagi.</p>
                </div>
            </div>
            <div className="flex gap-2 justify-end px-5 py-3.5 bg-gray-50 border-t border-gray-100">
                <button type="button" autoFocus onClick={onCancel} className="px-4 h-10 rounded-lg text-sm font-medium text-gray-700 border border-gray-200 bg-white hover:bg-gray-50">Batal</button>
                <button type="button" onClick={ask.run}
                    className={`px-4 h-10 rounded-lg text-sm font-medium text-white active:scale-[0.98] transition-[background-color,transform] ${ask.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1b6d39] hover:bg-[#14532b]'}`}>
                    {ask.label}
                </button>
            </div>
        </ModalShell>
    );
}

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
    const [tempPassword, setTempPassword] = useState(null);
    const [ask, setAsk] = useState(null);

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

    const changeAccess = (u, access) => setAsk({ ...CONFIRM[access](u), run: () => saveAccess(u, access) });

    const saveAccess = async (u, access) => {
        setAsk(null);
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

    const resetPassword = (u) => setAsk({
        title: `Buatkan password baru untuk ${u.name}?`,
        body: 'Password lama tidak berlaku lagi. Password sementara ditampilkan sekali untuk dikirim ke pemilik akun.',
        label: 'Buat password baru',
        run: () => createPassword(u),
    });

    const createPassword = async (u) => {
        setAsk(null);
        setSavingId(u.id);
        setNotice(null);
        try {
            const { data } = await axios.post(`/api/accounts/${u.id}/reset-password`);
            setTempPassword({ user: u, password: data.password });
        } catch (err) {
            setNotice({ ok: false, text: err.response?.data?.message || 'Gagal membuat password baru.' });
        } finally {
            setSavingId(null);
        }
    };

    const actions = (u, compact = false) => {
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
        // Di tabel, tombol password cukup ikon (label lengkap di tooltip) supaya kolom Nama tidak terjepit
        return (
            <div className={`flex gap-1.5 ${compact ? 'flex-nowrap justify-end items-center' : 'flex-wrap'}`}>
                {current === 'orang_tua' && btn('guru', 'Jadikan guru', 'primary')}
                {current === 'guru' && btn('superadmin', 'Jadikan superadmin')}
                {current === 'superadmin' && btn('guru', 'Jadikan guru')}
                {current === 'guru' && btn('orang_tua', 'Cabut akses guru', 'danger')}
                {current === 'superadmin' && btn('orang_tua', 'Cabut akses', 'danger')}
                <button
                    type="button"
                    disabled={savingId === u.id}
                    onClick={() => resetPassword(u)}
                    title="Buat password baru"
                    aria-label={`Buat password baru untuk ${u.name}`}
                    className={`shrink-0 rounded-lg text-xs font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 hover:text-[#1b6d39] transition-colors disabled:opacity-50 whitespace-nowrap inline-flex items-center justify-center gap-1 ${compact ? 'h-[30px] w-[30px] 2xl:w-auto 2xl:px-3' : 'px-3 py-1.5'}`}
                >
                    <KeyRound size={13} />
                    <span className={compact ? 'hidden 2xl:inline' : ''}>Password baru</span>
                </button>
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
                <p className="text-sm text-gray-500">Guru baru mendaftar seperti biasa, lalu diangkat menjadi guru dari halaman ini. Pengguna yang lupa password dibuatkan password baru di sini.</p>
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
                                    <th scope="col" className="pl-4 lg:pl-6 pr-2 py-4 w-10">No</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 min-w-[9rem]">Nama</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4">Email</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 min-w-[170px]">{view === 'guru' ? 'Kuis' : 'Anak (Kelas)'}</th>
                                    <th scope="col" className="px-4 lg:px-6 py-4 text-right">Tindakan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pageItems.length ? pageItems.map((u, i) => (
                                    <tr key={u.id} className="bg-white border-b border-gray-50 hover:bg-gray-50/50">
                                        <td className="pl-4 lg:pl-6 pr-2 py-4 text-gray-400 tabular-nums">{firstNo + i + 1}</td>
                                        <td className="px-4 lg:px-6 py-4">{nameCell(u)}</td>
                                        <td className="px-4 lg:px-6 py-4">
                                            <div className="text-gray-700 [overflow-wrap:anywhere]">{emailParts(u.email)}</div>
                                            <div className="text-xs text-gray-400 mt-0.5 whitespace-nowrap">Daftar {dateLabel(u.created_at)}</div>
                                        </td>
                                        <td className="px-4 lg:px-6 py-4">{detail(u)}</td>
                                        <td className="px-4 lg:px-6 py-4">{actions(u, true)}</td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-400">Tidak ada akun yang cocok.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} label="Halaman daftar akun" />
                </div>
            </>)}
            {ask && <ConfirmDialog ask={ask} onCancel={() => setAsk(null)} />}
            {tempPassword && <TempPasswordModal result={tempPassword} onClose={() => setTempPassword(null)} />}
        </AdminLayout>
    );
}
