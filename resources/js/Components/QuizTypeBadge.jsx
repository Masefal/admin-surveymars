import React from 'react';

// Penanda jenis kuis: Umum (satu kelas) atau Personal (satu siswa)
export default function QuizTypeBadge({ quiz, className = '' }) {
    const isPersonal = !!quiz.target_student_id;

    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs border ${isPersonal ? 'border-blue-200 text-blue-700' : 'border-gray-200 text-gray-600'} ${className}`}>
            {isPersonal ? 'Personal' : 'Umum'}
        </span>
    );
}
