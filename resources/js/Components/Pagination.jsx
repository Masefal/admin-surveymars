import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Navigasi halaman sederhana (sama dengan daftar siswa). Tidak tampil kalau hanya satu halaman. */
export default function Pagination({ page, totalPages, onChange, label = 'Halaman daftar' }) {
    if (totalPages <= 1) return null;
    const arrow = 'inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
    return (
        <nav className="flex items-center justify-between gap-2 px-4 py-3 border-t border-gray-100" aria-label={label}>
            <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} className={arrow}>
                <ChevronLeft size={16} /> <span className="hidden sm:inline">Sebelumnya</span>
            </button>
            <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, n) => n + 1).map(n => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => onChange(n)}
                        aria-current={n === page ? 'page' : undefined}
                        className={`w-8 h-8 rounded-lg text-sm font-medium ${n === page ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                    >
                        {n}
                    </button>
                ))}
            </div>
            <button type="button" onClick={() => onChange(page + 1)} disabled={page === totalPages} className={arrow}>
                <span className="hidden sm:inline">Berikutnya</span> <ChevronRight size={16} />
            </button>
        </nav>
    );
}
