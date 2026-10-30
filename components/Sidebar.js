'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { 
  LayoutDashboard, Users, UserCheck, Building2, Layers, 
  BookmarkCheck, CheckSquare, Mail, LogOut, ChevronRight 
} from 'lucide-react';

const menuItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Leads Pipeline', path: '/leads', icon: Users },
  { name: 'Client Directory', path: '/clients', icon: UserCheck },
  { name: 'Projects', path: '/projects', icon: Building2 },
  { name: 'Inventory & Units', path: '/inventory', icon: Layers },
  { name: 'Bookings & Sales', path: '/bookings', icon: BookmarkCheck },
  { name: 'Tasks & Follow-ups', path: '/tasks', icon: CheckSquare },
  { name: 'Communications', path: '/communications', icon: Mail },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-screen flex flex-col justify-between fixed left-0 top-0 bottom-0 z-30">
      <div>
        <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-emerald-600/20">
              A
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-sm tracking-tight leading-none">HELLOWORLD</h1>
              <span className="text-[10px] font-semibold tracking-wider text-emerald-600 uppercase">ResERP System</span>
            </div>
          </div>
        </div>

        <nav className="p-4 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/60 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </div>
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-100">
        <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200/60">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-slate-900 truncate">{user?.name || 'Admin User'}</p>
              <p className="text-[10px] text-slate-500 truncate">{user?.email || 'admin@HELLOWORLD.com'}</p>
            </div>
          </div>
          <button 
            onClick={logout}
            title="Logout"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}