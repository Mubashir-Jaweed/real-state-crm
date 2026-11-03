"use client";
import { useState, useEffect } from 'react';
import { Plus, Search, PhoneIncoming, PhoneOutgoing, Play, Pause, User, Building2, Clock, Volume2 } from 'lucide-react';

export default function RecordingsPage() {
  const [recordings, setRecordings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [playingAudio, setPlayingAudio] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    phoneExt: '',
    duration: '02:30',
    type: 'INCOMING',
    audioFile: ''
  });

  const tabs = ['All', 'INCOMING', 'OUTGOING'];

  const fetchRecordings = async () => {
    setLoading(true);
    try {
      const url = `/api/recordings?type=${activeTab}&search=${searchTerm}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setRecordings(data.data);
      }
    } catch (err) {
      console.error('Error fetching call recordings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecordings();
  }, [activeTab, searchTerm]);

  const handleCreateRecording = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/recordings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setFormData({ phoneExt: '', duration: '02:30', type: 'INCOMING', audioFile: '' });
        fetchRecordings();
      } else {
        alert(data.message || 'Error creating recording log');
      }
    } catch (err) {
      alert('Failed to save recording log.');
    }
  };

  const toggleAudio = (id) => {
    if (playingAudio === id) {
      setPlayingAudio(null);
    } else {
      setPlayingAudio(id);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Call Recordings & Audio Logs</h1>
          <p className="text-sm text-slate-500">Monitor inbound/outbound telephonic interactions, agent extension logs, and call audio</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Plus size={18} /> Add Call Log
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search by extension or duration..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            />
          </div>

          <div className="text-sm text-slate-500">
            Total <span className="font-semibold text-slate-800">{recordings.length}</span> audio logs
          </div>
        </div>

        {/* Status Filter Tabs */}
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

      {/* Recordings Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading call recordings...</div>
        ) : recordings.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No call recordings found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Call Type</th>
                  <th className="px-6 py-3.5">Extension</th>
                  <th className="px-6 py-3.5">Assigned Agent</th>
                  <th className="px-6 py-3.5">Associated Entity</th>
                  <th className="px-6 py-3.5">Duration</th>
                  <th className="px-6 py-3.5 text-center">Audio Player</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recordings.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${
                        rec.type === 'INCOMING'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : 'bg-blue-100 text-blue-800 border-blue-200'
                      }`}>
                        {rec.type === 'INCOMING' ? <PhoneIncoming size={12} /> : <PhoneOutgoing size={12} />}
                        {rec.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-800">
                      Ext: {rec.phoneExt || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-800">
                      {rec.assignedTo ? `${rec.assignedTo.firstName} ${rec.assignedTo.lastName}` : 'Unassigned'}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {rec.lead ? (
                        <span>Lead: <strong>{rec.lead.name}</strong></span>
                      ) : rec.client ? (
                        <span>Client: <strong>{rec.client.name}</strong></span>
                      ) : (
                        <span className="text-slate-400 italic">General Call</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600 font-mono">
                      <div className="flex items-center gap-1">
                        <Clock size={13} className="text-slate-400" /> {rec.duration || '00:00'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => toggleAudio(rec._id)}
                        className={`p-2 rounded-full transition-colors ${
                          playingAudio === rec._id
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {playingAudio === rec._id ? <Pause size={14} /> : <Play size={14} />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">Add Call Recording Log</h2>
            <form onSubmit={handleCreateRecording} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone Extension *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 104"
                  value={formData.phoneExt}
                  onChange={(e) => setFormData({ ...formData, phoneExt: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="INCOMING">INCOMING</option>
                    <option value="OUTGOING">OUTGOING</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Duration (mm:ss)</label>
                  <input
                    type="text"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Audio Recording URL</label>
                <input
                  type="text"
                  placeholder="https://s3.amazonaws.com/bucket/recording123.mp3"
                  value={formData.audioFile}
                  onChange={(e) => setFormData({ ...formData, audioFile: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-sm"
                >
                  Save Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}