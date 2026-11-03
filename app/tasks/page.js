"use client";
import { useState, useEffect } from 'react';
import { Plus, Search, CheckCircle2, Clock, Calendar, AlertCircle, User, Phone, MoreVertical, Trash2 } from 'lucide-react';

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: new Date().toISOString().split('T')[0],
    priority: 'Medium',
    status: 'Pending',
    lead: '',
    client: ''
  });

  const tabs = ['All', 'Pending', 'In Progress', 'Completed'];
  const priorities = ['All', 'High', 'Medium', 'Low'];

  // Fetch leads and clients for linking select fields
  const fetchDropdownReferences = async () => {
    try {
      const [leadRes, clientRes] = await Promise.all([
        fetch('/api/leads'),
        fetch('/api/clients')
      ]);
      const leadData = await leadRes.json();
      const clientData = await clientRes.json();

      if (leadData.success) setLeads(leadData.data);
      if (clientData.success) setClients(clientData.data);
    } catch (err) {
      console.error('Error fetching task lookup options:', err);
    }
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const url = `/api/tasks?status=${activeTab}&priority=${priorityFilter}&search=${searchTerm}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setTasks(data.data);
      }
    } catch (err) {
      console.error('Error fetching tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDropdownReferences();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [activeTab, priorityFilter, searchTerm]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setFormData({
          title: '',
          description: '',
          dueDate: new Date().toISOString().split('T')[0],
          priority: 'Medium',
          status: 'Pending',
          lead: '',
          client: ''
        });
        fetchTasks();
      } else {
        alert(data.message || 'Error creating task');
      }
    } catch (err) {
      alert('Failed to save task.');
    }
  };

  const toggleTaskStatus = async (taskId, currentStatus) => {
    const newStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        fetchTasks();
      }
    } catch (err) {
      console.error('Error toggling task status:', err);
    }
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      High: 'bg-rose-100 text-rose-800 border-rose-200',
      Medium: 'bg-amber-100 text-amber-800 border-amber-200',
      Low: 'bg-slate-100 text-slate-700 border-slate-200'
    };
    return (
      <span className={`px-2 py-0.5 text-xs font-semibold rounded-md border ${colors[priority] || 'bg-slate-100 text-slate-700'}`}>
        {priority}
      </span>
    );
  };

  const getStatusBadge = (status) => {
    const colors = {
      Completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      'In Progress': 'bg-blue-100 text-blue-800 border-blue-200',
      Pending: 'bg-amber-100 text-amber-800 border-amber-200'
    };
    return (
      <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${colors[status] || 'bg-slate-100 text-slate-700'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tasks & Follow-ups</h1>
          <p className="text-sm text-slate-500">Organize agent tasks, scheduled calls, site visits, and pending activities</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Plus size={18} /> Add New Task
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search tasks by title or details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full sm:w-44 py-2 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 bg-white"
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>

          <div className="text-sm text-slate-500">
            Total <span className="font-semibold text-slate-800">{tasks.length}</span> tasks listed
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

      {/* Tasks List Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No tasks found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5 w-12 text-center">Done</th>
                  <th className="px-6 py-3.5">Task Description</th>
                  <th className="px-6 py-3.5">Related Lead / Client</th>
                  <th className="px-6 py-3.5">Due Date</th>
                  <th className="px-6 py-3.5">Priority</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => (
                  <tr key={task._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => toggleTaskStatus(task._id, task.status)}
                        className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                          task.status === 'Completed'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 hover:border-blue-500 text-transparent'
                        }`}
                      >
                        ✓
                      </button>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className={`font-semibold ${task.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        {task.title}
                      </div>
                      {task.description && (
                        <div className="text-xs text-slate-500 line-clamp-1">{task.description}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {task.lead ? (
                        <div className="flex items-center gap-1 font-medium text-slate-800">
                          <User size={13} className="text-slate-400" /> Lead: {task.lead.name}
                        </div>
                      ) : task.client ? (
                        <div className="flex items-center gap-1 font-medium text-slate-800">
                          <User size={13} className="text-slate-400" /> Client: {task.client.name}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">General Task</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={13} className="text-slate-400" />
                        <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No date'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">{getPriorityBadge(task.priority)}</td>
                    <td className="px-6 py-4">{getStatusBadge(task.status)}</td>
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

      {/* Add Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">Add New Task</h2>
            <form onSubmit={handleCreateTask} className="space-y-4">
              
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Call client for site visit confirmation"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Link Lead</label>
                  <select
                    value={formData.lead}
                    onChange={(e) => setFormData({ ...formData, lead: e.target.value, client: '' })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">None (Optional)</option>
                    {leads.map((l) => (
                      <option key={l._id} value={l._id}>{l.name} ({l.phone})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Link Client</label>
                  <select
                    value={formData.client}
                    onChange={(e) => setFormData({ ...formData, client: e.target.value, lead: '' })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">None (Optional)</option>
                    {clients.map((c) => (
                      <option key={c._id} value={c._id}>{c.name} ({c.phone})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Task Details / Instructions</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}