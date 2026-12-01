// =========================================================
// Customer Management Page
// =========================================================

window.CustomersPage = function CustomersPage({ onSelectBill }) {
  const [customers, setCustomers] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editCustomer, setEditCustomer] = React.useState(null);
  const [historyModal, setHistoryModal] = React.useState(false);
  const [selectedCustHistory, setSelectedCustHistory] = React.useState(null);
  const [formData, setFormData] = React.useState({
    name: '',
    phone: '',
    email: '',
    address: ''
  });

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const res = await window.kiranaApi.customers.list({ search });
      setCustomers(res.customers || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadCustomers();
  }, [search]);

  const handleOpenAdd = () => {
    setEditCustomer(null);
    setFormData({ name: '', phone: '', email: '', address: '' });
    setModalOpen(true);
  };

  const handleOpenEdit = (c) => {
    setEditCustomer(c);
    setFormData({
      name: c.name,
      phone: c.phone,
      email: c.email || '',
      address: c.address || ''
    });
    setModalOpen(true);
  };

  const handleOpenHistory = async (c) => {
    try {
      const res = await window.kiranaApi.customers.getHistory(c.id);
      setSelectedCustHistory(res);
      setHistoryModal(true);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editCustomer) {
        await window.kiranaApi.customers.update(editCustomer.id, formData);
      } else {
        await window.kiranaApi.customers.create(formData);
      }
      setModalOpen(false);
      loadCustomers();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Customer Directory (Khata & CRM)
          </h2>
          <p className="text-xs text-slate-500">
            Keep track of loyal neighbourhood customers, credit records, and purchase history
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs rounded-2xl shadow-lg purple-glow flex items-center space-x-2 transition self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          <span>Add New Customer</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-purple-100 dark:border-slate-800 shadow-sm">
        <div className="relative">
          <svg className="w-4 h-4 text-purple-500 absolute inset-y-0 left-3 my-auto pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer by name or mobile phone number..."
            className="w-full pl-9 pr-4 py-2 bg-purple-50/50 dark:bg-slate-800 border border-purple-200/80 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Customer Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-purple-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-100 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider bg-purple-50/40 dark:bg-slate-800/50">
                <th className="py-3.5 px-4">Customer Name</th>
                <th className="py-3.5 px-3">Phone Number</th>
                <th className="py-3.5 px-3">Email & Address</th>
                <th className="py-3.5 px-3">Store Visits</th>
                <th className="py-3.5 px-3">Total Purchases</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50 dark:divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-purple-50/30 dark:hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold flex items-center justify-center text-xs">
                          {c.name[0]?.toUpperCase()}
                        </div>
                        <span className="font-bold text-slate-900 dark:text-white">{c.name}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono font-semibold text-purple-700 dark:text-purple-400">
                      {c.phone}
                    </td>

                    <td className="py-3 px-3 text-slate-500">
                      <p>{c.email || '-'}</p>
                      <span className="text-[10px] text-slate-400 line-clamp-1">{c.address || ''}</span>
                    </td>

                    <td className="py-3 px-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                      {c.total_visits} visits
                    </td>

                    <td className="py-3 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                      ₹{parseFloat(c.total_purchases).toFixed(2)}
                    </td>

                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenHistory(c)}
                        className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 dark:bg-slate-800 text-purple-700 dark:text-purple-300 rounded-lg font-bold text-[11px] transition"
                        title="View Purchase Bills"
                      >
                        Invoices
                      </button>

                      <button
                        onClick={() => handleOpenEdit(c)}
                        className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-purple-50 dark:hover:bg-slate-800 transition"
                        title="Edit Customer"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-purple-100 dark:border-slate-800 animate-pop-in">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              {editCustomer ? 'Edit Customer' : 'Add New Customer'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98200 12345"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="ramesh@gmail.com"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Address / Landmark</label>
                <textarea
                  rows="2"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Flat 102, Shanti Niwas..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                ></textarea>
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold shadow purple-glow"
                >
                  {editCustomer ? 'Update Customer' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Purchase History Modal */}
      {historyModal && selectedCustHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-purple-100 dark:border-slate-800 max-h-[85vh] flex flex-col justify-between animate-pop-in">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-purple-100 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Purchase History for {selectedCustHistory.customer.name}
                  </h3>
                  <span className="text-xs text-purple-600 font-mono">
                    Phone: {selectedCustHistory.customer.phone} • Lifetime Purchases: ₹{parseFloat(selectedCustHistory.customer.total_purchases).toFixed(2)}
                  </span>
                </div>
                <button
                  onClick={() => setHistoryModal(false)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Bills List */}
              <div className="overflow-y-auto max-h-96 mt-4 space-y-2">
                {selectedCustHistory.bills.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-400">No invoices generated for this customer yet.</p>
                ) : (
                  selectedCustHistory.bills.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-purple-50/50 dark:bg-slate-800/50 border border-purple-100 dark:border-slate-800 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-purple-700 dark:text-purple-400 block">
                          {b.invoice_number}
                        </span>
                        <span className="text-[10px] text-slate-400">{b.created_at} • {b.item_count} items</span>
                      </div>

                      <div className="flex items-center space-x-3">
                        <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                          ₹{parseFloat(b.grand_total).toFixed(2)}
                        </span>
                        <button
                          onClick={() => {
                            setHistoryModal(false);
                            if (onSelectBill) onSelectBill(b.invoice_number);
                          }}
                          className="px-2.5 py-1 bg-purple-600 text-white font-bold rounded-lg text-[10px]"
                        >
                          View Receipt
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-purple-100 dark:border-slate-800 text-right">
              <button
                onClick={() => setHistoryModal(false)}
                className="px-5 py-2 bg-slate-100 dark:bg-slate-800 font-bold text-xs rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
