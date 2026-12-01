// =========================================================
// Invoices & Billing History Page
// =========================================================

window.InvoicesPage = function InvoicesPage({ onSelectBill }) {
  const [bills, setBills] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [dateFilter, setDateFilter] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  const loadBills = async () => {
    try {
      setLoading(true);
      const res = await window.kiranaApi.billing.listBills({
        search,
        date: dateFilter,
        limit: 100
      });
      setBills(res.bills || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadBills();
  }, [search, dateFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Invoices & Receipt Records
          </h2>
          <p className="text-xs text-slate-500">
            Audit all customer bills, re-print thermal slips, and track historical revenue
          </p>
        </div>

        <a
          href={window.kiranaApi.reports.getExportUrl('sales')}
          className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs rounded-2xl shadow-lg purple-glow flex items-center space-x-2 transition self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>Export All Invoices (CSV)</span>
        </a>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-purple-100 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <svg className="w-4 h-4 text-purple-500 absolute inset-y-0 left-3 my-auto pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by invoice # (e.g. INV-20261130-0001) or customer phone..."
            className="w-full pl-9 pr-4 py-2 bg-purple-50/50 dark:bg-slate-800 border border-purple-200/80 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
          />
        </div>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 bg-purple-50/50 dark:bg-slate-800 border border-purple-200/80 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none"
        />

        {dateFilter && (
          <button
            onClick={() => setDateFilter('')}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold rounded-xl"
          >
            Clear Date
          </button>
        )}
      </div>

      {/* Bills Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-purple-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-100 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider bg-purple-50/40 dark:bg-slate-800/50">
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-3">Customer Details</th>
                <th className="py-3.5 px-3">Cashier</th>
                <th className="py-3.5 px-3">Items Qty</th>
                <th className="py-3.5 px-3">Grand Total</th>
                <th className="py-3.5 px-3">Payment</th>
                <th className="py-3.5 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50 dark:divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    Loading billing history...
                  </td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No bills found for the selected query.
                  </td>
                </tr>
              ) : (
                bills.map((b) => (
                  <tr key={b.id} className="hover:bg-purple-50/30 dark:hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-mono font-bold text-purple-700 dark:text-purple-400">
                      {b.invoice_number}
                    </td>

                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                      {b.created_at}
                    </td>

                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900 dark:text-white leading-tight">
                        {b.customer_name}
                      </p>
                      <span className="text-[10px] text-slate-400 font-mono">{b.customer_phone}</span>
                    </td>

                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400 font-medium">
                      {b.cashier_name || 'Counter'}
                    </td>

                    <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">
                      {b.item_count} items
                    </td>

                    <td className="py-3 px-3 font-mono font-black text-slate-900 dark:text-white text-sm">
                      ₹{parseFloat(b.grand_total).toFixed(2)}
                    </td>

                    <td className="py-3 px-3 uppercase text-[10px] font-bold">
                      <span className={`px-2 py-0.5 rounded-full ${
                        b.payment_method === 'upi'
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      }`}>
                        {b.payment_method}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onSelectBill && onSelectBill(b.invoice_number)}
                        className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-bold text-[11px] shadow-sm transition flex items-center space-x-1 ml-auto"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        <span>View / Print</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
