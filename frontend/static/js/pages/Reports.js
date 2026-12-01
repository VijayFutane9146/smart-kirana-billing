// =========================================================
// Sales Reports & Analytics Page
// =========================================================

window.ReportsPage = function ReportsPage() {
  const [period, setPeriod] = React.useState('this_month');
  const [report, setReport] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const timelineChartRef = React.useRef(null);
  const timelineInstanceRef = React.useRef(null);
  const paymentChartRef = React.useRef(null);
  const paymentInstanceRef = React.useRef(null);

  const loadReport = async () => {
    try {
      setLoading(true);
      const res = await window.kiranaApi.reports.getSales({ period });
      setReport(res);
      renderCharts(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadReport();
    return () => {
      if (timelineInstanceRef.current) timelineInstanceRef.current.destroy();
      if (paymentInstanceRef.current) paymentInstanceRef.current.destroy();
    };
  }, [period]);

  const renderCharts = (data) => {
    if (!window.Chart) return;

    // Timeline Bar/Line Chart
    if (timelineChartRef.current && data.timeline) {
      if (timelineInstanceRef.current) timelineInstanceRef.current.destroy();
      const ctx = timelineChartRef.current.getContext('2d');
      timelineInstanceRef.current = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels: data.timeline.map(t => t.sale_date.substring(5)),
          datasets: [{
            label: 'Daily Revenue (₹)',
            data: data.timeline.map(t => t.daily_revenue),
            backgroundColor: '#8b5cf6',
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: { grid: { display: false } },
            y: { ticks: { callback: v => `₹${v}` } }
          }
        }
      });
    }

    // Payment Mode Donut Chart
    if (paymentChartRef.current && data.payment_modes) {
      if (paymentInstanceRef.current) paymentInstanceRef.current.destroy();
      const ctx2 = paymentChartRef.current.getContext('2d');
      timelineInstanceRef.current = new window.Chart(ctx2, {
        type: 'doughnut',
        data: {
          labels: data.payment_modes.map(p => p.payment_method.toUpperCase()),
          datasets: [{
            data: data.payment_modes.map(p => p.total),
            backgroundColor: ['#10b981', '#7c3aed', '#3b82f6', '#f59e0b']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom' }
          }
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Sales Reports & Business Intelligence
          </h2>
          <p className="text-xs text-slate-500">
            Analyze daily revenue, gross profit, payment channels and top-moving groceries
          </p>
        </div>

        {/* Period Selector Tabs */}
        <div className="flex bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-purple-100 dark:border-slate-800 self-start sm:self-auto shadow-sm">
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'this_week', label: 'Last 7 Days' },
            { id: 'this_month', label: 'Last 30 Days' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setPeriod(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                period === tab.id
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-purple-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Net Revenue</span>
          <p className="text-2xl font-black text-purple-700 dark:text-purple-300 mt-1 font-mono">
            ₹{(report?.summary?.total_revenue || 0).toLocaleString('en-IN')}
          </p>
          <span className="text-[10px] text-slate-400">{report?.summary?.total_bills || 0} customer bills</span>
        </div>

        <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Estimated Gross Profit</span>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1 font-mono">
            ₹{(report?.summary?.estimated_profit || 0).toLocaleString('en-IN')}
          </p>
          <span className="text-[10px] text-emerald-600 font-semibold">Margin after wholesale cost</span>
        </div>

        <div className="p-5 rounded-3xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Average Bill Size</span>
          <p className="text-2xl font-black text-indigo-700 dark:text-indigo-300 mt-1 font-mono">
            ₹{(report?.summary?.avg_order_value || 0).toFixed(2)}
          </p>
          <span className="text-[10px] text-slate-400">Average basket value</span>
        </div>

        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Discounts & Tax</span>
          <p className="text-2xl font-black text-amber-700 dark:text-amber-300 mt-1 font-mono">
            ₹{(report?.summary?.total_tax || 0).toFixed(2)}
          </p>
          <span className="text-[10px] text-slate-400">Discount given: ₹{(report?.summary?.total_discount || 0).toFixed(2)}</span>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-purple-100 dark:border-slate-800 shadow-sm">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">
            Revenue Daily Distribution
          </h3>
          <p className="text-xs text-slate-400 mb-4">Daily sales volume for selected period</p>
          <div className="h-64">
            <canvas ref={timelineChartRef}></canvas>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-purple-100 dark:border-slate-800 shadow-sm">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">
            Payment Mode Split
          </h3>
          <p className="text-xs text-slate-400 mb-4">Cash vs UPI vs Card revenue</p>
          <div className="h-64">
            <canvas ref={paymentChartRef}></canvas>
          </div>
        </div>
      </div>

      {/* Top 10 Best Selling Products */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-purple-100 dark:border-slate-800 shadow-sm overflow-hidden p-6">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">
          Top Moving Groceries
        </h3>
        <p className="text-xs text-slate-400 mb-4">Highest volume and revenue generating items</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-100 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Product Name</th>
                <th className="py-2.5 px-3">Barcode</th>
                <th className="py-2.5 px-3">Units Sold</th>
                <th className="py-2.5 px-3 text-right">Total Revenue Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50 dark:divide-slate-800/60">
              {report?.top_products?.map((p, idx) => (
                <tr key={idx} className="hover:bg-purple-50/30 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                    {p.product_name}
                  </td>
                  <td className="py-3 px-3 font-mono text-purple-600 font-semibold">
                    {p.barcode}
                  </td>
                  <td className="py-3 px-3 font-bold font-mono text-slate-700 dark:text-slate-300">
                    {p.total_qty} units
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-black text-purple-700 dark:text-purple-300 text-sm">
                    ₹{parseFloat(p.total_sales).toFixed(2)}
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
