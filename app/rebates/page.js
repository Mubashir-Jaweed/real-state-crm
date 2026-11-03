"use client";
import { useState, useEffect } from 'react';
import { Plus, Percent, DollarSign, User, Building2, Shield, MoreVertical } from 'lucide-react';

export default function RebatesPage() {
  const [rebates, setRebates] = useState([]);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    staff: '',
    project: '',
    commissionPercentage: '',
    ratePerSize: ''
  });

  const fetchDropdownReferences = async () => {
    try {
      const [userRes, projRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/projects')
      ]);
      const userData = await userRes.json();
      const projData = await projRes.json();

      if (userData.success) setUsers(userData.data);
      if (projData.success) setProjects(projData.data);
    } catch (err) {
      console.error('Error fetching rebate lookup options:', err);
    }
  };

  const fetchRebates = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rebates');
      const data = await res.json();
      if (data.success) {
        setRebates(data.data);
      }
    } catch (err) {
      console.error('Error fetching rebate configs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDropdownReferences();
    fetchRebates();
  }, []);

  const handleCreateRebate = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/rebates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setFormData({ staff: '', project: '', commissionPercentage: '', ratePerSize: '' });
        fetchRebates();
      } else {
        alert(data.message || 'Error creating rebate rule');
      }
    } catch (err) {
      alert('Failed to save rebate rule.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Rebate & Commission Config</h1>
          <p className="text-sm text-slate-500">Define agent commission percentages and sq ft rebate rates per project</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Plus size={18} /> Add Rebate Rule
        </button>
      </div>

      {/* Rebates Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading rebate rules...</div>
        ) : rebates.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No rebate configurations found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Staff Member</th>
                  <th className="px-6 py-3.5">Project Name</th>
                  <th className="px-6 py-3.5">Commission (%)</th>
                  <th className="px-6 py-3.5">Rate / Sq Ft (PKR)</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rebates.map((rebate) => (
                  <tr key={rebate._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {rebate.staff ? `${rebate.staff.firstName} ${rebate.staff.lastName}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-800">
                      {rebate.project?.projectName || 'N/A'}
                    </td>
                    <td className="px-6 py-4 font-bold text-blue-600 text-xs">
                      {rebate.commissionPercentage ? `${rebate.commissionPercentage}%` : '0%'}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-800">
                      {rebate.ratePerSize ? `PKR ${rebate.ratePerSize.toLocaleString()}` : '0'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-slate-400 hover:text-slate-600 p-1 rounded">
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Rebate Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">New Rebate Configuration</h2>
            <form onSubmit={handleCreateRebate} className="space-y-4">
              
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Select Staff Member *</label>
                <select
                  required
                  value={formData.staff}
                  onChange={(e) => setFormData({ ...formData, staff: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select User</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>{u.firstName} {u.lastName} ({u.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Select Project *</label>
                <select
                  required
                  value={formData.project}
                  onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>{p.projectName}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Commission (%)</label>
                  <input
                    type="number"
                    placeholder="2.5"
                    value={formData.commissionPercentage}
                    onChange={(e) => setFormData({ ...formData, commissionPercentage: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Rate Per Sq Ft / Unit</label>
                  <input
                    type="number"
                    placeholder="500"
                    value={formData.ratePerSize}
                    onChange={(e) => setFormData({ ...formData, ratePerSize: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-sm"
                >
                  Save Config
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}