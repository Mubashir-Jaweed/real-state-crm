'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { BookmarkCheck, Plus, Trash2, Edit2, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [clients, setClients] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    bookingId: '',
    clientId: '',
    unitId: '',
    netSale: '',
    status: 'Confirmed'
  });

  useEffect(() => {
    loadBookings();
    loadDropdowns();
  }, [page]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await api.list('bookings', { page, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' });
      setBookings(res.data || []);
      setTotalPages(res.totalPages || 1);
      setTotalRecords(res.total || 0);
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDropdowns = async () => {
    try {
      const [cRes, iRes] = await Promise.all([
        api.list('clients', { limit: 100 }),
        api.list('inventory', { limit: 100 })
      ]);
      setClients(cRes.data || []);
      setInventory(iRes.data || []);
    } catch (err) {
      console.error('Failed to load dropdowns:', err);
    }
  };

  const handleOpenModal = () => {
    setError('');
    setFormData({
      bookingId: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
      clientId: clients[0]?._id || '',
      unitId: inventory[0]?._id || '',
      netSale: '',
      status: 'Confirmed'
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await api.create('bookings', formData);
      setIsModalOpen(false);
      loadBookings();
    } catch (err) {
      setError(err.message || 'Failed to process booking');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to cancel and delete this booking?')) return;
    try {
      await api.delete('bookings', id);
      loadBookings();
    } catch (err) {
      alert(err.message || 'Failed to delete booking');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Header title="Bookings & Down Payments" primaryLabel="New Booking" onPrimaryClick={() => handleOpenModal()} />

        <main className="p-8 space-y-6">
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Total Recorded Bookings: <strong className="text-slate-900">{totalRecords}</strong>
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs">
            {loading ? (
              <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">Fetching sales bookings...</p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <BookmarkCheck className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-semibold">No bookings registered in database yet.</p>
                <button onClick={() => handleOpenModal()} className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg">Create First Booking</button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Booking Ref</th>
                    <th className="py-3.5 px-6">Client</th>
                    <th className="py-3.5 px-6">Unit Reference</th>
                    <th className="py-3.5 px-6">Net Sale Amount</th>
                    <th className="py-3.5 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                  {bookings.map((bk) => (
                    <tr key={bk._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-mono font-bold text-emerald-700">{bk.bookingId}</td>
                      <td className="py-4 px-6 font-semibold text-slate-900">{bk.clientId?.name || 'Client Record'}</td>
                      <td className="py-4 px-6 font-mono text-slate-600">{bk.unitId?.unitCode || 'Unit Reference'}</td>
                      <td className="py-4 px-6 font-bold text-slate-900">PKR {bk.netSale ? Number(bk.netSale).toLocaleString() : '0'}</td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-[10px] font-bold border border-emerald-200">{bk.status}</span>
                          <button onClick={() => handleDelete(bk._id)} className="p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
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

        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Booking">
          {error && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">{error}</div>}
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Booking Ref ID</label>
              <input type="text" value={formData.bookingId} onChange={(e) => setFormData({ ...formData, bookingId: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Client</label>
                <select value={formData.clientId} onChange={(e) => setFormData({ ...formData, clientId: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required>
                  <option value="">Select Client</option>
                  {clients.map((c) => (
                    <option key={c._id} value={c._id}>{c.name} ({c.clientNo})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Unit</label>
                <select value={formData.unitId} onChange={(e) => setFormData({ ...formData, unitId: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required>
                  <option value="">Select Unit</option>
                  {inventory.map((i) => (
                    <option key={i._id} value={i._id}>{i.unitCode} - {i.type}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Net Sale Amount (PKR)</label>
              <input type="number" placeholder="15000000" value={formData.netSale} onChange={(e) => setFormData({ ...formData, netSale: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-200 text-xs font-semibold rounded-lg">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5">{submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Confirm Booking</button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}