"use client";
import { useState, useEffect } from 'react';
import { Plus, Search, Home, Building2, Tag, DollarSign, MoreVertical, Maximize2 } from 'lucide-react';

export default function InventoryPage() {
  const [units, setUnits] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [selectedProject, setSelectedProject] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    unitNumber: '',
    project: '',
    unitType: 'Apartment',
    floor: '',
    block: '',
    size: '',
    price: '',
    status: 'Available',
    remarks: ''
  });

  const tabs = ['All', 'Available', 'Booked', 'Hold', 'Sold'];

  // Fetch projects for dropdown selection
  const fetchProjectsList = async () => {
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      if (data.success) {
        setProjects(data.data);
      }
    } catch (err) {
      console.error('Error fetching project dropdown options:', err);
    }
  };

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const url = `/api/inventory?status=${activeTab}&project=${selectedProject}&search=${searchTerm}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setUnits(data.data);
      }
    } catch (err) {
      console.error('Error fetching inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectsList();
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [activeTab, selectedProject, searchTerm]);

  const handleCreateUnit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setFormData({
          unitNumber: '',
          project: '',
          unitType: 'Apartment',
          floor: '',
          block: '',
          size: '',
          price: '',
          status: 'Available',
          remarks: ''
        });
        fetchInventory();
      } else {
        alert(data.message || 'Error creating inventory unit');
      }
    } catch (err) {
      alert('Failed to save inventory unit.');
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      Available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      Booked: 'bg-blue-100 text-blue-800 border-blue-200',
      Hold: 'bg-amber-100 text-amber-800 border-amber-200',
      Sold: 'bg-rose-100 text-rose-800 border-rose-200'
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
          <h1 className="text-2xl font-bold text-slate-800">Inventory Units</h1>
          <p className="text-sm text-slate-500">Monitor property stock, availability status, unit sizing, and floor pricing</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Plus size={18} /> Add New Unit
        </button>
      </div>

      {/* Filter Tabs, Project Selector & Search Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search by unit #, block, or type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>

            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full sm:w-56 py-2 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 bg-white"
            >
              <option value="All">All Projects</option>
              {projects.map((proj) => (
                <option key={proj._id} value={proj._id}>{proj.projectName}</option>
              ))}
            </select>
          </div>

          <div className="text-sm text-slate-500">
            Total <span className="font-semibold text-slate-800">{units.length}</span> units listed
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

      {/* Inventory Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading inventory units...</div>
        ) : units.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No inventory units found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Unit #</th>
                  <th className="px-6 py-3.5">Project</th>
                  <th className="px-6 py-3.5">Block / Floor</th>
                  <th className="px-6 py-3.5">Type & Size</th>
                  <th className="px-6 py-3.5">Total Price</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {units.map((unit) => (
                  <tr key={unit._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-800">{unit.unitNumber}</td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-700">
                      {unit.project ? unit.project.projectName : <span className="text-slate-400 italic">Unassigned</span>}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      Block: {unit.block || 'N/A'} | Floor: {unit.floor || 'N/A'}
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="text-xs font-medium text-slate-800">{unit.unitType || 'Apartment'}</div>
                      {unit.size && (
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                          <Maximize2 size={12} className="text-slate-400" /> {unit.size}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-900">
                      {unit.price ? `PKR ${unit.price.toLocaleString()}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(unit.status)}</td>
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

      {/* Add Inventory Unit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">Add Inventory Unit</h2>
            <form onSubmit={handleCreateUnit} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Project *</label>
                  <select
                    required
                    value={formData.project}
                    onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Project</option>
                    {projects.map((proj) => (
                      <option key={proj._id} value={proj._id}>{proj.projectName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Unit Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A-101"
                    value={formData.unitNumber}
                    onChange={(e) => setFormData({ ...formData, unitNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Block</label>
                  <input
                    type="text"
                    placeholder="Block A"
                    value={formData.block}
                    onChange={(e) => setFormData({ ...formData, block: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Floor</label>
                  <input
                    type="text"
                    placeholder="1st Floor"
                    value={formData.floor}
                    onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
                  <select
                    value={formData.unitType}
                    onChange={(e) => setFormData({ ...formData, unitType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Apartment">Apartment</option>
                    <option value="Shop">Shop</option>
                    <option value="Office">Office</option>
                    <option value="Penthouse">Penthouse</option>
                    <option value="Plot">Plot</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Unit Size (sq ft / sq yds)</label>
                  <input
                    type="text"
                    placeholder="1200 Sq Ft"
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Total Price (PKR)</label>
                  <input
                    type="number"
                    placeholder="7500000"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Available">Available</option>
                  <option value="Booked">Booked</option>
                  <option value="Hold">Hold</option>
                  <option value="Sold">Sold</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Remarks / Details</label>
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
                  Save Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}