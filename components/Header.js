"use client";
import { LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function Header({ companyConfig }) {
  const { user, logout, loading } = useAuth();
  const companyName = companyConfig?.name || 'CRM';

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email || 'User'
    : loading
      ? 'Loading...'
      : 'Guest';

  const displayRole = user?.role || (loading ? '' : 'Authenticated User');

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span className="font-semibold text-slate-800">{companyName}</span>
        <span>/</span>
        <span>Workspace</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
            <UserIcon size={16} />
          </div>
          <div className="text-right leading-tight">
            <p className="text-xs font-semibold text-slate-800">{displayName}</p>
            {displayRole && <p className="text-[11px] text-slate-500">{displayRole}</p>}
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-rose-600 transition-colors"
        >
          <LogOut size={14} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}