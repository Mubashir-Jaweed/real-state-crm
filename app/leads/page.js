'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { Search, Plus, Trash2, Edit2, Loader2, Phone, Mail, Tag, ChevronLeft, ChevronRight } from 'lucide-react';

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    leadNo: '',
    name: '',
    phone: '',
    email: '',
    project: '',
    source: 'Website',
    stage: 'New',
    priority: 'Medium',
    remarks: ''
  });

  useEffect(() => {
    loadLeads();
    loadProjects();
  }, [page, search, stageFilter, priorityFilter]);

  const loadLeads = async () => {
    setLoading(true);
    try {
      const res = await api.list('leads', {
        page,
        limit: 10,
        search,
        stage: stageFilter,
        priority: priorityFilter,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });
      setLeads(res.data || []);
      setTotalPages(res.totalPages || 1);
      setTotalRecords(res.total || 0);
    } catch (err) {
      console.error('Failed to load leads:', err);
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

  const handleOpenModal = (lead = null) => {
    setError('');
    if (lead) {
      setEditingLead(lead);
      setFormData({
        leadNo: lead.leadNo || '',
        name: lead.name || '',
        phone: lead.phone || '',
        email: lead.email || '',
        project: lead.project?._id || lead.project || '',
        source: lead.source || 'Website',
        stage: lead.stage || 'New',
        priority: lead.priority || 'Medium',
        remarks: lead.remarks || ''
      });
    } else {
      setEditingLead(null);
      setFormData({
        leadNo: `LD-${Math.floor(1000 + Math.random() * 9000)}`,
        name: '',
        phone: '',
        email: '',
        project: projects[0]?._id || '',
        source: 'Website',
        stage: 'New',
        priority: 'Medium',
        remarks: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (editingLead) {
        await api.update('leads', editingLead._id, formData);
      } else {
        await api.create('leads', formData);
      }
      setIsModalOpen(false);
      loadLeads();
    } catch (err) {
      setError(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    try {
      await api.delete('leads', id);
      loadLeads();
    } catch (err) {
      alert(err.message || 'Failed to delete lead');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Header 
          title="Leads Pipeline Management" 
          primaryLabel="Add New Lead" 
          onPrimaryClick={() => handleOpenModal()} 
          searchValue={search}
          onSearchChange={(val) => { setSearch(val); setPage(1); }}
        />

        <main className="p-8 space-y-6">
          {/* Controls Bar */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <select 
                value={stageFilter} 
                onChange={(e) => { setStageFilter(e.target.value); setPage(1); }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium focus:outline-none"
              >
                <option value="">All Stages</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Interested">Interested</option>
                <option value="Close Won">Close Won</option>
                <option value="Close Loss">Close Loss</option>
              </select>

              <select 
                value={priorityFilter} 
                onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium focus:outline-none"
              >
                <option value="">All Priorities</option>
                <option value="Hot">Hot</option>
                <option value="Warm">Warm</option>
                <option value="Medium">Medium</option>
                <option value="Cold">Cold</option>
              </select>
            </div>

            <span className="text-xs font-semibold text-slate-500">
              Total Records: <strong className="text-slate-900">{totalRecords}</strong>
            </span>
          </div>

          {/* Real Leads Table */}
          <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs">
            {loading ? (
              <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">Fetching leads from database...</p>
              </div>
            ) : leads.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <Tag className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-semibold">No leads found in database.</p>
                <button 
                  onClick={() => handleOpenModal()} 
                  className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg"
                >
                  Create First Lead
                </button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Lead ID</th>
                    <th className="py-3.5 px-6">Customer</th>
                    <th className="py-3.5 px-6">Project</th>
                    <th className="py-3.5 px-6">Source</th>
                    <th className="py-3.5 px-6">Priority</th>
                    <th className="py-3.5 px-6">Stage</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                  {leads.map((lead) => (
                    <tr key={lead._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-mono text-emerald-700 font-bold">{lead.leadNo}</td>
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        <div>{lead.name}</div>
                        <div className="text-[10px] text-slate-400 font-normal">{lead.phone}</div>
                      </td>
                      <td className="py-4 px-6 text-slate-700">{lead.project?.name || 'Unassigned'}</td>
                      <td className="py-4 px-6 text-slate-500">{lead.source}</td>
                      <td className="py-4 px-6">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          lead.priority === 'Hot' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                          lead.priority === 'Warm' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {lead.priority}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 rounded-full font-semibold text-[10px] ${
                          lead.stage === 'Close Won' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          lead.stage === 'Close Loss' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                          'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}>
                          {lead.stage}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => handleOpenModal(lead)}
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleDelete(lead._id)}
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

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
                <div className="flex items-center gap-2">
                  <button 
                    disabled={page === 1} 
                    onClick={() => setPage(p => p - 1)}
                    className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-white disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button 
                    disabled={page === totalPages} 
                    onClick={() => setPage(p => p + 1)}
                    className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-white disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Modal Form */}
        <Modal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          title={editingLead ? "Edit Lead Record" : "Create New Lead"}
        >
          {error && (
            <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lead ID</label>
                <input 
                  type="text" 
                  value={formData.leadNo} 
                  onChange={(e) => setFormData({ ...formData, leadNo: e.target.value })} 
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none" 
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Name</label>
                <input 
                  type="text" 
                  value={formData.name} 
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none" 
                  required 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input 
                  type="text" 
                  value={formData.phone} 
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })} 
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none" 
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
                <input 
                  type="email" 
                  value={formData.email} 
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none" 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Project</label>
                <select 
                  value={formData.project} 
                  onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none"
                  required
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Source</label>
                <select 
                  value={formData.source} 
                  onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none"
                >
                  <option value="Website">Website</option>
                  <option value="Facebook">Facebook</option>
                  <option value="Instagram">Instagram</option>
                  <option value="Direct Call">Direct Call</option>
                  <option value="Referral">Referral</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stage</label>
                <select 
                  value={formData.stage} 
                  onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none"
                >
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Interested">Interested</option>
                  <option value="Close Won">Close Won</option>
                  <option value="Close Loss">Close Loss</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                <select 
                  value={formData.priority} 
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none"
                >
                  <option value="Cold">Cold</option>
                  <option value="Medium">Medium</option>
                  <option value="Warm">Warm</option>
                  <option value="Hot">Hot</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)} 
                className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={submitting}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingLead ? "Update Lead" : "Save Lead"}</span>
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}