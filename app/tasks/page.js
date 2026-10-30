'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { CheckSquare, Plus, Trash2, Edit2, Loader2, Clock, ChevronLeft, ChevronRight } from 'lucide-react';

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    priority: 'Hot',
    dueDate: '',
    status: 'Pending'
  });

  useEffect(() => {
    loadTasks();
  }, [page]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const res = await api.list('tasks', { page, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' });
      setTasks(res.data || []);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (task = null) => {
    setError('');
    if (task) {
      setEditingTask(task);
      setFormData({
        title: task.title || '',
        priority: task.priority || 'Hot',
        dueDate: task.dueDate ? task.dueDate.substring(0, 10) : '',
        status: task.status || 'Pending'
      });
    } else {
      setEditingTask(null);
      setFormData({
        title: '',
        priority: 'Hot',
        dueDate: new Date().toISOString().substring(0, 10),
        status: 'Pending'
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (editingTask) {
        await api.update('tasks', editingTask._id, formData);
      } else {
        await api.create('tasks', formData);
      }
      setIsModalOpen(false);
      loadTasks();
    } catch (err) {
      setError(err.message || 'Failed to save task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete('tasks', id);
      loadTasks();
    } catch (err) {
      alert(err.message || 'Failed to delete task');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Header title="Tasks & Follow-up Schedule" primaryLabel="Create Task" onPrimaryClick={() => handleOpenModal()} />

        <main className="p-8 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs">
            {loading ? (
              <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">Loading task schedule...</p>
              </div>
            ) : tasks.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <CheckSquare className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-semibold">No active follow-up tasks found.</p>
                <button onClick={() => handleOpenModal()} className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg">Schedule First Task</button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <div key={t._id} className="p-4 flex items-center justify-between hover:bg-slate-50/60 transition-colors">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" /> Due: {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'Today'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        t.priority === 'Hot' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                        t.priority === 'Warm' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {t.priority}
                      </span>
                      <button onClick={() => handleOpenModal(t)} className="p-1.5 text-slate-400 hover:text-emerald-600"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => handleDelete(t._id)} className="p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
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

        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingTask ? "Edit Follow-up Task" : "Create Task"}>
          {error && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">{error}</div>}
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title / Description</label>
              <input type="text" placeholder="e.g. Call Mr. Asad regarding site visit" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                <select value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <option value="Hot">Hot</option>
                  <option value="Warm">Warm</option>
                  <option value="Medium">Medium</option>
                  <option value="Cold">Cold</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
                <input type="date" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" required />
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-200 text-xs font-semibold rounded-lg">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5">{submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Task</button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}