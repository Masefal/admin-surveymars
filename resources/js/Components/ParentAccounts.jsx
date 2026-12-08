import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Loader2, Search } from 'lucide-react';
import Pagination from './Pagination';

const PER_PAGE = 15;

const dateLabel = (iso) => {
    const d = iso ? new Date(iso) : null;
    return d && !isNaN(d) ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
};

/** Daftar akun orang tua yang sudah mendaftar beserta anak yang tertaut (khusus guru). */
export default function ParentAccounts() {
    const [parents, setParents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [onlyUnlinked, setOnlyUnlinked] = useState(false);
    const [page, setPage] = useState(1);

    useEffect(() => {
        axios.get('/api/parents')
            .then(res => setParents(Array.isArray(res.data) ? res.data : []))
            .catch(() => setError('Gagal memuat daftar akun orang tua.'))
            .finally(() => setLoading(false));
    }, []);

    const unlinkedCount = parents.filter(p => !(p.children || []).length).length;

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return parents
            .filter(p => !onlyUnlinked || !(p.children || []).length)
            .filter(p => !q
                || p.name.toLowerCase().includes(q)
                || (p.email || '').toLowerCase().includes(q)
                || (p.children || []).some(c => c.name.toLowerCase().includes(q) || (c.student_class?.name || '').toLowerCase() === q));
    }, [parents, search, onlyUnlinked]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const currentPage = Math.min(page, totalPages);
    const firstNo = (currentPage - 1) * PER_PAGE;
    const pageItems = filtered.slice(firstNo, firstNo + PER_PAGE);

    const childrenList = (p) => (p.children || []).length ? (
        <div className="flex flex-wrap gap-1.5">
            {p.children.map(c => (
                <span key={c.id} className="bg-green-50 text-green-800 border border-green-100 px-2 py-0.5 rounded-md text-xs font-medium">
                    {c.name}{c.student_class?.name ? ` (${c.student_class.name})` : ''}
                </span>
            ))}
        </div>
    ) : (
        <span className="inline-block bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 rounded-md text-xs font-medium">Belum menautkan anak</span>
    );

    if (loading) {
        return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-[#1b6d39]" size={32} /></div>;
    }
    if (error) {
        return <p className="bg-white rounded-xl border border-gray-200/70 p-6 text-sm text-red-600">{error}</p>;
    }

    return (
        <>
            <div className="bg-white rounded-xl border border-gray-200/70 p-3 sm:p-4 mb-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-between">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
                    <label className="relative flex-1 sm:max-w-xs">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            placeholder="Cari nama, email, anak, atau kelas"
                            aria-label="Cari akun orang tua"
                            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 focus:outline-none"
                        />
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                        <input type="checkbox" className="accent-[#1b6d39]" checked={onlyUnlinked} onChange={(e) => { setOnlyUnlinked(e.target.checked); setPage(1); }} />
                        Hanya yang belum menautkan anak
                    </label>
                </div>
                <p className="text-xs sm:text-sm text-gray-500">
                    {parents.length} akun terdaftar · {unlinkedCount} belum menautkan anak
                </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden">
            <ul className="md:hidden divide-y divide-gray-100">
                {pageItems.length ? pageItems.map(p => (
                    <li key={p.id} className="p-4 space-y-2">
                        <div>
                            <div className="font-medium text-gray-900 break-words">{p.name}</div>
                            <div className="text-xs text-gray-500 break-all">{p.email}</div>
                            <div className="text-xs text-gray-400 mt-0.5">Daftar {dateLabel(p.created_at)}</div>
                        </div>
                        {childrenList(p)}
                    </li>
                )) : <li className="p-8 text-center text-gray-400 text-sm">Tidak ada akun orang tua yang cocok.</li>}
            </ul>

            <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 bg-gray-50 border-b border-gray-100">
                        <tr>
                            <th scope="col" className="px-4 lg:px-6 py-4 w-12">No</th>
                            <th scope="col" className="px-4 lg:px-6 py-4">Nama Orang Tua</th>
                            <th scope="col" className="px-4 lg:px-6 py-4">Email</th>
                            <th scope="col" className="px-4 lg:px-6 py-4 min-w-[220px]">Anak (Kelas)</th>
                            <th scope="col" className="px-4 lg:px-6 py-4 whitespace-nowrap">Terdaftar</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pageItems.length ? pageItems.map((p, i) => (
                            <tr key={p.id} className="bg-white border-b border-gray-50 hover:bg-gray-50/50">
                                <td className="px-4 lg:px-6 py-4 text-gray-400">{firstNo + i + 1}</td>
                                <td className="px-4 lg:px-6 py-4 font-medium text-gray-900">{p.name}</td>
                                <td className="px-4 lg:px-6 py-4 break-all">{p.email}</td>
                                <td className="px-4 lg:px-6 py-4">{childrenList(p)}</td>
                                <td className="px-4 lg:px-6 py-4 whitespace-nowrap">{dateLabel(p.created_at)}</td>
                            </tr>
                        )) : (
                            <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-400">Tidak ada akun orang tua yang cocok.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
            <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} label="Halaman akun orang tua" />
            </div>
        </>
    );
}
