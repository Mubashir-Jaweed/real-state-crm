"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, Briefcase, Phone, LayoutDashboard, Settings, FileText, Calendar, Building, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();

  const menuItems = [
    { name: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/' },
    { name: 'Leads', icon: <Briefcase size={20} />, path: '/leads' },
    { name: 'Clients', icon: <Users size={20} />, path: '/clients' },
    { name: 'Projects', icon: <Building size={20} />, path: '/projects' },
    { name: 'Inventory', icon: <FileText size={20} />, path: '/inventory' },
    { name: 'Bookings', icon: <Calendar size={20} />, path: '/bookings' },
    { name: 'Tasks', icon: <Phone size={20} />, path: '/tasks' },
  ];

  return (
    <div className={`bg-slate-900 text-slate-300 h-screen transition-all duration-300 flex flex-col ${isCollapsed ? 'w-20' : 'w-64'}`}>
      <div className="flex items-center justify-between p-4 border-b border-slate-800 h-16">
        {!isCollapsed && <span className="text-xl font-bold text-white tracking-wide">ALGHAFOOR</span>}
        <button onClick={() => setIsCollapsed(!isCollapsed)} className="p-1 hover:bg-slate-800 rounded text-slate-400">
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-2">
          {menuItems.map((item) => {
            const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
            return (
              <Link key={item.name} href={item.path}>
                <div className={`flex items-center px-3 py-3 rounded-lg transition-colors my-1 cursor-pointer ${isActive ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 hover:text-white'}`}>
                  <div className="flex-shrink-0">{item.icon}</div>
                  {!isCollapsed && <span className="ml-3 font-medium text-sm">{item.name}</span>}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}