"use client";
import { useState, useEffect } from 'react';
import { Plus, Target, Users, Calendar } from 'lucide-react';

export default function KPIsPage() {
  const [kpis, setKpis] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    team: 'FL-4 Office',
    user: '',
    month: 'October',
    year: 2026,
    salesTarget: 10000000,
    callsTarget: 150,
    meetingsTarget: 20
  });

  const fetchData = async () => {
    try {
      const [kpiRes, userRes] = await Promise.all([
        fetch('/api/kpis'),
        fetch('/api/users')
      ]);
      const kpiData = await kpiRes.json();
      const userData = await userRes.json();
      if (kpiData.success) setKpis(kpiData.data);
      if (userData.success) setUsers(userData.data);
    } catch (err) {
      console.error('Error fetching KPI data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/kpis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        fetchData();
      }
    } catch (err) {
      alert('Failed to set KPI targets');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sales KPIs & Targets</h1>
          <p className="text-sm text-slate-500">Assign monthly revenue, call, and meeting targets to sales staff</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 font-medium shadow-sm transition-all"
        >
          <Plus size={18} /> Assign Target KPI
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading KPI targets...</div>
        ) : kpis.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No KPI targets set yet.</div>
        ) : (
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Team</th>
                <th className="px-6 py-3.5">Agent</th>
                <th className="px-6 py-3.5">Period</th>
                <th className="px-6 py-3.5">Sales Target</th>
                <th className="px-6 py-3.5">Calls Target</th>
                <th className="px-6 py-3.5">Meetings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {kpis.map((k) => (
                <tr key={k._id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-semibold text-slate-800">{k.team}</td>
                  <td className="px-6 py-4 text-slate-800">{k.user ? `${k.user.firstName || ''} ${k.user.lastName || ''}` : 'N/A'}</td>
                  <td className="px-6 py-4 text-xs text-slate-500">{k.month} {k.year}</td>
                  <td className="px-6 py-4 font-bold text-emerald-600">PKR {k.salesTarget.toLocaleString()}</td>
                  <td className="px-6 py-4 text-xs font-semibold">{k.callsTarget} Calls</td>
                  <td className="px-6 py-4 text-xs font-semibold">{k.meetingsTarget} Meetings</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">Set Monthly KPI Target</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Team Name</label>
                  <input
                    type="text"
                    value={formData.team}
                    onChange={(e) => setFormData({ ...formData, team: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Select Agent *</label>
                  <select
                    required
                    value={formData.user}
                    onChange={(e) => setFormData({ ...formData, user: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800"
                  >
                    <option value="">Select User</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>{u.firstName} {u.lastName}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Sales Target (PKR)</label>
                  <input
                    type="number"
                    value={formData.salesTarget}
                    onChange={(e) => setFormData({ ...formData, salesTarget: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Calls Target</label>
                  <input
                    type="number"
                    value={formData.callsTarget}
                    onChange={(e) => setFormData({ ...formData, callsTarget: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-sm"
                >
                  Save Target
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}