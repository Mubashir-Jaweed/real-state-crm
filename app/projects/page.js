'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { Layers, Plus, Trash2, Edit2, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

export default function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    unitCode: '',
    projectId: '',
    type: '2 Bed Flat',
    size: '1200 Sq Ft',
    price: '',
    status: 'Available'
  });

  useEffect(() => {
    loadInventory();
    loadProjects();
  }, [page, search, statusFilter]);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const res = await api.list('inventory', {
        page,
        limit: 12,
        search,
        status: statusFilter,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });
      setInventory(res.data || []);
      setTotalPages(res.totalPages || 1);
      setTotalRecords(res.total || 0);
    } catch (err) {
      console.error('Failed to load inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const res = await api.list('projects', { limit: 100 });
      setProjects(res.data || []);
    } catch (err) {
      console.error('Failed to load projects dropdown:', err);
    }
  };

  const handleOpenModal = (unit = null) => {
    setError('');
    if (unit) {
      setEditingUnit(unit);
      setFormData({
        unitCode: unit.unitCode || '',
        projectId: unit.projectId?._id || unit.projectId || '',
        type: unit.type || '2 Bed Flat',
        size: unit.size || '1200 Sq Ft',
        price: unit.price || '',
        status: unit.status || 'Available'
      });
    } else {
      setEditingUnit(null);
      setFormData({
        unitCode: `U-${Math.floor(100 + Math.random() * 900)}`,
        projectId: projects[0]?._id || '',
        type: '2 Bed Flat',
        size: '1200 Sq Ft',
        price: '',
        status: 'Available'
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (editingUnit) {
        await api.update('inventory', editingUnit._id, formData);
      } else {
        await api.create('inventory', formData);
      }
      setIsModalOpen(false);
      loadInventory();
    } catch (err) {
      setError(err.message || 'Failed to save inventory unit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this unit?')) return;
    try {
      await api.delete('inventory', id);
      loadInventory();
    } catch (err) {
      alert(err.message || 'Failed to delete unit');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Header 
          title="Property Units & Inventory" 
          primaryLabel="Add Unit" 
          onPrimaryClick={() => handleOpenModal()} 
          searchValue={search}
          onSearchChange={(val) => { setSearch(val); setPage(1); }}
        />

        <main className="p-8 space-y-6">
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <select 
                value={statusFilter} 
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Reserved">Reserved</option>
                <option value="Sold">Sold</option>
              </select>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Total Units: <strong className="text-slate-900">{totalRecords}</strong>
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
              <p className="text-xs text-slate-500 font-medium">Loading unit inventory...</p>
            </div>
          ) : inventory.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-xl border border-slate-200/80 space-y-3">
              <Layers className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500 font-semibold">No property units found in database.</p>
              <button 
                onClick={() => handleOpenModal()} 
                className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg"
              >
                Add First Unit
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {inventory.map((unit) => (
                <div key={unit._id} className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-3 shadow-xs hover:border-slate-300 transition-all">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-slate-900 text-xs">{unit.unitCode}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                      unit.status === 'Available' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      unit.status === 'Reserved' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {unit.status}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{unit.type}</p>
                    <p className="text-[11px] text-slate-500">{unit.size || 'N/A'}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700">
                      PKR {unit.price ? Number(unit.price).toLocaleString() : 'N/A'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handleOpenModal(unit)} className="p-1 text-slate-400 hover:text-emerald-600"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => handleDelete(unit._id)} className="p-1 text-slate-400 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between">
              <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
              <div className="flex items-center gap-2">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
                <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}
        </main>

        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingUnit ? "Edit Unit Record" : "Add Inventory Unit"}>
          {error && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">{error}</div>}
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit Code</label>
                <input type="text" value={formData.unitCode} onChange={(e) => setFormData({ ...formData, unitCode: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Project</label>
                <select value={formData.projectId} onChange={(e) => setFormData({ ...formData, projectId: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required>
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit Type</label>
                <input type="text" placeholder="e.g. 2 Bed Flat / Shop" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Size (Sq Ft / Sq Yds)</label>
                <input type="text" value={formData.size} onChange={(e) => setFormData({ ...formData, size: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price (PKR)</label>
                <input type="number" placeholder="12500000" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <option value="Available">Available</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Sold">Sold</option>
                </select>
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-200 text-xs font-semibold rounded-lg">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5">{submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Unit</button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}