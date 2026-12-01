// =========================================================
// Inventory Management Page
// =========================================================

window.InventoryPage = function InventoryPage() {
  const [overview, setOverview] = React.useState(null);
  const [history, setHistory] = React.useState([]);
  const [products, setProducts] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [adjustModal, setAdjustModal] = React.useState(false);
  const [adjustForm, setAdjustForm] = React.useState({
    product_id: '',
    change_quantity: '',
    reason: 'restock',
    reference_id: '',
    notes: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [overRes, histRes, prodRes] = await Promise.all([
        window.kiranaApi.inventory.getOverview(),
        window.kiranaApi.inventory.getHistory({ limit: 50 }),
        window.kiranaApi.products.list()
      ]);
      setOverview(overRes.overview);
      setHistory(histRes.history || []);
      setProducts(prodRes.products || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadData();
  }, []);

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustForm.product_id || !adjustForm.change_quantity) {
      alert('Select product and enter quantity adjustment.');
      return;
    }

    try {
      await window.kiranaApi.inventory.adjustStock({
        product_id: parseInt(adjustForm.product_id),
        change_quantity: parseInt(adjustForm.change_quantity),
        reason: adjustForm.reason,
        reference_id: adjustForm.reference_id || 'MANUAL-ADJ',
        notes: adjustForm.notes
      });
      setAdjustModal(false);
      setAdjustForm({ product_id: '', change_quantity: '', reason: 'restock', reference_id: '', notes: '' });
      loadData();
    } catch (err) {
      alert(err.message || 'Stock adjustment failed');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Inventory & Stock Tracking
          </h2>
          <p className="text-xs text-slate-500">
            Real-time stock valuation, distributor restock adjustments, and audit trail
          </p>
        </div>

        <button
          onClick={() => setAdjustModal(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs rounded-2xl shadow-lg purple-glow flex items-center space-x-2 transition self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span>Adjust / Restock Item</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Units in Stock</span>
          <p className="text-2xl font-black text-purple-700 dark:text-purple-300 mt-1 font-mono">
            {overview?.total_units_in_stock || 0}
          </p>
          <span className="text-[10px] text-slate-400">Across {overview?.total_products || 0} items</span>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Stock Cost Value</span>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1 font-mono">
            ₹{(overview?.total_cost_value || 0).toLocaleString('en-IN')}
          </p>
          <span className="text-[10px] text-slate-400">At purchase wholesale cost</span>
        </div>

        <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Retail Value</span>
          <p className="text-2xl font-black text-indigo-700 dark:text-indigo-300 mt-1 font-mono">
            ₹{(overview?.total_retail_value || 0).toLocaleString('en-IN')}
          </p>
          <span className="text-[10px] text-slate-400">At counter selling price</span>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Low & Out of Stock</span>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 font-mono">
            {overview?.low_stock_count || 0} low / {overview?.out_of_stock_count || 0} out
          </p>
          <span className="text-[10px] text-rose-500 font-semibold">Requires reordering</span>
        </div>
      </div>

      {/* Inventory Audit History Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-purple-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-purple-100 dark:border-slate-800 flex justify-between items-center">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Inventory Movement Audit Log
            </h3>
            <p className="text-xs text-slate-400">Every sale deduction and restock recorded automatically</p>
          </div>
          <a
            href={window.kiranaApi.reports.getExportUrl('inventory')}
            className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 dark:bg-slate-800 text-purple-700 dark:text-purple-300 text-xs font-bold rounded-xl border border-purple-200 dark:border-slate-700 transition flex items-center space-x-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Export CSV</span>
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-100 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider bg-purple-50/40 dark:bg-slate-800/50">
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-3">Barcode</th>
                <th className="py-3 px-3">Movement Type</th>
                <th className="py-3 px-3">Qty Change</th>
                <th className="py-3 px-3">Remaining Stock</th>
                <th className="py-3 px-4">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50 dark:divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    Loading inventory history...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    No inventory movements recorded yet.
                  </td>
                </tr>
              ) : (
                history.map((h) => {
                  const isPositive = h.change_quantity > 0;
                  return (
                    <tr key={h.id} className="hover:bg-purple-50/30 dark:hover:bg-slate-800/30 transition">
                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                        {h.created_at}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {h.product_name}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-purple-700 dark:text-purple-400">
                        {h.barcode}
                      </td>
                      <td className="py-3 px-3 uppercase text-[10px] font-bold">
                        <span className={`px-2 py-0.5 rounded-full ${
                          h.reason === 'sale'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : h.reason === 'restock'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                        }`}>
                          {h.reason}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold">
                        <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>
                          {isPositive ? `+${h.change_quantity}` : h.change_quantity} {h.unit}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {h.remaining_stock} {h.unit}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-[11px] font-mono">
                        {h.reference_id || '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {adjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-purple-100 dark:border-slate-800 animate-pop-in">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Manual Stock Adjustment / Restock
            </h3>
            <form onSubmit={handleAdjustSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Select Product *</label>
                <select
                  required
                  value={adjustForm.product_id}
                  onChange={(e) => setAdjustForm({ ...adjustForm, product_id: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Current Stock: {p.stock_quantity})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Quantity Change (+ / -) *</label>
                  <input
                    type="number"
                    required
                    value={adjustForm.change_quantity}
                    onChange={(e) => setAdjustForm({ ...adjustForm, change_quantity: e.target.value })}
                    placeholder="+20 or -5"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Reason</label>
                  <select
                    value={adjustForm.reason}
                    onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-semibold"
                  >
                    <option value="restock">Restock / Purchase</option>
                    <option value="damage">Damage / Expired</option>
                    <option value="physical_count">Physical Count Sync</option>
                    <option value="return">Customer Return</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Reference ID (Invoice / PO #)</label>
                <input
                  type="text"
                  value={adjustForm.reference_id}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reference_id: e.target.value })}
                  placeholder="PO-20261130-01"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Notes / Remarks</label>
                <input
                  type="text"
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                  placeholder="Received from distributor"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setAdjustModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold shadow purple-glow"
                >
                  Apply Stock Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
