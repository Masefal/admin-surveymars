import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Loader2, BookOpen, Users, FileText, Target, ListOrdered, AlertCircle, RotateCcw, Lock, AlertTriangle, Layers } from 'lucide-react';
import { PASSING_PERCENT } from '../Components/MaterialPerformance';
import AdminLayout from '../Layouts/AdminLayout';
import MultiClassPicker from '../Components/MultiClassPicker';
import { classLevel } from '../format';
import { ATTEMPT_OPTIONS } from '../attempts';
import { RevealText } from '../motion';

export default function GenerateQuiz() {
    const navigate = useNavigate();
    const location = useLocation();
    // Dikirim dari tombol "Generate Remedial AI" di Detail Kuis
    const remedial = location.state?.remedial || null;
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [students, setStudents] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState('');

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const isParent = user?.role === 'orang_tua';

    // Remedial dari Detail Kuis: siswa, kelas, dan mapel sudah pasti, jadi dikunci
    const isRemedial = !!remedial?.student;

    const [formData, setFormData] = useState({
        class_id: remedial?.classId || '',
        // Guru bisa memilih beberapa kelas sekaligus; tiap kelas mendapat salinan kuisnya sendiri
        class_ids: remedial?.classId ? [remedial.classId] : [],
        subject_id: remedial?.subjectId || '',
        target_student_id: remedial?.student?.student_id || '',
        topic: remedial ? `Remedial ${remedial.title}` : '',
        context: '',
        material_ids: [],
        num_questions: 5,
        max_attempts: '1'
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [masterRes, studentsRes] = await Promise.all([
                    axios.get('/api/master-data'),
                    axios.get('/api/students')
                ]);
                
                const masterData = masterRes.data;
                setClasses(Array.isArray(masterData.classes) ? masterData.classes : (Array.isArray(masterData) ? masterData : []));
                setSubjects(Array.isArray(masterData.subjects) ? masterData.subjects : []);
                setMaterials(Array.isArray(masterData.materials) ? masterData.materials : []);
                
                const studentData = studentsRes.data;
                const fetchedStudents = Array.isArray(studentData) ? studentData : (Array.isArray(studentData.data) ? studentData.data : []);
                setStudents(fetchedStudents);

                if (isParent && !isRemedial && fetchedStudents.length > 0) {
                    setFormData(prev => ({
                        ...prev,
                        class_id: fetchedStudents[0].student_class_id,
                        target_student_id: fetchedStudents[0].id
                    }));
                }
            } catch (err) {
                setError('Gagal memuat data master.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [isParent]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => {
            const next = { ...prev, [name]: value };
            if (name === 'class_id' && !isParent) next.target_student_id = '';
            if (name === 'subject_id') next.material_ids = [];
            // Untuk orang tua, kelas selalu mengikuti anak yang dipilih
            if (name === 'target_student_id' && isParent) {
                next.class_id = students.find(s => s.id === parseInt(value))?.student_class_id || '';
            }
            return next;
        });
    };

    const handleClassesChange = (ids) => {
        setFormData(prev => ({
            ...prev,
            class_ids: ids,
            // Target siswa hanya bisa dipilih bila tepat satu kelas
            class_id: ids.length === 1 ? ids[0] : '',
            target_student_id: '',
        }));
    };

    // Nama kuis mengikuti materi yang dipilih sampai guru/ortu mengetik nama sendiri
    const [topicTouched, setTopicTouched] = useState(false);
    useEffect(() => {
        if (topicTouched) return;
        const names = materials.filter(m => formData.material_ids.includes(m.id)).map(m => m.name);
        let auto = names.join(', ');
        if (isRemedial) auto = names.length ? `Remedial ${auto}` : `Remedial ${remedial.title}`;
        setFormData(prev => (prev.topic === auto.slice(0, 255) ? prev : { ...prev, topic: auto.slice(0, 255) }));
    }, [formData.material_ids, materials, topicTouched]);

    // Remedial: langsung pilih materi yang nilainya rendah untuk siswa ini di mapel yang sama
    const [remedialPrefilled, setRemedialPrefilled] = useState(false);
    useEffect(() => {
        if (!isRemedial || remedialPrefilled || loading) return;
        const student = students.find(s => s.id === parseInt(remedial.student.student_id));
        const subjectMaterialIds = new Set(materials.filter(m => m.subject_id === parseInt(remedial.subjectId)).map(m => m.id));
        const weakIds = (student?.needs_attention || []).map(w => w.material_id).filter(id => subjectMaterialIds.has(id));
        if (weakIds.length) setFormData(prev => ({ ...prev, material_ids: weakIds }));
        setRemedialPrefilled(true);
    }, [isRemedial, remedialPrefilled, loading, students, materials]);

    const toggleMaterial = (id) => {
        setFormData(prev => ({
            ...prev,
            material_ids: prev.material_ids.includes(id) ? prev.material_ids.filter(m => m !== id) : [...prev.material_ids, id]
        }));
    };

    // Guru bisa menambah materi tanpa pindah ke Master Data; tersimpan di daftar materi yang sama
    const [showNewMaterial, setShowNewMaterial] = useState(false);
    const [newMaterial, setNewMaterial] = useState({ name: '', description: '' });
    // null = tambah materi baru; berisi id = sedang melihat/mengubah materi tersebut
    const [editingMaterialId, setEditingMaterialId] = useState(null);
    const [savingMaterial, setSavingMaterial] = useState(false);
    const [materialError, setMaterialError] = useState('');

    const openNewMaterial = () => {
        setEditingMaterialId(null);
        setNewMaterial({ name: '', description: '' });
        setMaterialError('');
        setShowNewMaterial(true);
    };

    const openMaterial = (material) => {
        setEditingMaterialId(material.id);
        setNewMaterial({ name: material.name, description: material.description || '' });
        setMaterialError('');
        setShowNewMaterial(true);
    };

    const closeMaterialPanel = () => {
        setShowNewMaterial(false);
        setEditingMaterialId(null);
        setMaterialError('');
    };

    const saveNewMaterial = async () => {
        if (!newMaterial.name.trim()) {
            setMaterialError('Nama materi wajib diisi.');
            return;
        }
        setSavingMaterial(true);
        setMaterialError('');
        const payload = { name: newMaterial.name.trim(), description: newMaterial.description.trim() || null };
        try {
            if (editingMaterialId) {
                const res = await axios.put(`/api/master-data/materials/${editingMaterialId}`, payload);
                setMaterials(prev => prev.map(m => (m.id === editingMaterialId ? res.data : m)));
            } else {
                const res = await axios.post('/api/master-data/materials', { ...payload, subject_id: parseInt(formData.subject_id) });
                setMaterials(prev => [...prev, res.data]);
                setFormData(prev => ({ ...prev, material_ids: [...prev.material_ids, res.data.id] }));
            }
            setNewMaterial({ name: '', description: '' });
            setShowNewMaterial(false);
            setEditingMaterialId(null);
        } catch (err) {
            const errors = err.response?.data?.errors;
            setMaterialError(errors ? Object.values(errors).flat()[0] : 'Gagal menyimpan materi.');
        } finally {
            setSavingMaterial(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (materialMissing) {
            setError('Pilih minimal satu materi supaya hasil kuis bisa dianalisis per materi.');
            return;
        }
        setIsGenerating(true);
        setError('');

        const subject = subjects.find(s => s.id === parseInt(formData.subject_id));
        const target = students.find(s => s.id === parseInt(formData.target_student_id))
            || (isRemedial ? { id: remedial.student.student_id, name: remedial.student.student_name, student_class_id: remedial.classId } : null);
        if (!target && formData.class_ids.length === 0) {
            setError('Pilih minimal satu kelas.');
            setIsGenerating(false);
            return;
        }
        const classIds = target ? [target.student_class_id] : formData.class_ids.map(id => parseInt(id));
        const classId = classIds[0];
        const pickedClasses = classes.filter(c => classIds.includes(c.id));
        const studentClass = classes.find(c => c.id === classId);
        const kelasLabel = studentClass
            ? `Kelas ${classLevel(studentClass)} SD (${pickedClasses.map(c => c.name).join(', ') || studentClass.name})`
            : undefined;

        try {
            const response = await axios.post('/api/generate-quiz', {
                mapel: subject?.name,
                subject_id: subject?.id,
                kelas: kelasLabel,
                topik: formData.topic,
                deskripsi: formData.context,
                jumlah_soal: parseInt(formData.num_questions),
                material_ids: formData.material_ids,
                student_id: target?.id || null
            });

            navigate('/review', {
                state: {
                    quizInfo: {
                        subject_id: subject?.id,
                        student_class_id: classId,
                        student_class_ids: classIds,
                        target_student_id: target?.id || null,
                        target_name: target?.name || null,
                        topik: formData.topic,
                        deskripsi: formData.context,
                        max_attempts: formData.max_attempts ? parseInt(formData.max_attempts) : null,
                        mapel: subject?.name,
                        kelas: kelasLabel,
                        materials: subjectMaterials.filter(m => formData.material_ids.includes(m.id)).map(m => ({ id: m.id, name: m.name }))
                    },
                    generatedQuestions: response.data
                }
            });
        } catch (err) {
            setError(err.response?.data?.error || err.response?.data?.message || 'Gagal menghasilkan kuis.');
            setIsGenerating(false);
        }
    };

    const filteredStudents = students.filter(s => s.student_class_id === parseInt(formData.class_id));
    const selectedSubject = subjects.find(s => s.id === parseInt(formData.subject_id));
    const subjectMaterials = materials.filter(m => m.subject_id === parseInt(formData.subject_id));
    // Materi wajib supaya nilai bisa dianalisis per materi. Orang tua tidak bisa membuat materi,
    // jadi untuk mapel yang belum punya materi mereka tetap boleh lanjut dengan nama kuis saja.
    const materialRequired = !!formData.subject_id && (subjectMaterials.length > 0 || !isParent);
    const materialMissing = materialRequired && formData.material_ids.length === 0;

    // Materi bernilai rendah (< KKM) milik siswa target, atau seluruh siswa kelas bila kuis untuk kelas
    const weakMaterials = useMemo(() => {
        const targetId = parseInt(formData.target_student_id) || remedial?.student?.student_id;
        let pool = [];
        if (targetId) pool = students.filter(s => s.id === parseInt(targetId));
        else if (formData.class_ids.length) pool = students.filter(s => formData.class_ids.map(Number).includes(s.student_class_id));

        const groups = {};
        pool.forEach(s => (s.needs_attention || []).forEach(m => {
            if (selectedSubject && m.subject !== selectedSubject.name) return;
            const key = `${m.subject}|${m.material}`;
            groups[key] ??= { material: m.material, material_id: m.material_id, subject: m.subject, students: [] };
            groups[key].students.push({ name: s.name, percent: m.percent });
        }));
        return Object.values(groups).sort((a, b) => b.students.length - a.students.length);
    }, [students, formData.target_student_id, formData.class_ids, selectedSubject, remedial]);
    const weakMaterialIds = new Set(weakMaterials.map(w => w.material_id).filter(Boolean));
    // Daftar bisa panjang untuk banyak kelas: tampilkan ringkasan dulu, rincian siswa saat dibuka
    const [showWeakDetail, setShowWeakDetail] = useState(false);
    const WEAK_PREVIEW = 3;
    const weakStudentCount = new Set(weakMaterials.flatMap(w => w.students.map(st => st.name))).size;

    if (loading) {
        return (
            <AdminLayout>
                <div className="min-h-[60vh] flex justify-center items-center">
                    <Loader2 className="animate-spin text-[#1b6d39]" size={40} />
                </div>
            </AdminLayout>
        );
    }

    if (isParent && students.length === 0) {
        return (
            <AdminLayout>
                <div className="min-h-[60vh] flex justify-center items-center p-6">
                    <div className="bg-white p-8 rounded-xl text-center max-w-md w-full border border-gray-200/70">
                        <AlertCircle className="mx-auto text-orange-500 mb-4" size={48} />
                        <h2 className="text-2xl font-semibold text-gray-900 mb-2"><RevealText>Data Anak Belum Terhubung</RevealText></h2>
                        <p className="text-gray-500 mb-6">Anda harus menghubungkan data anak terlebih dahulu di menu Pantau Anak sebelum dapat membuat kuis.</p>
                        <button onClick={() => navigate('/pantau-anak')} className="w-full bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium py-3.5 rounded-lg transition-colors">
                            Pergi ke Menu Pantau Anak
                        </button>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <div className="mb-8">
                <h1 className="text-2xl sm:text-3xl font-medium text-gray-900 mb-1"><RevealText>Buat quiz</RevealText></h1>
                <p className="text-sm text-gray-500">Gemini menyusun soal dari kisi-kisi materi yang dipilih. Hasilnya ditinjau dulu sebelum disimpan.</p>
            </div>

            {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-600 rounded-xl font-medium">
                    {error}
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200/70 overflow-hidden">
                <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
                    {weakMaterials.length > 0 && (
                        <div role="alert" className="bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5">
                            <div className="flex items-center gap-2 font-medium text-amber-800 text-sm mb-1">
                                <AlertTriangle size={18} /> Materi yang perlu dipersonalisasi / diremedialkan
                            </div>
                            <p className="text-xs text-amber-700 mb-3">
                                {weakMaterials.length} materi, {weakStudentCount} siswa dengan ketuntasan di bawah {PASSING_PERCENT}% pada kuis sebelumnya{selectedSubject ? ` (${selectedSubject.name})` : ''}.
                            </p>
                            {showWeakDetail ? (
                                <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-2">
                                    {weakMaterials.map((w, i) => (
                                        <li key={i} className="text-sm text-gray-800">
                                            <span className="font-medium">{w.material}</span>
                                            <span className="text-gray-500"> · {w.subject || '-'} · </span>
                                            <span className="text-gray-600">{w.students.map(st => `${st.name} (${st.percent}%)`).join(', ')}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <ul className="space-y-1">
                                    {weakMaterials.slice(0, WEAK_PREVIEW).map((w, i) => (
                                        <li key={i} className="text-sm text-gray-800 truncate">
                                            <span className="font-medium">{w.material}</span>
                                            <span className="text-gray-500"> · {w.subject || '-'} · {w.students.length} siswa</span>
                                        </li>
                                    ))}
                                    {weakMaterials.length > WEAK_PREVIEW && (
                                        <li className="text-xs text-gray-500">+{weakMaterials.length - WEAK_PREVIEW} materi lainnya</li>
                                    )}
                                </ul>
                            )}
                            <button
                                type="button"
                                onClick={() => setShowWeakDetail(v => !v)}
                                aria-expanded={showWeakDetail}
                                className="mt-3 text-xs font-semibold text-amber-800 hover:text-amber-900 underline underline-offset-2"
                            >
                                {showWeakDetail ? 'Sembunyikan rincian' : 'Lihat rincian siswa'}
                            </button>
                        </div>
                    )}
                    
                    {isRemedial ? (
                        <div className="bg-orange-50/60 border border-orange-200 p-5 rounded-xl">
                            <div className="flex items-center justify-between gap-3 mb-3">
                                <label className="flex items-center gap-2 text-sm font-medium text-orange-800">
                                    Kuis Remedial Personal
                                </label>
                                
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {[
                                    { label: 'Siswa', value: `${remedial.student.student_name} (nilai ${remedial.student.score})` },
                                    { label: 'Kelas', value: remedial.className || classes.find(c => c.id === remedial.classId)?.name || '-' },
                                    { label: 'Mata Pelajaran', value: remedial.subjectName || subjects.find(s => s.id === remedial.subjectId)?.name || '-' },
                                ].map(item => (
                                    <div key={item.label} className="bg-white border border-orange-100 rounded-xl px-4 py-3">
                                        <div className="text-xs font-medium text-gray-400">{item.label}</div>
                                        <div className="font-medium text-gray-900 text-sm mt-0.5">{item.value}</div>
                                    </div>
                                ))}
                            </div>
                            <p className="text-xs text-orange-700 mt-3">
                                Diambil dari kuis "{remedial.title}". Untuk siswa lain, kembali ke{' '}
                                <button type="button" onClick={() => navigate(-1)} className="font-medium underline">Detail Kuis</button>.
                            </p>
                        </div>
                    ) : isParent ? (
                        <div className="bg-blue-50/50 border border-blue-100 p-5 rounded-xl">
                            <label className="flex items-center gap-2 text-sm font-medium text-blue-800 mb-2">
                                Kuis personal untuk anak Anda
                            </label>
                            {students.length > 1 ? (
                                <select
                                    name="target_student_id"
                                    value={formData.target_student_id}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-white border border-blue-200 rounded-xl px-4 py-3.5 font-medium text-blue-900 outline-none"
                                >
                                    {students.map(s => (
                                        <option key={s.id} value={s.id}>
                                            {s.name} — {s.student_class?.name || 'Kelas Tidak Diketahui'}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <div className="bg-white border border-blue-200 rounded-xl px-4 py-3.5 font-medium text-blue-900">
                                    {students[0]?.name} — {students[0]?.student_class?.name || 'Kelas Tidak Diketahui'}
                                </div>
                            )}
                            <p className="text-xs text-blue-700 mt-2">Soal disusun dari materi yang sebelumnya dijawab salah, dan hanya bisa dikerjakan oleh anak ini.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1.5">
                                    Kelas
                                </label>
                                <MultiClassPicker
                                    classes={classes}
                                    value={formData.class_ids}
                                    onChange={handleClassesChange}
                                />
                                {formData.class_ids.length > 1 && (
                                    <p className="text-xs text-gray-500 mt-2">Satu kuis dengan satu tautan untuk {formData.class_ids.length} kelas; siswa memilih namanya dari semua kelas itu. Kuis personal hanya bisa untuk satu kelas.</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1.5">
                                    Target Siswa
                                </label>
                                <select
                                    name="target_student_id"
                                    value={formData.target_student_id}
                                    onChange={handleChange}
                                    disabled={!formData.class_id}
                                    className={`w-full border rounded-lg px-4 py-3 focus:border-blue-400 focus:ring-0 outline-none font-medium ${!formData.class_id ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed' : 'border-gray-200 bg-white text-gray-700'}`}
                                >
                                    <option value="">{formData.class_ids.length > 1 ? 'Semua siswa' : 'Semua siswa di kelas'}</option>
                                    {filteredStudents.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                        </div>
                    )}

                    {!isRemedial && (
                        <div>
                            <label className="block text-sm font-medium text-gray-900 mb-1.5">
                                Mata Pelajaran
                            </label>
                            <select
                                name="subject_id"
                                value={formData.subject_id}
                                onChange={handleChange}
                                required
                                className="w-full border border-gray-200 rounded-lg px-4 py-3 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none bg-white font-medium text-gray-700"
                            >
                                <option value="">Pilih mata pelajaran</option>
                                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                    )}

                    {formData.subject_id && (subjectMaterials.length > 0 || !isParent) && (
                        <div>
                            <label className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-gray-700 mb-2">
                                Materi Kuis {materialRequired && <span className="text-red-500">*</span>} <span className="font-medium text-gray-400">(acuan soal AI dan dasar analisis nilai per materi)</span>
                            </label>
                            {subjectMaterials.length === 0 && !showNewMaterial && (
                                <p className="text-xs text-gray-500 mb-2">Belum ada materi untuk mapel ini. Tambahkan supaya soal mengikuti kisi-kisi Anda.</p>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {subjectMaterials.map(m => (
                                    <div key={m.id} className={`flex items-start justify-between gap-2 border-2 rounded-xl px-3 py-2.5 text-sm ${formData.material_ids.includes(m.id) ? 'border-[#1b6d39] bg-green-50/50' : 'border-gray-200'} ${editingMaterialId === m.id && showNewMaterial ? 'ring-2 ring-indigo-300' : ''}`}>
                                        <label className="flex items-start gap-2 cursor-pointer min-w-0 flex-1">
                                            <input type="checkbox" className="mt-0.5 accent-[#1b6d39]" checked={formData.material_ids.includes(m.id)} onChange={() => toggleMaterial(m.id)} />
                                            <span className="font-semibold text-gray-700 break-words">
                                                {m.name}
                                                {weakMaterialIds.has(m.id) && <span className="ml-1.5 text-xs font-medium text-red-600 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded">perlu remedial</span>}
                                            </span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => openMaterial(m)}
                                            aria-label={`${isParent ? 'Lihat' : 'Lihat atau ubah'} kisi-kisi ${m.name}`}
                                            className="shrink-0 text-xs font-medium text-indigo-600 hover:text-indigo-800 px-1"
                                        >
                                            {isParent ? 'Lihat' : 'Lihat/Edit'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                            {materialMissing && subjectMaterials.length > 0 && (
                                <p className="mt-2 text-xs font-semibold text-red-600">Pilih minimal satu materi. Nilai siswa akan tercatat per materi ini.</p>
                            )}

                            {showNewMaterial && isParent && (
                                // Orang tua hanya bisa membaca kisi-kisi dari guru
                                <div className="mt-3 border-2 border-indigo-100 bg-indigo-50/40 rounded-xl p-3 sm:p-4">
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <div className="font-medium text-gray-900 text-sm break-words">{newMaterial.name}</div>
                                        <button type="button" onClick={closeMaterialPanel} className="shrink-0 text-xs font-medium text-gray-500 hover:text-gray-800">Tutup</button>
                                    </div>
                                    <pre className="whitespace-pre-wrap break-words font-sans text-xs text-gray-700 max-h-72 overflow-y-auto">{newMaterial.description || 'Guru belum menuliskan kisi-kisi untuk materi ini.'}</pre>
                                </div>
                            )}

                            {!isParent && (showNewMaterial ? (
                                <div className="mt-3 border-2 border-dashed border-indigo-200 bg-indigo-50/40 rounded-xl p-3 sm:p-4 space-y-2">
                                    <div className="text-xs font-medium text-indigo-700">
                                        {editingMaterialId ? 'Lihat / ubah materi' : 'Materi baru'}
                                    </div>
                                    <input
                                        type="text"
                                        value={newMaterial.name}
                                        onChange={(e) => setNewMaterial({ ...newMaterial, name: e.target.value })}
                                        maxLength={255}
                                        placeholder="Nama materi, mis. Permainan Engklek"
                                        aria-label="Nama materi"
                                        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm font-medium bg-white outline-none focus:border-indigo-400"
                                    />
                                    <textarea
                                        value={newMaterial.description}
                                        onChange={(e) => setNewMaterial({ ...newMaterial, description: e.target.value })}
                                        rows={editingMaterialId ? 10 : 4}
                                        placeholder="Kisi-kisi / ringkasan materi dari buku atau slide. AI hanya memakai fakta yang tertulis di sini."
                                        aria-label="Kisi-kisi materi"
                                        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-white outline-none focus:border-indigo-400 resize-y"
                                    />
                                    {editingMaterialId && (
                                        <p className="text-xs text-gray-500">Perubahan berlaku untuk kuis berikutnya. Soal yang sudah terbit tidak ikut berubah.</p>
                                    )}
                                    {materialError && <p className="text-xs font-semibold text-red-600">{materialError}</p>}
                                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                                        <button type="button" onClick={closeMaterialPanel} className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-600">Batal</button>
                                        <button type="button" onClick={saveNewMaterial} disabled={savingMaterial} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-50">
                                            {savingMaterial ? 'Menyimpan...' : editingMaterialId ? 'Simpan perubahan' : 'Simpan & pilih materi'}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button type="button" onClick={openNewMaterial} className="mt-2 text-sm font-medium text-indigo-600 hover:text-indigo-800">
                                    + Tambah materi baru
                                </button>
                            ))}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1.5">
                            Nama Kuis
                        </label>
                        <input
                            type="text"
                            name="topic"
                            value={formData.topic}
                            onChange={(e) => { setTopicTouched(e.target.value.trim() !== ''); handleChange(e); }}
                            required
                            maxLength={255}
                            placeholder={materialRequired ? 'Terisi otomatis dari materi yang dipilih' : 'Contoh: Bangun Datar dan Ruang'}
                            className="w-full border border-gray-200 rounded-lg px-4 py-3 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none font-medium text-gray-700"
                        />
                        {materialRequired && (
                            <p className="text-xs text-gray-400 mt-1.5">Otomatis mengikuti materi. Boleh diganti, misalnya "Latihan Daily Test SBdP".</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1.5">
                            Konteks tambahan
                        </label>
                        <textarea
                            name="context"
                            value={formData.context}
                            onChange={handleChange}
                            required
                            rows="3"
                            placeholder="Tuliskan konteks spesifik. Contoh: Buatkan soal cerita matematika yang berhubungan dengan kegiatan sehari-hari di pasar..."
                            className="w-full border border-gray-200 rounded-lg px-4 py-3 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none font-medium text-gray-700 resize-none"
                        ></textarea>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1.5">
                            Jumlah Soal
                        </label>
                        <input
                            type="number"
                            name="num_questions"
                            value={formData.num_questions}
                            onChange={handleChange}
                            required
                            min="1"
                            max="20"
                            className="w-full border border-gray-200 rounded-lg px-4 py-3 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none font-medium text-gray-700"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1.5">
                            Kesempatan Mengerjakan per Siswa
                        </label>
                        <select
                            name="max_attempts"
                            value={formData.max_attempts}
                            onChange={handleChange}
                            className="w-full border border-gray-200 rounded-lg px-4 py-3 focus:border-[#1b6d39] focus:ring-2 focus:ring-[#1b6d39]/15 outline-none bg-white font-medium text-gray-700"
                        >
                            {ATTEMPT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </div>

                    <div className="pt-4 border-t border-gray-100">
                        <button
                            type="submit"
                            disabled={isGenerating || (!formData.class_id && formData.class_ids.length === 0) || !formData.subject_id || materialMissing}
                            className="w-full bg-[#1b6d39] hover:bg-[#14532b] text-white font-medium py-4 rounded-lg flex justify-center items-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
                        >
                            {isGenerating ? (
                                <><Loader2 className="animate-spin" size={20} /> Menyusun soal…</>
                            ) : (
                                <>Susun soal</>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}