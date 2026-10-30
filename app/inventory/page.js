'use client';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { Layers } from 'lucide-react';

export default function InventoryPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Header title="Property Units & Inventory" primaryLabel="Add Unit" />
        <main className="p-8">
          <div className="bg-white rounded-xl border border-slate-200/80 p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Inventory Unit Status</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { code: 'A-101', type: '2 Bed Flat', price: 'PKR 12.5M', status: 'Available', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                { code: 'A-102', type: '2 Bed Flat', price: 'PKR 12.5M', status: 'Reserved', color: 'bg-amber-50 text-amber-700 border-amber-200' },
                { code: 'B-201', type: '3 Bed Penthouse', price: 'PKR 22.0M', status: 'Sold', color: 'bg-slate-100 text-slate-600 border-slate-200' },
                { code: 'Shop-04', type: 'Commercial Shop', price: 'PKR 18.0M', status: 'Available', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
              ].map((unit, i) => (
                <div key={i} className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-slate-900 text-xs">{unit.code}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${unit.color}`}>{unit.status}</span>
                  </div>
                  <p className="text-xs text-slate-600">{unit.type}</p>
                  <p className="text-xs font-bold text-emerald-700">{unit.price}</p>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}