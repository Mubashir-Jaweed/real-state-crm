'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { Search, Plus, Trash2, Edit2, Loader2, UserCheck, ChevronLeft, ChevronRight } from 'lucide-react';

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [search, setSearch] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    clientNo: '',
    name: '',
    phone: '',
    email: '',
    cnic: '',
    city: 'Karachi'
  });

  useEffect(() => {
    loadClients();
  }, [page, search]);

  const loadClients = async () => {
    setLoading(true);
    try {
      const res = await api.list('clients', {
        page,
        limit: 10,
        search,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });
      setClients(res.data || []);
      setTotalPages(res.totalPages || 1);
      setTotalRecords(res.total || 0);
    } catch (err) {
      console.error('Failed to load clients:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (client = null) => {
    setError('');
    if (client) {
      setEditingClient(client);
      setFormData({
        clientNo: client.clientNo || '',
        name: client.name || '',
        phone: client.phone || '',
        email: client.email || '',
        cnic: client.cnic || '',
        city: client.city || 'Karachi'
      });
    } else {
      setEditingClient(null);
      setFormData({
        clientNo: `CL-${Math.floor(100 + Math.random() * 900)}`,
        name: '',
        phone: '',
        email: '',
        cnic: '',
        city: 'Karachi'
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (editingClient) {
        await api.update('clients', editingClient._id, formData);
      } else {
        await api.create('clients', formData);
      }
      setIsModalOpen(false);
      loadClients();
    } catch (err) {
      setError(err.message || 'Failed to save client');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this client?')) return;
    try {
      await api.delete('clients', id);
      loadClients();
    } catch (err) {
      alert(err.message || 'Failed to delete client');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Header 
          title="Client Directory" 
          primaryLabel="Add Client" 
          onPrimaryClick={() => handleOpenModal()} 
          searchValue={search}
          onSearchChange={(val) => { setSearch(val); setPage(1); }}
        />

        <main className="p-8 space-y-6">
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Total Clients Registered: <strong className="text-slate-900">{totalRecords}</strong>
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs">
            {loading ? (
              <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">Fetching client profiles...</p>
              </div>
            ) : clients.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <UserCheck className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-semibold">No registered clients found in database.</p>
                <button 
                  onClick={() => handleOpenModal()} 
                  className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg"
                >
                  Add First Client
                </button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Client ID</th>
                    <th className="py-3.5 px-6">Client Name</th>
                    <th className="py-3.5 px-6">CNIC Number</th>
                    <th className="py-3.5 px-6">City</th>
                    <th className="py-3.5 px-6">Phone</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                  {clients.map((client) => (
                    <tr key={client._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-mono font-bold text-slate-900">{client.clientNo}</td>
                      <td className="py-4 px-6 font-semibold text-slate-900">{client.name}</td>
                      <td className="py-4 px-6 font-mono text-slate-600">{client.cnic || 'N/A'}</td>
                      <td className="py-4 px-6 text-slate-600">{client.city}</td>
                      <td className="py-4 px-6 text-slate-600">{client.phone}</td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => handleOpenModal(client)}
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleDelete(client._id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {totalPages > 1 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
                <div className="flex items-center gap-2">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
                  <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
                </div>
              </div>
            )}
          </div>
        </main>

        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingClient ? "Edit Client Profile" : "Register Client"}>
          {error && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">{error}</div>}
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Client ID</label>
                <input type="text" value={formData.clientNo} onChange={(e) => setFormData({ ...formData, clientNo: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">CNIC Number</label>
                <input type="text" placeholder="42101-1234567-1" value={formData.cnic} onChange={(e) => setFormData({ ...formData, cnic: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input type="text" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" />
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-200 text-xs font-semibold rounded-lg">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5">{submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Client</button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}