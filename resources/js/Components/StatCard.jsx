import React from 'react';
import { RevealText } from '../motion';

// Angka saja: label, angka, dan keterangan pembandingnya
export default function StatCard({ title, value, subtitle }) {
    return (
        <div className="bg-white rounded-xl border border-gray-200/70 p-5">
            <h3 className="text-sm text-gray-500"><RevealText>{title}</RevealText></h3>
            <div className="mt-3 text-3xl font-medium text-gray-900 tabular-nums leading-none">{value}</div>
            {subtitle && <p className="mt-2 text-xs text-gray-500">{subtitle}</p>}
        </div>
    );
}
