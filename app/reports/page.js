"use client";
import { useState, useEffect } from 'react';
import { Download, TrendingUp, DollarSign, Percent, PieChart, BarChart3, Building2 } from 'lucide-react';

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReportsData = async () => {
    try {
      const res = await fetch('/api/reports');
      const data = await res.json();
      if (data.success) {
        setReports(data.data);
      }
    } catch (err) {
      console.error('Error fetching reports analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsData();
  }, []);

  const handleExportCSV = () => {
    if (!reports) return;
    const rows = [
      ["Metric", "Value"],
      ["Total Sales Revenue (PKR)", reports.financials.totalSalesRevenue],
      ["Total Collections (PKR)", reports.financials.totalCollections],
      ["Outstanding Receivables (PKR)", reports.financials.totalReceivables],
      ["Total Bookings Count", reports.financials.totalBookingsCount],
      ["Total Inventory Units", reports.inventory.totalUnits],
      ["Sold Units", reports.inventory.soldUnits],
      ["Occupancy Rate (%)", reports.inventory.occupancyRate],
      ["Lead Conversion Rate (%)", reports.leads.leadConversionRate]
    ];

    const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Financial_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-500">
        Generating financial analytics report...
      </div>
    );
  }

  const { financials, inventory, leads } = reports || {};

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Financial & Sales Analytics</h1>
          <p className="text-sm text-slate-500">Analyze overall property revenue, collections, sales velocity, and inventory occupancy</p>
        </div>
        <button
          onClick={handleExportCSV}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Download size={18} /> Export Report (CSV)
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Sales Revenue</p>
          <h2 className="text-2xl font-bold text-slate-900">
            PKR {(financials?.totalSalesRevenue || 0).toLocaleString()}
          </h2>
          <p className="text-xs text-slate-500">From {financials?.totalBookingsCount || 0} confirmed bookings</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Collections</p>
          <h2 className="text-2xl font-bold text-emerald-600">
            PKR {(financials?.totalCollections || 0).toLocaleString()}
          </h2>
          <p className="text-xs text-emerald-600 font-medium">Recv from installments & down payments</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Outstanding Receivables</p>
          <h2 className="text-2xl font-bold text-rose-600">
            PKR {(financials?.totalReceivables || 0).toLocaleString()}
          </h2>
          <p className="text-xs text-slate-500">Remaining balances to collect</p>
        </div>
      </div>

      {/* Ratios & Performance Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="text-blue-600" size={20} />
            <h3 className="font-bold text-slate-800 text-base">Inventory & Occupancy</h3>
          </div>
          <div className="space-y-3 pt-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Total Listed Units:</span>
              <span className="font-bold text-slate-800">{inventory?.totalUnits || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Units Sold / Booked:</span>
              <span className="font-bold text-slate-800">{inventory?.soldUnits || 0}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-slate-100 pt-2">
              <span className="text-slate-600">Inventory Occupancy Rate:</span>
              <span className="font-bold text-blue-600">{inventory?.occupancyRate || 0}%</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-emerald-600" size={20} />
            <h3 className="font-bold text-slate-800 text-base">Sales & Lead Conversion</h3>
          </div>
          <div className="space-y-3 pt-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Total Pipeline Leads:</span>
              <span className="font-bold text-slate-800">{leads?.totalLeads || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Closed / Won Deals:</span>
              <span className="font-bold text-slate-800">{leads?.closedWonLeads || 0}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-slate-100 pt-2">
              <span className="text-slate-600">Conversion Ratio:</span>
              <span className="font-bold text-emerald-600">{leads?.leadConversionRate || 0}%</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}