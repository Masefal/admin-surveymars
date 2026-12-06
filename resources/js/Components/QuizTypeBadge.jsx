import React from 'react';

// Penanda jenis kuis: Kelas (semua siswa satu kelas) atau Personal (satu siswa)
export default function QuizTypeBadge({ quiz, className = '' }) {
    const isPersonal = !!quiz.target_student_id;

    return (
        <span title={isPersonal ? 'Hanya untuk satu siswa' : 'Untuk semua siswa di satu kelas'} className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs border ${isPersonal ? 'border-blue-200 text-blue-700' : 'border-gray-200 text-gray-600'} ${className}`}>
            {isPersonal ? 'Personal' : 'Kelas'}
        </span>
    );
}
