// =========================================================
// Admin Dashboard Component
// =========================================================

window.DashboardPage = function DashboardPage({ setActiveTab, onSelectBill }) {
  const [stats, setStats] = React.useState(null);
  const [recentBills, setRecentBills] = React.useState([]);
  const [lowStock, setLowStock] = React.useState([]);
  const [dailySales, setDailySales] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const chartRef = React.useRef(null);
  const chartInstanceRef = React.useRef(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsRes, chartsRes, billsRes, lowRes] = await Promise.all([
        window.kiranaApi.dashboard.getStats(),
        window.kiranaApi.dashboard.getCharts(),
        window.kiranaApi.dashboard.getRecentBills(),
        window.kiranaApi.dashboard.getLowStock()
      ]);

      setStats(statsRes.stats);
      setRecentBills(billsRes.recent_bills || []);
      setLowStock(lowRes.low_stock_products || []);
      setDailySales(chartsRes.daily_sales || []);
    } catch (e) {
      console.error('Failed to load dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadData();
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, []);

  React.useEffect(() => {
    if (!loading && chartRef.current && window.Chart) {
      const timer = setTimeout(() => {
        renderChart(dailySales);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [loading, dailySales]);

  const renderChart = (dailySales) => {
    if (!chartRef.current || !window.Chart) return;
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    // Map existing daily sales by date string
    const salesMap = {};
    (dailySales || []).forEach(d => {
      salesMap[d.sale_date] = parseFloat(d.total_amount) || 0;
    });

    // Build past 7 days dates array
    const labels = [];
    const values = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const monthDay = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
      labels.push(monthDay);
      values.push(salesMap[dateStr] || (i === 0 && dailySales.length > 0 ? (parseFloat(dailySales[dailySales.length - 1].total_amount) || 0) : 0));
    }

    const ctx = chartRef.current.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 240);
    gradient.addColorStop(0, 'rgba(124, 58, 237, 0.45)');
    gradient.addColorStop(1, 'rgba(124, 58, 237, 0.02)');

    chartInstanceRef.current = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: "Daily Revenue (₹)",
          data: values,
          borderColor: '#7c3aed',
          borderWidth: 3,
          backgroundColor: gradient,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#6d28d9',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1e1b4b',
            titleFont: { size: 12, weight: 'bold' },
            bodyFont: { size: 13 },
            padding: 10,
            cornerRadius: 10,
            callbacks: {
              label: (ctx) => ` Sales: ₹${parseFloat(ctx.parsed.y).toFixed(2)}`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 11 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(226, 232, 240, 0.6)' },
            ticks: {
              font: { size: 11 },
              callback: (val) => `₹${val}`
            }
          }
        }
      }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-semibold text-purple-700 dark:text-purple-300">Loading Dashboard Metrics...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Today's Total Sales",
      value: `₹${(stats?.today_sales || 0).toLocaleString('en-IN')}`,
      subtitle: `${stats?.today_bills || 0} bills today`,
      icon: (
        <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bg: "bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800"
    },
    {
      title: "Total Revenue",
      value: `₹${(stats?.total_revenue || 0).toLocaleString('en-IN')}`,
      subtitle: `Est. Profit ₹${(stats?.total_profit || 0).toLocaleString('en-IN')}`,
      icon: (
        <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      ),
      bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800"
    },
    {
      title: "Total Products",
      value: stats?.total_products || 0,
      subtitle: "Active items in store",
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      bg: "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800"
    },
    {
      title: "Total Customers",
      value: stats?.total_customers || 0,
      subtitle: "Registered regular buyers",
      icon: (
        <svg className="w-6 h-6 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      bg: "bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800"
    },
    {
      title: "Total Bills Generated",
      value: stats?.total_bills || 0,
      subtitle: "Lifetime completed transactions",
      icon: (
        <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800"
    },
    {
      title: "Low Stock Alert",
      value: stats?.low_stock_count || 0,
      subtitle: stats?.low_stock_count > 0 ? "Requires urgent reorder!" : "Stock levels healthy",
      icon: (
        <svg className="w-6 h-6 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
      bg: "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800",
      highlight: stats?.low_stock_count > 0
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Banner & Quick Action Buttons */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-800 to-indigo-900 rounded-3xl p-6 md:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10">
          <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold backdrop-blur">
            Kirana Point-of-Sale Terminal
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold mt-2 tracking-tight">
            Ready for Fast Billing & Barcode Scanning
          </h1>
          <p className="text-purple-200 text-sm mt-1 max-w-xl">
            Scan product barcodes with your webcam or barcode gun, add loose items, generate instant GST receipts, and track your daily sales.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap gap-3">
          <button
            onClick={() => setActiveTab('pos')}
            className="px-5 py-3 rounded-2xl bg-white text-purple-700 font-bold text-sm shadow-lg hover:bg-purple-50 transition flex items-center space-x-2"
          >
            <svg className="w-5 h-5 text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <span>Open POS Counter</span>
          </button>

          <button
            onClick={() => setActiveTab('scanner')}
            className="px-4 py-3 rounded-2xl bg-purple-600/60 hover:bg-purple-600 text-white font-bold text-sm border border-purple-400/40 backdrop-blur transition flex items-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
            </svg>
            <span>Webcam Scanner</span>
          </button>
        </div>

        {/* Decorative background circle */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 rounded-full bg-white/5 pointer-events-none"></div>
      </div>

      {/* 6 Key Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((card, idx) => (
          <div
            key={idx}
            className={`p-4 rounded-2xl border ${card.bg} card-hover transition relative overflow-hidden`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">
                {card.title}
              </span>
              <div className="p-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm">
                {card.icon}
              </div>
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {card.value}
            </div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1 truncate">
              {card.subtitle}
            </p>
          </div>
        ))}
      </div>

      {/* Main Content Grid: Chart + Low Stock Alert */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Trend Chart (2 Cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-purple-100 dark:border-slate-800 shadow-sm card-hover">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Sales Trend (Last 7 Days)
              </h3>
              <p className="text-xs text-slate-400">Revenue performance over recent billing days</p>
            </div>
            <button
              onClick={() => setActiveTab('reports')}
              className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center space-x-1"
            >
              <span>View Full Report</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div className="h-64 w-full">
            <canvas ref={chartRef}></canvas>
          </div>
        </div>

        {/* Low Stock Alert Box (1 Col) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-purple-100 dark:border-slate-800 shadow-sm card-hover flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping"></span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Low Stock Alert
                </h3>
              </div>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline"
              >
                Manage
              </button>
            </div>

            {lowStock.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <svg className="w-10 h-10 mx-auto text-emerald-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">All products in stock</p>
                <p className="text-[11px]">No items under low threshold.</p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-60 pr-1">
                {lowStock.map((prod) => (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight">
                        {prod.name}
                      </h4>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {prod.barcode} • {prod.category_name}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-extrabold text-rose-600 font-mono block">
                        {prod.stock_quantity} {prod.unit}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Min: {prod.min_stock_alert}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setActiveTab('inventory')}
            className="w-full mt-4 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5"
          >
            <span>Restock Inventory</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-purple-100 dark:border-slate-800 shadow-sm card-hover">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Recent Transactions
            </h3>
            <p className="text-xs text-slate-400">Latest completed counter sales and invoices</p>
          </div>
          <button
            onClick={() => setActiveTab('invoices')}
            className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline"
          >
            View All Invoices
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-100 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3">Invoice #</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Items</th>
                <th className="py-3 px-3">Grand Total</th>
                <th className="py-3 px-3">Payment</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50 dark:divide-slate-800/60">
              {recentBills.map((b) => (
                <tr key={b.id} className="hover:bg-purple-50/40 dark:hover:bg-slate-800/40 transition">
                  <td className="py-3 px-3 font-mono font-bold text-purple-700 dark:text-purple-400">
                    {b.invoice_number}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{b.customer_name}</p>
                    <span className="text-[10px] text-slate-400">{b.customer_phone}</span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-600 dark:text-slate-400">
                    {b.total_items} items
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white">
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
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      Completed
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => onSelectBill && onSelectBill(b.invoice_number)}
                      className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-purple-700 dark:text-purple-300 font-semibold text-[11px] transition"
                    >
                      View Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
