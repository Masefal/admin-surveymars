// Satu set istilah status kuis untuk semua halaman.
// Di database: approved_at kosong = kuis orang tua belum disetujui; status active / finished / draft.
export const QUIZ_STATUS = {
    menunggu: {
        label: 'Menunggu persetujuan',
        hint: 'Kuis buatan orang tua. Siswa baru bisa mengerjakan setelah guru menyetujui.',
        color: 'text-blue-700',
        order: 0,
    },
    dibuka: {
        label: 'Dibuka',
        hint: 'Siswa bisa mengerjakan lewat tautan atau kode.',
        color: 'text-[#1b6d39]',
        order: 1,
    },
    belum: {
        label: 'Belum dibuka',
        hint: 'Tersimpan, tetapi siswa belum bisa mengerjakan sampai kuis dibuka.',
        color: 'text-gray-500',
        order: 2,
    },
    ditutup: {
        label: 'Ditutup',
        hint: 'Siswa tidak bisa mengerjakan lagi. Nilai tetap tersimpan dan kuis bisa dibuka kembali.',
        color: 'text-gray-400',
        order: 3,
    },
};

export const quizStatusKey = (quiz) => {
    if (!quiz?.approved_at) return 'menunggu';
    if (quiz.status === 'active') return 'dibuka';
    if (quiz.status === 'draft') return 'belum';
    return 'ditutup';
};

export const quizStatus = (quiz) => QUIZ_STATUS[quizStatusKey(quiz)];

// Label tombol yang menyebut akibatnya bagi siswa
export const toggleLabel = (quiz) => (quiz.status === 'active' ? 'Tutup' : 'Buka');
export const toggleHint = (quiz) => (quiz.status === 'active'
    ? 'Tutup kuis: siswa tidak bisa mengerjakan lagi'
    : 'Buka kuis: siswa bisa mulai mengerjakan');
