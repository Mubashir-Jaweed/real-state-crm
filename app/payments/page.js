"use client";
import { useState, useEffect } from 'react';
import { Plus, Search, CreditCard, DollarSign, Calendar, FileText, CheckCircle2, User, Building2 } from 'lucide-react';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [methodFilter, setMethodFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    booking: '',
    client: '',
    amount: '',
    paymentMethod: 'Bank Transfer',
    paymentType: 'Installment',
    referenceNumber: '',
    paymentDate: new Date().toISOString().split('T')[0],
    remarks: ''
  });

  const methods = ['All', 'Cash', 'Bank Transfer', 'Cheque', 'Online Deposit'];

  const fetchBookingsList = async () => {
    try {
      const res = await fetch('/api/bookings');
      const data = await res.json();
      if (data.success) setBookings(data.data);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    }
  };

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const url = `/api/payments?method=${methodFilter}&search=${searchTerm}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setPayments(data.data);
      }
    } catch (err) {
      console.error('Error fetching payment ledger:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookingsList();
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [methodFilter, searchTerm]);

  const handleBookingSelect = (bookingId) => {
    const selectedBooking = bookings.find((b) => b._id === bookingId);
    if (selectedBooking) {
      setFormData((prev) => ({
        ...prev,
        booking: bookingId,
        client: selectedBooking.client?._id || ''
      }));
    } else {
      setFormData((prev) => ({ ...prev, booking: bookingId }));
    }
  };

  const handleCreatePayment = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setFormData({
          booking: '',
          client: '',
          amount: '',
          paymentMethod: 'Bank Transfer',
          paymentType: 'Installment',
          referenceNumber: '',
          paymentDate: new Date().toISOString().split('T')[0],
          remarks: ''
        });
        fetchPayments();
      } else {
        alert(data.message || 'Error collecting payment');
      }
    } catch (err) {
      alert('Failed to record payment.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Installments & Payment Ledger</h1>
          <p className="text-sm text-slate-500">Log payment collections, issue receipts, and track client installment histories</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-medium shadow-sm transition-all"
        >
          <Plus size={18} /> Record Payment
        </button>
      </div>

      {/* Search & Method Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search by receipt # or client..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="w-full sm:w-48 py-2 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 bg-white"
            >
              {methods.map((m) => (
                <option key={m} value={m}>{m === 'All' ? 'All Payment Methods' : m}</option>
              ))}
            </select>
          </div>

          <div className="text-sm text-slate-500">
            Total <span className="font-semibold text-slate-800">{payments.length}</span> receipts logged
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading payment ledger...</div>
        ) : payments.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No payment records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Receipt #</th>
                  <th className="px-6 py-3.5">Client</th>
                  <th className="px-6 py-3.5">Payment Type</th>
                  <th className="px-6 py-3.5">Method & Ref</th>
                  <th className="px-6 py-3.5">Amount Paid</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((pay) => (
                  <tr key={pay._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800">
                      {pay.receiptNumber || `#${pay._id.slice(-6).toUpperCase()}`}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {pay.client?.name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-700">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded border border-slate-200">
                        {pay.paymentType || 'Installment'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      <div className="font-semibold text-slate-800">{pay.paymentMethod}</div>
                      {pay.referenceNumber && <div className="text-slate-400 font-mono">Ref: {pay.referenceNumber}</div>}
                    </td>
                    <td className="px-6 py-4 font-bold text-emerald-600">
                      PKR {pay.amount ? pay.amount.toLocaleString() : '0'}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {pay.paymentDate ? new Date(pay.paymentDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {pay.status || 'Confirmed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Collect Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-800">Record Installment Payment</h2>
            <form onSubmit={handleCreatePayment} className="space-y-4">
              
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Select Active Booking *</label>
                <select
                  required
                  value={formData.booking}
                  onChange={(e) => handleBookingSelect(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Booking</option>
                  {bookings.map((b) => (
                    <option key={b._id} value={b._id}>
                      #{b._id.slice(-6).toUpperCase()} - {b.client?.name} ({b.project?.projectName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Payment Amount (PKR) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 150000"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Payment Method</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Online Deposit">Online Deposit</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Payment Category</label>
                  <select
                    value={formData.paymentType}
                    onChange={(e) => setFormData({ ...formData, paymentType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Installment">Installment</option>
                    <option value="Down Payment">Down Payment</option>
                    <option value="Possession Fee">Possession Fee</option>
                    <option value="Maintenance Fee">Maintenance Fee</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Transaction / Cheque Ref #</label>
                  <input
                    type="text"
                    placeholder="e.g. TRX992811"
                    value={formData.referenceNumber}
                    onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Payment Date</label>
                <input
                  type="date"
                  value={formData.paymentDate}
                  onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Remarks / Note</label>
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
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}