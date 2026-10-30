'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import StatsCard from '@/components/StatsCard';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Users, UserCheck, Building2, BookmarkCheck, ArrowUpRight, Clock, Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState({
    leadsCount: 0,
    clientsCount: 0,
    projectsCount: 0,
    bookingsCount: 0,
  });
  const [recentTasks, setRecentTasks] = useState([]);
  const [pipelineStats, setPipelineStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }

    if (isAuthenticated) {
      loadDashboardData();
    }
  }, [isAuthenticated, authLoading]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [leadsRes, clientsRes, projectsRes, bookingsRes, tasksRes] = await Promise.allSettled([
        api.list('leads', { limit: 100 }),
        api.list('clients', { limit: 1 }),
        api.list('projects', { limit: 1 }),
        api.list('bookings', { limit: 1 }),
        api.list('tasks', { limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
      ]);

      const leadsTotal = leadsRes.status === 'fulfilled' ? (leadsRes.value.total || 0) : 0;
      const clientsTotal = clientsRes.status === 'fulfilled' ? (clientsRes.value.total || 0) : 0;
      const projectsTotal = projectsRes.status === 'fulfilled' ? (projectsRes.value.total || 0) : 0;
      const bookingsTotal = bookingsRes.status === 'fulfilled' ? (bookingsRes.value.total || 0) : 0;

      setStats({
        leadsCount: leadsTotal,
        clientsCount: clientsTotal,
        projectsCount: projectsTotal,
        bookingsCount: bookingsTotal,
      });

      if (tasksRes.status === 'fulfilled' && tasksRes.value.data) {
        setRecentTasks(tasksRes.value.data);
      }

      // Live MongoDB pipeline percentage calculation
      if (leadsRes.status === 'fulfilled' && leadsRes.value.data) {
        const leadsData = leadsRes.value.data;
        const total = leadsData.length || 1;
        const stages = ['New', 'Contacted', 'Interested', 'Close Won', 'Close Loss'];
        const stageColors = {
          'New': 'bg-blue-500',
          'Contacted': 'bg-amber-500',
          'Interested': 'bg-emerald-500',
          'Close Won': 'bg-emerald-700',
          'Close Loss': 'bg-rose-500',
        };

        const breakdown = stages.map(s => {
          const count = leadsData.filter(l => l.stage === s).length;
          const pct = Math.round((count / total) * 100);
          return { stage: s, count: `${count} Leads`, percentage: `${pct}%`, color: stageColors[s] || 'bg-slate-500' };
        });
        setPipelineStats(breakdown);
      }
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Header title="Dashboard Overview" />

        <main className="p-8 space-y-8">
          {loading ? (
            <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
              <p className="text-xs text-slate-500 font-medium">Fetching live data from MongoDB APIs...</p>
            </div>
          ) : (
            <>
              {/* Top Real KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                <StatsCard title="Total Active Leads" value={stats.leadsCount} badgeText="MongoDB Live" icon={Users} />
                <StatsCard title="Registered Clients" value={stats.clientsCount} badgeText="Live Sync" icon={UserCheck} />
                <StatsCard title="Active Projects" value={stats.projectsCount} icon={Building2} />
                <StatsCard title="Confirmed Bookings" value={stats.bookingsCount} icon={BookmarkCheck} />
              </div>

              {/* Real Pipeline Breakdown & Tasks */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Real Estate Pipeline Breakdown</h3>
                      <p className="text-xs text-slate-500">Live database counts across active stages</p>
                    </div>
                    <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                      API Integrated
                    </span>
                  </div>

                  <div className="mt-6 space-y-4">
                    {pipelineStats.length > 0 ? (
                      pipelineStats.map((item, idx) => (
                        <div key={idx} className="space-y-1.5">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>{item.stage}</span>
                            <span>{item.count} ({item.percentage})</span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full ${item.color} rounded-full transition-all duration-500`} style={{ width: item.percentage }}></div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400">No leads recorded in database yet.</p>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">Recent Tasks from API</h3>
                    <div className="mt-4 space-y-3">
                      {recentTasks.length > 0 ? (
                        recentTasks.map((t, i) => (
                          <div key={t._id || i} className="p-3 bg-slate-50/80 rounded-lg border border-slate-200/60 flex items-start justify-between">
                            <div className="space-y-1">
                              <p className="text-xs font-semibold text-slate-900 leading-snug">{t.title}</p>
                              <p className="text-[10px] text-slate-500 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" /> {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No date'}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-emerald-50 text-emerald-700 border-emerald-200">
                              {t.priority || 'Normal'}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400 py-4">No recent tasks found in database.</p>
                      )}
                    </div>
                  </div>

                  <button onClick={() => router.push('/tasks')} className="mt-6 w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5">
                    <span>Manage Tasks</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}