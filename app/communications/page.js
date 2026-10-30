'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { Mail, Send, Trash2, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

export default function CommunicationsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    type: 'SMS',
    recipient: '',
    content: ''
  });

  useEffect(() => {
    loadLogs();
  }, [page]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.list('communications', { page, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' });
      setLogs(res.data || []);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      console.error('Failed to load communication logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = () => {
    setError('');
    setFormData({
      type: 'SMS',
      recipient: '',
      content: ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await api.create('communications', { ...formData, status: 'Sent' });
      setIsModalOpen(false);
      loadLogs();
    } catch (err) {
      setError(err.message || 'Failed to dispatch communication');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this communication log?')) return;
    try {
      await api.delete('communications', id);
      loadLogs();
    } catch (err) {
      alert(err.message || 'Failed to delete log');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Header title="Bulk Email & SMS Center" primaryLabel="Send Campaign" onPrimaryClick={() => handleOpenModal()} />

        <main className="p-8 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs">
            {loading ? (
              <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">Loading transmission logs...</p>
              </div>
            ) : logs.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <Mail className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-semibold">No campaign or message logs recorded yet.</p>
                <button onClick={() => handleOpenModal()} className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg">Send First Message</button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Channel</th>
                    <th className="py-3.5 px-6">Recipient</th>
                    <th className="py-3.5 px-6">Message Content</th>
                    <th className="py-3.5 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-900">{log.type}</td>
                      <td className="py-4 px-6 font-mono text-slate-600">{log.recipient}</td>
                      <td className="py-4 px-6 text-slate-700 max-w-md truncate">{log.content}</td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-[10px] font-bold border border-emerald-200">{log.status || 'Sent'}</span>
                          <button onClick={() => handleDelete(log._id)} className="p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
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

        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Dispatch Message Campaign">
          {error && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">{error}</div>}
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Channel Type</label>
                <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <option value="SMS">SMS Message</option>
                  <option value="Email">Email Message</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Recipient (Phone / Email)</label>
                <input type="text" placeholder="+923001234567 or email" value={formData.recipient} onChange={(e) => setFormData({ ...formData, recipient: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Message Body</label>
              <textarea rows={3} placeholder="Type your message here..." value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-200 text-xs font-semibold rounded-lg">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5">{submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Dispatch Now</button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}