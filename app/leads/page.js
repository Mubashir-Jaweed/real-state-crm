"use client";
import { useState, useEffect } from 'react';
import { Plus, Search, Phone, Mail, Building2, User, Tag, MapPin, Edit2 } from 'lucide-react';

const EMPTY_FORM = {
  name: '',
  phone: '',
  email: '',
  source: 'Facebook Ads',
  status: 'Open',
  priority: 'Medium',
  budgetMin: '',
  budgetMax: '',
  areaOfInterest: '',
  project: '',
  assignTo: '',
  remarks: ''
};

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [selectedSource, setSelectedSource] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const tabs = ['All', 'Open', 'In Progress', 'Close Won', 'Close Loss'];
  const sources = ['All', 'Facebook Ads', 'Google Ads', 'Walk-in', 'Referral', 'Website Inquiry', 'Direct Call'];

  const fetchDropdownData = async () => {
    try {
      const [userRes, projRes, areaRes] = await Promise.all([
        fetch('/api/users', { credentials: 'include' }),
        fetch('/api/projects', { credentials: 'include' }),
        fetch('/api/areas', { credentials: 'include' })
      ]);
      const [userData, projData, areaData] = await Promise.all([
        userRes.json(),
        projRes.json(),
        areaRes.json()
      ]);

      if (userData.success) setUsers(userData.data);
      if (projData.success) setProjects(projData.data);
      if (areaData.success) setAreas(areaData.data);
    } catch (err) {
      console.error('Error fetching dropdown references:', err);
    }
  };

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const url = `/api/leads?status=${encodeURIComponent(activeTab)}&source=${encodeURIComponent(selectedSource)}&search=${encodeURIComponent(searchTerm)}`;
      const res = await fetch(url, { credentials: 'include' });
      const data = await res.json();
      if (data.success) {
        setLeads(data.data);
      }
    } catch (err) {
      console.error('Error fetching leads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDropdownData();
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [activeTab, selectedSource, searchTerm]);

  const openCreateModal = () => {
    setEditingLeadId(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (lead) => {
    setEditingLeadId(lead._id);
    setFormData({
      name: lead.name || '',
      phone: lead.phone || '',
      email: lead.email || '',
      source: lead.source || 'Direct Call',
      status: lead.status || 'Open',
      priority: lead.priority || 'Medium',
      budgetMin: lead.budgetMin ? String(lead.budgetMin) : '',
      budgetMax: lead.budgetMax ? String(lead.budgetMax) : '',
      areaOfInterest: lead.areaName || lead.areaOfInterest?.name || '',
      project: lead.project?._id || '',
      assignTo: lead.assignTo?._id || lead.assignedTo?._id || '',
      remarks: lead.remarks || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveLead = async (e) => {
    e.preventDefault();
    try {
      const endpoint = editingLeadId ? `/api/leads/${editingLeadId}` : '/api/leads';
      const method = editingLeadId ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setEditingLeadId(null);
        setFormData(EMPTY_FORM);
        fetchDropdownData();
        fetchLeads();
      } else {
        alert(data.message || 'Error saving lead');
      }
    } catch {
      alert('Failed to save lead record.');
    }
  };

  const handleStatusChange = async (leadId, nextStatus) => {
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (data.success) {
        fetchLeads();
      } else {
        alert(data.message || 'Failed to update status');
      }
    } catch {
      alert('Failed to update lead status.');
    }
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      High: 'bg-rose-100 text-rose-800 border-rose-200',
      Medium: 'bg-amber-100 text-amber-800 border-amber-200',
      Low: 'bg-slate-100 text-slate-700 border-slate-200'
    };
    return (
      <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${colors[priority] || 'bg-slate-100 text-slate-700'}`}>
        {priority}
      </span>
    );
  };

  const getStatusBadge = (status) => {
    const colors = {
      Open: 'bg-blue-100 text-blue-800 border-blue-200',
      'In Progress': 'bg-amber-100 text-amber-800 border-amber-200',
      'Close Won': 'bg-emerald-100 text-emerald-800 border-emerald-200',
      'Close Loss': 'bg-rose-100 text-rose-800 border-rose-200'
    };
    return (
      <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${colors[status] || 'bg-slate-100 text-slate-700'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Leads Pipeline</h1>
          <p className="text-sm text-slate-500">Track incoming inquiries, assign agents, monitor sources, and drive sales conversions</p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Plus size={18} /> Add New Lead
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search lead by name, phone, or area..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>

            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full sm:w-48 py-2 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 bg-white"
            >
              {sources.map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All Lead Sources' : s}</option>
              ))}
            </select>
          </div>

          <div className="text-sm text-slate-500">
            Showing <span className="font-semibold text-slate-800">{leads.length}</span> leads
          </div>
        </div>

        <div className="flex overflow-x-auto gap-2 border-t border-slate-100 pt-3">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading leads pipeline...</div>
        ) : leads.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No leads found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Lead Name</th>
                  <th className="px-6 py-3.5">Contact Details</th>
                  <th className="px-6 py-3.5">Source & Priority</th>
                  <th className="px-6 py-3.5">Area & Project</th>
                  <th className="px-6 py-3.5">Assigned Agent</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((lead) => {
                  const projectLabel = lead.project?.name || lead.project?.projectName;
                  const agentObj = lead.assignTo || lead.assignedTo;
                  return (
                    <tr key={lead._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-800">{lead.name}</td>
                      <td className="px-6 py-4 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                          <Phone size={13} className="text-slate-400" /> {lead.phone}
                        </div>
                        {lead.email && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Mail size={13} className="text-slate-400" /> {lead.email}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 space-y-1">
                        <div className="text-xs text-slate-600 flex items-center gap-1">
                          <Tag size={12} className="text-slate-400" /> {lead.source || 'Direct Call'}
                        </div>
                        <div>{getPriorityBadge(lead.priority)}</div>
                      </td>
                      <td className="px-6 py-4 space-y-1 text-xs">
                        {lead.areaName && (
                          <div className="flex items-center gap-1 text-slate-600">
                            <MapPin size={13} className="text-slate-400" /> {lead.areaName}
                          </div>
                        )}
                        {projectLabel ? (
                          <div className="flex items-center gap-1 font-semibold text-slate-800">
                            <Building2 size={13} className="text-slate-400" /> {projectLabel}
                          </div>
                        ) : (
                          !lead.areaName && <span className="text-slate-400 italic">Not Specified</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {agentObj ? (
                          <div className="flex items-center gap-1 font-medium text-slate-800">
                            <User size={13} className="text-slate-400" /> {agentObj.firstName} {agentObj.lastName}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(lead.status)}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <select
                            value={lead.status}
                            onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                            className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white text-slate-700"
                          >
                            <option value="Open">Open</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Close Won">Close Won</option>
                            <option value="Close Loss">Close Loss</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => openEditModal(lead)}
                            title="Edit Lead"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md border border-slate-200 transition-colors"
                          >
                            <Edit2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">
              {editingLeadId ? 'Edit Lead' : 'Record New Lead'}
            </h2>
            <form onSubmit={handleSaveLead} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Area of Interest</label>
                  <input
                    type="text"
                    list="areas-list"
                    placeholder="Select or type an area"
                    value={formData.areaOfInterest}
                    onChange={(e) => setFormData({ ...formData, areaOfInterest: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <datalist id="areas-list">
                    {areas.map((a) => (
                      <option key={a._id} value={a.name} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Source</label>
                  <select
                    value={formData.source}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Facebook Ads">Facebook Ads</option>
                    <option value="Google Ads">Google Ads</option>
                    <option value="Walk-in">Walk-in</option>
                    <option value="Referral">Referral</option>
                    <option value="Website Inquiry">Website Inquiry</option>
                    <option value="Direct Call">Direct Call</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Close Won">Close Won</option>
                    <option value="Close Loss">Close Loss</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Project</label>
                  <select
                    value={formData.project}
                    onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Project</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>{p.name || p.projectName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Assign Agent</label>
                  <select
                    value={formData.assignTo}
                    onChange={(e) => setFormData({ ...formData, assignTo: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>{u.firstName} {u.lastName}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Min Budget</label>
                  <input
                    type="number"
                    value={formData.budgetMin}
                    onChange={(e) => setFormData({ ...formData, budgetMin: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Max Budget</label>
                  <input
                    type="number"
                    value={formData.budgetMax}
                    onChange={(e) => setFormData({ ...formData, budgetMax: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Remarks / Notes</label>
                <textarea
                  rows={2}
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingLeadId(null);
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-sm"
                >
                  {editingLeadId ? 'Update Lead' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}