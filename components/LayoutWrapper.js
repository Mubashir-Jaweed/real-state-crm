"use client";
import { usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function LayoutWrapper({ children }) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';

  // Login page par Sidebar aur Header show nahi honge
  if (isLoginPage) {
    return <div className="min-h-screen bg-slate-900">{children}</div>;
  }

  // Baki tamam pages par Sidebar aur Header render honge
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans antialiased">
      {/* Left Sidebar Fixed */}
      <Sidebar />

      {/* Right Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header Fixed */}
        <Header />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}