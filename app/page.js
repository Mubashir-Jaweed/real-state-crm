"use client";
import { useState, useEffect } from 'react';
import { Users, Briefcase, Building2, Home, CreditCard, CheckSquare, TrendingUp, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/dashboard/stats');
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-500">
        Loading executive dashboard...
      </div>
    );
  }

  const counts = stats?.counts || {};

  return (
    <div className="space-y-8">
      
      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Executive Dashboard</h1>
          <p className="text-sm text-slate-500">Overview of leads, property bookings, revenue, and active tasks</p>
        </div>
        <div className="flex gap-3">
          <Link href="/leads" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium shadow-sm transition-all">
            + Add Lead
          </Link>
          <Link href="/bookings" className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium shadow-sm transition-all">
            + New Booking
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Leads</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{counts.leads || 0}</h3>
            <p className="text-xs text-blue-600 font-medium mt-1 flex items-center gap-1">
              <TrendingUp size={12} /> Active Pipeline
            </p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Briefcase size={24} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Clients</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{counts.clients || 0}</h3>
            <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
              <TrendingUp size={12} /> Registered Buyers
            </p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Users size={24} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Bookings Revenue</p>
            <h3 className="text-xl font-bold text-slate-900 mt-1">
              PKR {(counts.revenue || 0).toLocaleString()}
            </h3>
            <p className="text-xs text-emerald-600 font-medium mt-1">
              Recv: PKR {(counts.receivedAmount || 0).toLocaleString()}
            </p>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <CreditCard size={24} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Available Units</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{counts.availableUnits || 0}</h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Out of {counts.inventory || 0} total units
            </p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Home size={24} />
          </div>
        </div>

      </div>

      {/* Detailed Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Leads */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-800 text-base">Recent Inquiries & Leads</h2>
                <p className="text-xs text-slate-500">Latest leads submitted into system</p>
              </div>
              <Link href="/leads" className="text-xs text-blue-600 font-semibold flex items-center gap-1 hover:underline">
                View All <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              {stats?.recentLeads?.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">No recent leads found.</div>
              ) : (
                stats?.recentLeads?.map((lead) => (
                  <div key={lead._id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{lead.name}</p>
                      <p className="text-xs text-slate-500">{lead.phone} • {lead.source || 'Direct'}</p>
                    </div>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {lead.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-800 text-base">Recent Property Bookings</h2>
                <p className="text-xs text-slate-500">Confirmed unit sales & down payments</p>
              </div>
              <Link href="/bookings" className="text-xs text-blue-600 font-semibold flex items-center gap-1 hover:underline">
                View All <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              {stats?.recentBookings?.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">No recent bookings recorded.</div>
              ) : (
                stats?.recentBookings?.map((booking) => (
                  <div key={booking._id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{booking.client?.name || 'N/A'}</p>
                      <p className="text-xs text-slate-500">
                        Unit: <span className="font-medium text-slate-700">{booking.unit?.unitNumber || 'N/A'}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-800 text-xs">PKR {(booking.totalAmount || 0).toLocaleString()}</p>
                      <p className="text-xs text-emerald-600 font-medium">Adv: PKR {(booking.downPayment || 0).toLocaleString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}