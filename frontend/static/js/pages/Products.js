// =========================================================
// Products Management Page
// =========================================================

window.ProductsPage = function ProductsPage({ initialAddBarcode, onClearInitialBarcode }) {
  const [products, setProducts] = React.useState([]);
  const [categories, setCategories] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [selectedCat, setSelectedCat] = React.useState('all');
  const [stockFilter, setStockFilter] = React.useState('all');
  const [loading, setLoading] = React.useState(true);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [labelModal, setLabelModal] = React.useState(null);
  const [labelCopies, setLabelCopies] = React.useState(4);
  const [editProduct, setEditProduct] = React.useState(null);
  const [formData, setFormData] = React.useState({
    name: '',
    barcode: '',
    category_id: '',
    purchase_price: '',
    selling_price: '',
    mrp: '',
    stock_quantity: 10,
    min_stock_alert: 5,
    unit: 'pcs',
    tax_rate: 5,
    image_url: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        window.kiranaApi.products.list({ search, category_id: selectedCat, stock_filter: stockFilter }),
        window.kiranaApi.products.getCategories()
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadData();
  }, [search, selectedCat, stockFilter]);

  // Open modal if initial barcode passed from scanner
  React.useEffect(() => {
    if (initialAddBarcode) {
      setFormData({
        name: '',
        barcode: initialAddBarcode,
        category_id: '',
        purchase_price: '',
        selling_price: '',
        mrp: '',
        stock_quantity: 10,
        min_stock_alert: 5,
        unit: 'pcs',
        tax_rate: 5,
        image_url: ''
      });
      setEditProduct(null);
      setModalOpen(true);
      if (onClearInitialBarcode) onClearInitialBarcode();
    }
  }, [initialAddBarcode]);

  const handleOpenAdd = async () => {
    setEditProduct(null);
    let autoCode = '';
    try {
      const res = await window.kiranaApi.products.generateBarcode();
      autoCode = res.barcode;
    } catch (e) {
      autoCode = '890' + Math.floor(1000000000 + Math.random() * 9000000000);
    }

    setFormData({
      name: '',
      barcode: autoCode,
      category_id: categories.length > 0 ? categories[0].id : '',
      purchase_price: '',
      selling_price: '',
      mrp: '',
      stock_quantity: 10,
      min_stock_alert: 5,
      unit: 'pcs',
      tax_rate: 5,
      image_url: ''
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setEditProduct(p);
    setFormData({
      name: p.name,
      barcode: p.barcode,
      category_id: p.category_id || '',
      purchase_price: p.purchase_price,
      selling_price: p.selling_price,
      mrp: p.mrp,
      stock_quantity: p.stock_quantity,
      min_stock_alert: p.min_stock_alert,
      unit: p.unit || 'pcs',
      tax_rate: p.tax_rate,
      image_url: p.image_url || ''
    });
    setModalOpen(true);
  };

  const handleGenerateBarcode = async () => {
    try {
      const res = await window.kiranaApi.products.generateBarcode();
      setFormData(prev => ({ ...prev, barcode: res.barcode }));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editProduct) {
        await window.kiranaApi.products.update(editProduct.id, formData);
      } else {
        await window.kiranaApi.products.create(formData);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Error saving product');
    }
  };

  const handleDelete = async (id, name) => {
    if (confirm(`Are you sure you want to delete or archive "${name}"?`)) {
      try {
        await window.kiranaApi.products.delete(id);
        loadData();
      } catch (err) {
        alert(err.message);
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Product Management
          </h2>
          <p className="text-xs text-slate-500">
            Maintain your store catalogue, prices, barcode mappings and stock alerts
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs rounded-2xl shadow-lg purple-glow flex items-center space-x-2 transition self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>Add New Product</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-purple-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="flex-1 relative">
          <svg className="w-4 h-4 text-purple-500 absolute inset-y-0 left-3 my-auto pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or barcode..."
            className="w-full pl-9 pr-4 py-2 bg-purple-50/50 dark:bg-slate-800 border border-purple-200/80 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
          />
        </div>

        {/* Category Filter */}
        <select
          value={selectedCat}
          onChange={(e) => setSelectedCat(e.target.value)}
          className="px-3 py-2 bg-purple-50/50 dark:bg-slate-800 border border-purple-200/80 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        {/* Stock Filter */}
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          className="px-3 py-2 bg-purple-50/50 dark:bg-slate-800 border border-purple-200/80 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none"
        >
          <option value="all">All Stock Status</option>
          <option value="low_stock">Low Stock Alert</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-purple-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-100 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider bg-purple-50/40 dark:bg-slate-800/50">
                <th className="py-3.5 px-4">Product Details</th>
                <th className="py-3.5 px-3">Barcode</th>
                <th className="py-3.5 px-3">Category</th>
                <th className="py-3.5 px-3">Purchase Rate</th>
                <th className="py-3.5 px-3">Selling Price</th>
                <th className="py-3.5 px-3">Stock Level</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50 dark:divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <span>Loading products...</span>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    No products matched your search or filters.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const isLow = p.stock_quantity <= p.min_stock_alert;
                  const isOut = p.stock_quantity <= 0;
                  return (
                    <tr key={p.id} className="hover:bg-purple-50/30 dark:hover:bg-slate-800/30 transition">
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-slate-800 flex items-center justify-center overflow-hidden flex-shrink-0 border border-purple-100 dark:border-slate-700">
                            {p.image_url ? (
                              <img
                                src={p.image_url}
                                alt=""
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 24 24' fill='none' stroke='%238b5cf6' stroke-width='2'><path d='M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z'/></svg>";
                                }}
                              />
                            ) : (
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                              </svg>
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white leading-tight">
                              {p.name}
                            </p>
                            <span className="text-[10px] text-slate-400">Unit: {p.unit} • Tax: {p.tax_rate}%</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-col items-start space-y-1">
                          <span className="font-mono font-bold text-purple-700 dark:text-purple-400">
                            {p.barcode}
                          </span>
                          <button
                            type="button"
                            onClick={() => setLabelModal(p)}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/60 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 text-[10px] font-bold transition"
                            title="View and print actual barcode sticker"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                            </svg>
                            <span>Print Barcode</span>
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-semibold">
                        {p.category_name}
                      </td>

                      <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400">
                        ₹{parseFloat(p.purchase_price).toFixed(2)}
                      </td>

                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white text-sm">
                        ₹{parseFloat(p.selling_price).toFixed(2)}
                      </td>

                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isOut
                            ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            : isLow
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 animate-pulse'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}>
                          {p.stock_quantity} {p.unit}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right space-x-1">
                        <button
                          onClick={() => handleOpenEdit(p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-slate-800 transition"
                          title="Edit Product"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>

                        <button
                          onClick={() => handleDelete(p.id, p.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                          title="Delete Product"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-purple-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-pop-in">
            <div className="flex items-center justify-between pb-4 border-b border-purple-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Tata Salt Vacuum Evaporated 1kg"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold">Barcode Number *</label>
                    <button
                      type="button"
                      onClick={handleGenerateBarcode}
                      className="text-[10px] text-purple-600 font-bold hover:underline"
                    >
                      Auto-generate EAN
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    placeholder="8901030383701"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
                  />
                  {formData.barcode && (
                    <div className="mt-2 p-2 bg-purple-50/70 dark:bg-slate-800/70 rounded-xl border border-purple-200 dark:border-slate-700 flex flex-col items-center">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Actual Scannable Barcode Graphic
                      </span>
                      <window.BarcodeVisual value={formData.barcode} width={1.8} height={40} displayValue={true} showBorder={true} />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold mb-1">Category</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-semibold"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Purchase Rate (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.purchase_price}
                    onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
                    placeholder="22.00"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.selling_price}
                    onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                    placeholder="26.00"
                    className="w-full p-2.5 rounded-xl border border-purple-300 dark:border-purple-700 dark:bg-slate-800 font-mono font-bold text-purple-700 dark:text-purple-300"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.mrp}
                    onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                    placeholder="28.00"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Min Alert Qty</label>
                  <input
                    type="number"
                    value={formData.min_stock_alert}
                    onChange={(e) => setFormData({ ...formData, min_stock_alert: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Unit</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="packet">Packet</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="gram">Gram (g)</option>
                    <option value="litre">Litre (L)</option>
                    <option value="bottle">Bottle</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">GST Tax Rate (%)</label>
                  <select
                    value={formData.tax_rate}
                    onChange={(e) => setFormData({ ...formData, tax_rate: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="0">0% (Exempt)</option>
                    <option value="5">5% (Essential Groceries)</option>
                    <option value="12">12% (Processed items)</option>
                    <option value="18">18% (Household & Personal)</option>
                    <option value="28">28% (Luxury goods)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">Product Image URL</label>
                  <input
                    type="text"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex space-x-2 pt-4 border-t border-purple-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold shadow-lg purple-glow transition"
                >
                  {editProduct ? 'Update Product' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barcode Label Print Modal */}
      {labelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in no-print-overlay">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-purple-100 dark:border-slate-800 animate-pop-in">
            <div className="no-print flex items-center justify-between pb-4 border-b border-purple-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Barcode Price Tag / Sticker Label
                </h3>
                <p className="text-xs text-slate-400">Print scannable shelf stickers for {labelModal.name}</p>
              </div>
              <button
                onClick={() => setLabelModal(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Copies selector */}
            <div className="no-print my-4 flex items-center justify-between bg-purple-50/50 dark:bg-slate-800 p-3 rounded-2xl">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Stickers to Print:</span>
              <div className="flex space-x-2">
                {[1, 2, 4, 8].map(qty => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setLabelCopies(qty)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                      labelCopies === qty ? 'bg-purple-600 text-white' : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {qty} Label{qty > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Printable Stickers Canvas */}
            <div id="printable-stickers" className="grid grid-cols-2 gap-4 max-h-[380px] overflow-y-auto p-4 bg-slate-100 dark:bg-slate-950 rounded-2xl">
              {Array.from({ length: labelCopies }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white text-slate-900 p-3 rounded-xl border-2 border-slate-300 shadow-sm flex flex-col items-center text-center font-sans"
                >
                  <span className="text-[9px] font-black tracking-widest uppercase text-purple-700">
                    APNA SMART KIRANA
                  </span>
                  <h4 className="text-[11px] font-bold text-slate-900 line-clamp-1 mt-0.5">
                    {labelModal.name}
                  </h4>
                  <div className="my-1">
                    <window.BarcodeVisual value={labelModal.barcode} width={1.8} height={40} displayValue={true} showBorder={false} />
                  </div>
                  <div className="w-full flex items-center justify-between border-t border-slate-200 pt-1 text-[10px]">
                    <span className="text-slate-500 line-through">MRP: ₹{parseFloat(labelModal.mrp || labelModal.selling_price).toFixed(2)}</span>
                    <span className="font-extrabold text-slate-900 text-xs">₹{parseFloat(labelModal.selling_price).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Print Action */}
            <div className="no-print flex space-x-3 mt-6">
              <button
                type="button"
                onClick={() => setLabelModal(null)}
                className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs rounded-xl shadow-lg purple-glow flex items-center justify-center space-x-1.5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                <span>Print Barcode Stickers</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
