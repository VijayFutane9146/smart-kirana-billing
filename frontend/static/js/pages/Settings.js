// =========================================================
// Settings & Store Configuration Page
// =========================================================

window.SettingsPage = function SettingsPage({ storeSettings, onSettingsUpdated }) {
  const [formData, setFormData] = React.useState({
    store_name: '',
    tagline: '',
    address: '',
    phone: '',
    email: '',
    gstin: '',
    upi_id: '',
    currency_symbol: '₹',
    tax_enabled: true,
    default_tax_rate: 5.0,
    low_stock_threshold: 10,
    receipt_footer: ''
  });
  const [dbStatus, setDbStatus] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [saveMsg, setSaveMsg] = React.useState('');
  const [pwdModal, setPwdModal] = React.useState(false);
  const [pwdForm, setPwdForm] = React.useState({ current_password: '', new_password: '' });
  const [pwdMsg, setPwdMsg] = React.useState('');

  React.useEffect(() => {
    if (storeSettings) {
      setFormData({
        store_name: storeSettings.store_name || '',
        tagline: storeSettings.tagline || '',
        address: storeSettings.address || '',
        phone: storeSettings.phone || '',
        email: storeSettings.email || '',
        gstin: storeSettings.gstin || '',
        upi_id: storeSettings.upi_id || '',
        currency_symbol: storeSettings.currency_symbol || '₹',
        tax_enabled: !!storeSettings.tax_enabled,
        default_tax_rate: storeSettings.default_tax_rate || 5.0,
        low_stock_threshold: storeSettings.low_stock_threshold || 10,
        receipt_footer: storeSettings.receipt_footer || ''
      });
    }

    // Fetch live DB status
    window.kiranaApi.settings.getDbStatus()
      .then(res => setDbStatus(res))
      .catch(e => console.error(e));
  }, [storeSettings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSaveMsg('');
      await window.kiranaApi.settings.update(formData);
      setSaveMsg('Settings saved successfully!');
      if (onSettingsUpdated) onSettingsUpdated();
    } catch (err) {
      setSaveMsg(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    if (confirm('Are you sure you want to re-seed the sample database? Current data will be refreshed.')) {
      try {
        const res = await window.kiranaApi.settings.resetDemo();
        alert(res.message);
        window.location.reload();
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      setPwdMsg('');
      const res = await window.kiranaApi.auth.changePassword(pwdForm.current_password, pwdForm.new_password);
      alert(res.message);
      setPwdModal(false);
      setPwdForm({ current_password: '', new_password: '' });
    } catch (err) {
      setPwdMsg(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Store Profile & Configuration
          </h2>
          <p className="text-xs text-slate-500">
            Customize invoice letterhead, tax GSTIN, UPI payment ID and database connectivity
          </p>
        </div>

        <button
          onClick={() => setPwdModal(true)}
          className="px-4 py-2 bg-purple-100 hover:bg-purple-200 dark:bg-slate-800 text-purple-700 dark:text-purple-300 font-bold text-xs rounded-xl transition flex items-center space-x-1.5 self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <span>Change Password</span>
        </button>
      </div>

      {saveMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center space-x-2">
          <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
          <span>{saveMsg}</span>
        </div>
      )}

      {/* Main Settings Form */}
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-purple-100 dark:border-slate-800 shadow-sm space-y-5 text-xs">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-purple-600 border-b border-purple-100 dark:border-slate-800 pb-2">
          1. Store & Bill Header Information
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold mb-1">Store / Business Name *</label>
            <input
              type="text"
              required
              value={formData.store_name}
              onChange={(e) => setFormData({ ...formData, store_name: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-bold"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Store Tagline / Slogan</label>
            <input
              type="text"
              value={formData.tagline}
              onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold mb-1">Store Address (Printed on Receipts) *</label>
          <textarea
            rows="2"
            required
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
          ></textarea>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-bold mb-1">Support Phone *</label>
            <input
              type="text"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Contact Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">GSTIN Tax Registration Number</label>
            <input
              type="text"
              value={formData.gstin}
              onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
            />
          </div>
        </div>

        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-purple-600 border-b border-purple-100 dark:border-slate-800 pt-4 pb-2">
          2. Payments, Tax & Stock Preferences
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-bold mb-1">Store UPI ID (For Dynamic QR)</label>
            <input
              type="text"
              value={formData.upi_id}
              onChange={(e) => setFormData({ ...formData, upi_id: e.target.value })}
              placeholder="smartkirana@upi"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Default GST Rate (%)</label>
            <input
              type="number"
              step="0.1"
              value={formData.default_tax_rate}
              onChange={(e) => setFormData({ ...formData, default_tax_rate: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Low Stock Warning Threshold</label>
            <input
              type="number"
              value={formData.low_stock_threshold}
              onChange={(e) => setFormData({ ...formData, low_stock_threshold: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold mb-1">Receipt Footer Note</label>
          <input
            type="text"
            value={formData.receipt_footer}
            onChange={(e) => setFormData({ ...formData, receipt_footer: e.target.value })}
            placeholder="Thank you for shopping with us! Visit again."
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 text-white font-bold rounded-2xl shadow-lg purple-glow transition flex items-center space-x-2"
          >
            {saving ? <span>Saving...</span> : <span>Save Store Settings</span>}
          </button>
        </div>
      </form>

      {/* Database Diagnostic Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-purple-100 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-purple-600">
          3. Database Diagnostics & Maintenance
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-purple-50 dark:bg-slate-800 border border-purple-100 dark:border-slate-700">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Active Engine</span>
            <span className="font-extrabold text-purple-700 dark:text-purple-300 text-sm">
              {dbStatus?.engine || 'Checking...'}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-purple-50 dark:bg-slate-800 border border-purple-100 dark:border-slate-700">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Database Target</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
              {dbStatus?.database_name || 'smart_kirana'}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-purple-50 dark:bg-slate-800 border border-purple-100 dark:border-slate-700">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Records Synced</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {dbStatus?.products_count || 0} products • {dbStatus?.bills_count || 0} bills
            </span>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleResetDemo}
            className="px-4 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold text-xs rounded-xl border border-rose-200 dark:border-rose-900 transition flex items-center space-x-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Reset / Re-Seed Sample Demo Data</span>
          </button>
        </div>
      </div>

      {/* Change Password Modal */}
      {pwdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-purple-100 dark:border-slate-800 animate-pop-in">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Change Password</h3>
            {pwdMsg && <p className="text-xs text-rose-500 mb-2">{pwdMsg}</p>}
            <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Current Password *</label>
                <input
                  type="password"
                  required
                  value={pwdForm.current_password}
                  onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">New Password * (Min 6 chars)</label>
                <input
                  type="password"
                  required
                  value={pwdForm.new_password}
                  onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwdModal(false)}
                  className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-purple-600 text-white rounded-xl font-bold shadow"
                >
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
