import React from 'react';

// Satu baris aktivitas; titik hijau = tuntas (nilai >= KKM), oranye = di bawah KKM
export default function ActivityItem({ passed, title, score, time }) {
    return (
        <div className="flex items-start gap-3">
            <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${passed ? 'bg-[#1b6d39]' : 'bg-amber-500'}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
                <p className="text-sm text-gray-900 break-words">{title}</p>
                <p className="mt-0.5 text-xs text-gray-500">{time}</p>
            </div>
            {score !== undefined && <span className="text-sm font-medium text-gray-900 tabular-nums">{score}</span>}
        </div>
    );
}
