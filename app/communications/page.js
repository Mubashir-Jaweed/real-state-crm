"use client";
import { useState, useEffect } from 'react';
import { Send, MessageSquare, Phone, ShieldCheck, CheckCircle2, Search } from 'lucide-react';

export default function CommunicationsPage() {
  const [logs, setLogs] = useState([]);
  const [maskings, setMaskings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State initialized without hardcoded values
  const [formData, setFormData] = useState({
    recipientPhone: '',
    masking: '',
    message: ''
  });

  const fetchCommunications = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/communications');
      const data = await res.json();
      if (data.success) {
        const fetchedLogs = data.data.logs || [];
        const fetchedMaskings = data.data.maskings || [];

        setLogs(fetchedLogs);
        setMaskings(fetchedMaskings);

        // Dynamically set default masking header from DB if available
        if (fetchedMaskings.length > 0 && !formData.masking) {
          setFormData((prev) => ({ ...prev, masking: fetchedMaskings[0].maskName }));
        }
      }
    } catch (err) {
      console.error('Error fetching communication logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunications();
  }, []);

  const handleSendSMS = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/communications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setFormData({
          recipientPhone: '',
          masking: maskings[0]?.maskName || '',
          message: ''
        });
        fetchCommunications();
      } else {
        alert(data.message || 'Error recording SMS');
      }
    } catch (err) {
      alert('Failed to send message.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Communications & SMS Gateway</h1>
          <p className="text-sm text-slate-500">Dispatch client SMS alerts, SMS maskings, and monitor transmission history</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Send size={18} /> Send SMS Broadcast
        </button>
      </div>

      {/* Communications Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading communication history...</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No communication logs recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Recipient Number</th>
                  <th className="px-6 py-3.5">SMS Masking</th>
                  <th className="px-6 py-3.5">Message Content</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-800">
                      {log.recipientPhone}
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-blue-600">
                      {log.masking || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600 max-w-md truncate">
                      {log.message}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {log.status || 'Sent'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dispatch Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">Dispatch SMS</h2>
            <form onSubmit={handleSendSMS} className="space-y-4">
              
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">SMS Masking Header *</label>
                <select
                  required
                  value={formData.masking}
                  onChange={(e) => setFormData({ ...formData, masking: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {maskings.length === 0 ? (
                    <option value="">No Active Masking Found</option>
                  ) : (
                    maskings.map((m) => (
                      <option key={m._id} value={m.maskName}>{m.maskName}</option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Recipient Phone *</label>
                <input
                  type="text"
                  required
                  placeholder="+923001234567"
                  value={formData.recipientPhone}
                  onChange={(e) => setFormData({ ...formData, recipientPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">SMS Text Message *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Type your alert message..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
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
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-sm flex items-center gap-2"
                >
                  <Send size={14} /> Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}