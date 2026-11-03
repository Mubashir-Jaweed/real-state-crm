"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Users, 
  Briefcase, 
  Building2, 
  Home, 
  CreditCard, 
  CheckSquare, 
  Shield, 
  PhoneCall, 
  Percent, 
  CheckCircle2, 
  MessageSquare, 
  DollarSign, 
  BarChart3, 
  Settings 
} from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { label: 'Dashboard', href: '/', icon: LayoutDashboard },
    { label: 'Leads Pipeline', href: '/leads', icon: Briefcase },
    { label: 'Clients Directory', href: '/clients', icon: Users },
    { label: 'Projects', href: '/projects', icon: Building2 },
    { label: 'Inventory Units', href: '/inventory', icon: Home },
    { label: 'Bookings', href: '/bookings', icon: CreditCard },
    { label: 'Payments Ledger', href: '/payments', icon: DollarSign },
    { label: 'Tasks & Follow-ups', href: '/tasks', icon: CheckSquare },
    { label: 'Sales Teams', href: '/teams', icon: Users },
    { label: 'Call Recordings', href: '/recordings', icon: PhoneCall },
    { label: 'Rebate Config', href: '/rebates', icon: Percent },
    { label: 'Approvals', href: '/approvals', icon: CheckCircle2 },
    { label: 'Communications', href: '/communications', icon: MessageSquare },
    { label: 'Financial Reports', href: '/reports', icon: BarChart3 },
    { label: 'User Directory', href: '/users', icon: Shield },
    { label: 'Settings', href: '/settings', icon: Settings }
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen border-r border-slate-800 select-none">
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-md">
          A
        </div>
        <div>
          <h2 className="font-bold text-white text-base tracking-tight">Al Ghafoor CRM</h2>
          <p className="text-xs text-slate-400">Enterprise Edition</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}