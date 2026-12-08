import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LayoutDashboard, BookOpen, FilePlus2, Database, Settings, LogOut, Menu, X, Users, LineChart, ShieldCheck } from 'lucide-react';
import logo from '../logo';

export default function AdminLayout({ children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userName = user.name || 'Admin';
    const initial = userName.charAt(0).toUpperCase();
    
    const userRole = user.role || 'guru';

    useEffect(() => {
        if (!localStorage.getItem('token')) {
            navigate('/');
        }
    }, [navigate]);

    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname]);

    // Superadmin = akun sistem; halaman kuis dan dashboard guru diarahkan ke Kelola Akun
    useEffect(() => {
        const allowed = ['/kelola-akun', '/master-data', '/kelola-siswa', '/students/', '/pengaturan'];
        if (userRole === 'superadmin' && !allowed.some(p => location.pathname.startsWith(p))) {
            navigate('/kelola-akun', { replace: true });
        }
    }, [userRole, location.pathname, navigate]);

    const handleLogout = async () => {
        try {
            await axios.post('/api/logout');
        } catch (e) {
            console.error(e);
        }
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/');
    };

    const menus = [];

    if (userRole === 'guru' || userRole === 'admin') {
        menus.push(
            { name: 'Dashboard', icon: <LayoutDashboard size={18} strokeWidth={1.75} />, path: '/dashboard' },
            { name: 'Master Data', icon: <Database size={18} strokeWidth={1.75} />, path: '/master-data' },
            { name: 'Buat Quiz', icon: <FilePlus2 size={18} strokeWidth={1.75} />, path: '/generate' },
            { name: 'Bank Soal', icon: <BookOpen size={18} strokeWidth={1.75} />, path: '/quizzes' },
            { name: 'Kelola Siswa', icon: <Users size={18} strokeWidth={1.75} />, path: '/kelola-siswa' }
        );
    }
    else if (userRole === 'superadmin') {
        menus.push(
            { name: 'Kelola Akun', icon: <ShieldCheck size={18} strokeWidth={1.75} />, path: '/kelola-akun' },
            { name: 'Master Data', icon: <Database size={18} strokeWidth={1.75} />, path: '/master-data' },
            { name: 'Kelola Siswa', icon: <Users size={18} strokeWidth={1.75} />, path: '/kelola-siswa' }
        );
    } 
    else if (userRole === 'orang_tua') {
        menus.push(
            { name: 'Dashboard', icon: <LayoutDashboard size={18} strokeWidth={1.75} />, path: '/dashboard' },
            { name: 'Buat Quiz', icon: <FilePlus2 size={18} strokeWidth={1.75} />, path: '/generate' },
            { name: 'Bank Soal', icon: <BookOpen size={18} strokeWidth={1.75} />, path: '/quizzes' },
            { name: 'Pantau Nilai Anak', icon: <LineChart size={18} strokeWidth={1.75} />, path: '/pantau-anak' }
        );
    }

    return (
        <div className="min-h-screen bg-[#f7f7f5] flex flex-col lg:flex-row">
            <header className="lg:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30 ">
                <div className="flex items-center gap-2.5">
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        aria-label="Toggle navigation menu"
                        className="p-2 -ml-1 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                    >
                        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                    <div className="flex items-center gap-2.5">
                        <img src={logo} alt="Logo" className="h-8 w-8" />
                        <div>
                            <span className="font-semibold text-gray-900 text-sm leading-tight block">SIT Fithrah Insani</span>
                            <span className="text-xs text-gray-500 block">Kuis & nilai siswa</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Link to="/pengaturan" className="h-9 w-9 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center font-medium text-sm ">
                        {initial}
                    </Link>
                </div>
            </header>

            {sidebarOpen && (
                <div 
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 bg-black/30 z-40 lg:hidden transition-opacity"
                    aria-hidden="true"
                />
            )}

            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 ease-in-out
                lg:static lg:translate-x-0 lg:h-screen lg:sticky lg:top-0 lg:shrink-0
                ${sidebarOpen ? 'translate-x-0 shadow-sm' : '-translate-x-full'}
            `}>
                <div className="h-16 flex items-center justify-between px-5 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                        <img src={logo} alt="Logo" className="h-8 w-8"/>
                        <div className="leading-tight">
                            <span className="block text-sm font-semibold text-gray-900">SIT Fithrah Insani</span>
                            <span className="block text-xs text-gray-500">Kuis & nilai siswa</span>
                        </div>
                    </div>
                    <button 
                        onClick={() => setSidebarOpen(false)} 
                        className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
                    {menus.map((menu, index) => {
                        // Halaman turunan ikut menandai menu induknya
                        const parents = { '/generate': ['/review'], '/quizzes': ['/quiz/', '/dibagikan'], '/kelola-siswa': ['/students/'] };
                        const isActive = location.pathname.startsWith(menu.path) || (parents[menu.path] || []).some(p => location.pathname.startsWith(p));
                        return (
                            <Link 
                                key={index} 
                                to={menu.path} 
                                className={`flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors ${
                                    isActive ? 'bg-gray-100 text-gray-900 font-medium [&>svg]:text-[#1b6d39]' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 [&>svg]:text-gray-400'
                                }`}
                            >
                                {menu.icon} {menu.name}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-gray-100 bg-white">
                    <div className="text-xs text-gray-400 mb-2 px-3">Akun</div>
                    <Link 
                        to="/pengaturan" 
                        className={`flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors ${
                            location.pathname === '/pengaturan' ? 'bg-gray-100 text-gray-900 font-medium' : 'text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        <Settings size={18} strokeWidth={1.75} className="text-gray-400" /> Pengaturan
                    </Link>
                    <Link to="/pengaturan" className="mt-2 flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer block">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="h-8 w-8 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center font-medium text-sm shrink-0">
                                {initial}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="text-sm font-medium text-gray-900 truncate">{userName}</div>
                                <div className="text-xs text-gray-500 truncate capitalize">{userRole.replace('_', ' ')}</div>
                            </div>
                        </div>
                    </Link>
                    <button 
                        onClick={handleLogout} 
                        className="mt-1 w-full flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                        <LogOut size={18} strokeWidth={1.75} className="text-gray-400" /> Keluar
                    </button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <div className="p-4 sm:p-6 lg:p-8 flex-1 overflow-y-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}