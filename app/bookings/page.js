"use client";
import { useState, useEffect } from 'react';
import { Plus, Search, Calendar, FileText, User, Building2, Home, CreditCard, MoreVertical } from 'lucide-react';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [availableUnits, setAvailableUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    client: '',
    project: '',
    unit: '',
    bookingDate: new Date().toISOString().split('T')[0],
    totalAmount: '',
    downPayment: '',
    status: 'Confirmed',
    remarks: ''
  });

  const tabs = ['All', 'Confirmed', 'Pending', 'Cancelled', 'Completed'];

  // Fetch dropdown options for Client, Project, and Available Units
  const fetchDropdownData = async () => {
    try {
      const [clientRes, projectRes, inventoryRes] = await Promise.all([
        fetch('/api/clients'),
        fetch('/api/projects'),
        fetch('/api/inventory?status=Available')
      ]);

      const clientData = await clientRes.json();
      const projectData = await projectRes.json();
      const inventoryData = await inventoryRes.json();

      if (clientData.success) setClients(clientData.data);
      if (projectData.success) setProjects(projectData.data);
      if (inventoryData.success) setAvailableUnits(inventoryData.data);
    } catch (err) {
      console.error('Error fetching dropdown references:', err);
    }
  };

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const url = `/api/bookings?status=${activeTab}&search=${searchTerm}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setBookings(data.data);
      }
    } catch (err) {
      console.error('Error fetching bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDropdownData();
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [activeTab, searchTerm]);

  // When a unit is selected in modal, auto-fill price if project matches
  const handleUnitSelect = (unitId) => {
    const selectedUnitObj = availableUnits.find((u) => u._id === unitId);
    if (selectedUnitObj) {
      setFormData((prev) => ({
        ...prev,
        unit: unitId,
        project: selectedUnitObj.project?._id || prev.project,
        totalAmount: selectedUnitObj.price || prev.totalAmount
      }));
    } else {
      setFormData((prev) => ({ ...prev, unit: unitId }));
    }
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setFormData({
          client: '',
          project: '',
          unit: '',
          bookingDate: new Date().toISOString().split('T')[0],
          totalAmount: '',
          downPayment: '',
          status: 'Confirmed',
          remarks: ''
        });
        fetchBookings();
        fetchDropdownData(); // Refresh available inventory units
      } else {
        alert(data.message || 'Error creating booking');
      }
    } catch (err) {
      alert('Failed to save booking record.');
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      Confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      Pending: 'bg-amber-100 text-amber-800 border-amber-200',
      Cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
      Completed: 'bg-blue-100 text-blue-800 border-blue-200'
    };
    return (
      <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${colors[status] || 'bg-slate-100 text-slate-700'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Booking Management</h1>
          <p className="text-sm text-slate-500">Record unit sales, manage down payments, and track client property allocations</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Plus size={18} /> New Booking
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search by client, unit # or project..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            />
          </div>

          <div className="text-sm text-slate-500">
            Total <span className="font-semibold text-slate-800">{bookings.length}</span> bookings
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

      {/* Bookings Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No bookings found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Booking Ref</th>
                  <th className="px-6 py-3.5">Client Details</th>
                  <th className="px-6 py-3.5">Project & Unit</th>
                  <th className="px-6 py-3.5">Financials</th>
                  <th className="px-6 py-3.5">Booking Date</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs text-slate-600">
                      #{booking._id.slice(-6).toUpperCase()}
                    </td>
                    <td className="px-6 py-4 space-y-0.5">
                      <div className="font-semibold text-slate-800">{booking.client?.name || 'N/A'}</div>
                      <div className="text-xs text-slate-500">{booking.client?.phone || ''}</div>
                    </td>
                    <td className="px-6 py-4 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-800">{booking.project?.projectName || 'N/A'}</div>
                      <div className="text-xs text-slate-500">
                        Unit: <span className="font-bold text-slate-700">{booking.unit?.unitNumber || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 space-y-0.5">
                      <div className="text-xs font-bold text-slate-900">
                        PKR {booking.totalAmount ? booking.totalAmount.toLocaleString() : '0'}
                      </div>
                      <div className="text-xs text-emerald-600 font-medium">
                        Adv: PKR {booking.downPayment ? booking.downPayment.toLocaleString() : '0'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {booking.bookingDate ? new Date(booking.bookingDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(booking.status)}</td>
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

      {/* New Booking Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">Create New Booking</h2>
            <form onSubmit={handleCreateBooking} className="space-y-4">
              
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Select Client *</label>
                <select
                  required
                  value={formData.client}
                  onChange={(e) => setFormData({ ...formData, client: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Client</option>
                  {clients.map((c) => (
                    <option key={c._id} value={c._id}>{c.name} ({c.phone})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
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

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Available Unit *</label>
                  <select
                    required
                    value={formData.unit}
                    onChange={(e) => handleUnitSelect(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Available Unit</option>
                    {availableUnits.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.unitNumber} - {u.project?.projectName} ({u.price ? `PKR ${u.price}` : 'No Price'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Total Amount (PKR) *</label>
                  <input
                    type="number"
                    required
                    value={formData.totalAmount}
                    onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Down Payment (PKR)</label>
                  <input
                    type="number"
                    value={formData.downPayment}
                    onChange={(e) => setFormData({ ...formData, downPayment: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Booking Date</label>
                  <input
                    type="date"
                    value={formData.bookingDate}
                    onChange={(e) => setFormData({ ...formData, bookingDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Remarks / Payment Notes</label>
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
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-sm"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}