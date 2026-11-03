"use client";
import { Bell, Search } from 'lucide-react';

export default function Header() {
  return (
    <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 z-10 shadow-sm">
      <div className="flex items-center bg-slate-100 px-3 py-2 rounded-md w-96 border border-slate-200 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all">
        <Search size={18} className="text-slate-400" />
        <input
          type="text"
          placeholder="Search leads, clients, projects..."
          className="bg-transparent border-none outline-none ml-2 w-full text-sm placeholder-slate-400 text-slate-700"
        />
      </div>

      <div className="flex items-center space-x-4">
        <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
          <Bell size={20} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
        <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
          <div className="text-right hidden md:block">
            <p className="text-sm font-semibold text-slate-700"></p>
            <p className="text-xs text-slate-500">Super Admin</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm">
            M
          </div>
        </div>
      </div>
    </header>
  );
}