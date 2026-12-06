import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function QuizRow({ id, title, kelas, status, statusColor, peserta }) {
    return (
        <Link to={`/quiz/${id}`} className="flex items-center justify-between gap-3 px-3 py-3 -mx-3 rounded-lg hover:bg-gray-50 transition-colors group">
            <div className="min-w-0">
                <h4 className="font-medium text-gray-900 truncate text-sm">{title}</h4>
                <div className="mt-0.5 text-xs text-gray-500 truncate">
                    {kelas} · <span className="tabular-nums">{peserta}</span>
                </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
                <span className={`inline-flex items-center gap-1.5 text-xs ${statusColor}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                    {status}
                </span>
                <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
            </div>
        </Link>
    );
}
