// =========================================================
// POS Billing Terminal Page
// =========================================================

window.POSBillingPage = function POSBillingPage({
  cart,
  setCart,
  storeSettings,
  onOpenPaymentModal,
  onOpenQuickAddProduct
}) {
  const [categories, setCategories] = React.useState([]);
  const [selectedCat, setSelectedCat] = React.useState('all');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [products, setProducts] = React.useState([]);
  const [customers, setCustomers] = React.useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = React.useState('');
  const [discountType, setDiscountType] = React.useState('fixed');
  const [discountVal, setDiscountVal] = React.useState(0);
  const [showWebcam, setShowWebcam] = React.useState(false);
  const [barcodeInput, setBarcodeInput] = React.useState('');
  const [quickCustomerModal, setQuickCustomerModal] = React.useState(false);
  const [newCustomer, setNewCustomer] = React.useState({ name: '', phone: '', email: '', address: '' });
  const [loadingProducts, setLoadingProducts] = React.useState(false);

  const barcodeInputRef = React.useRef(null);

  // Load products, categories and customers
  React.useEffect(() => {
    loadProducts();
    loadCategories();
    loadCustomers();
  }, [selectedCat, searchQuery]);

  // Keep barcode input focused for scanner guns
  React.useEffect(() => {
    if (barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  }, []);

  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const res = await window.kiranaApi.products.list({
        search: searchQuery,
        category_id: selectedCat
      });
      setProducts(res.products || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await window.kiranaApi.products.getCategories();
      setCategories(res.categories || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadCustomers = async () => {
    try {
      const res = await window.kiranaApi.customers.list();
      setCustomers(res.customers || []);
    } catch (e) {
      console.error(e);
    }
  };

  // Add Product to Cart
  const addToCart = (prod) => {
    if (prod.stock_quantity <= 0) {
      alert(`"${prod.name}" is out of stock!`);
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.product_id === prod.id);
      if (existing) {
        if (existing.quantity >= prod.stock_quantity) {
          alert(`Cannot add more. Only ${prod.stock_quantity} available in stock.`);
          return prevCart;
        }
        return prevCart.map((item) =>
          item.product_id === prod.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [
          ...prevCart,
          {
            product_id: prod.id,
            name: prod.name,
            barcode: prod.barcode,
            unit_price: parseFloat(prod.selling_price),
            tax_rate: parseFloat(prod.tax_rate || 0),
            stock_quantity: prod.stock_quantity,
            quantity: 1,
            unit: prod.unit || 'pcs'
          }
        ];
      }
    });

    if (window.kiranaApi) {
      window.kiranaApi.playBeep('success');
    }
  };

  // Barcode Submission Handler (Hardware scanner wedge or manual enter)
  const handleBarcodeSubmit = async (e) => {
    if (e) e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;

    try {
      const res = await window.kiranaApi.products.getByBarcode(code);
      if (res.product) {
        addToCart(res.product);
        setBarcodeInput('');
      }
    } catch (err) {
      if (window.kiranaApi) window.kiranaApi.playBeep('error');
      const wantAdd = confirm(`Product with barcode "${code}" not found! Would you like to add it as a new product?`);
      if (wantAdd && onOpenQuickAddProduct) {
        onOpenQuickAddProduct(code);
      }
      setBarcodeInput('');
    }
  };

  // Camera Scan Callback
  const handleCameraScan = async (code) => {
    try {
      const res = await window.kiranaApi.products.getByBarcode(code);
      if (res.product) {
        addToCart(res.product);
      }
    } catch (err) {
      if (window.kiranaApi) window.kiranaApi.playBeep('error');
      const wantAdd = confirm(`Product with barcode "${code}" not found! Add new product?`);
      if (wantAdd && onOpenQuickAddProduct) {
        onOpenQuickAddProduct(code);
      }
    }
  };

  // Cart Qty Adjustments
  const updateQuantity = (productId, delta) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.product_id === productId) {
            const newQty = item.quantity + delta;
            if (newQty > item.stock_quantity) {
              alert(`Max available stock is ${item.stock_quantity}.`);
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean);
    });
  };

  const removeFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => item.product_id !== productId));
  };

  const clearCart = () => {
    if (cart.length > 0 && confirm('Are you sure you want to clear the billing cart?')) {
      setCart([]);
    }
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const totalTax = cart.reduce((sum, item) => {
    const itemSub = item.unit_price * item.quantity;
    return sum + (itemSub * item.tax_rate) / 100;
  }, 0);

  const discountAmount = discountType === 'percentage'
    ? (subtotal * (parseFloat(discountVal) || 0)) / 100
    : Math.min(parseFloat(discountVal) || 0, subtotal);

  const grandTotal = Math.max(0, subtotal + totalTax - discountAmount);

  // Quick Customer Creation
  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    try {
      const res = await window.kiranaApi.customers.create(newCustomer);
      await loadCustomers();
      setSelectedCustomerId(res.customer_id);
      setQuickCustomerModal(false);
      setNewCustomer({ name: '', phone: '', email: '', address: '' });
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 Columns: Product Search, Barcode Wedge, Category Pills, Catalog Grid */}
      <div className="lg:col-span-7 flex flex-col bg-white dark:bg-slate-900 rounded-3xl p-5 border border-purple-100 dark:border-slate-800 shadow-sm">
        {/* Top Bar: Barcode Input Wedge + Webcam Scanner Toggle */}
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <form onSubmit={handleBarcodeSubmit} className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-purple-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
            </div>
            <input
              ref={barcodeInputRef}
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Barcode scanner wedge / enter barcode..."
              className="w-full pl-11 pr-20 py-2.5 bg-purple-50/70 dark:bg-slate-800 border-2 border-purple-200 dark:border-slate-700 rounded-2xl text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-600 focus:bg-white dark:focus:bg-slate-900 transition"
            />
            <button
              type="submit"
              className="absolute inset-y-1.5 right-1.5 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1"
            >
              <span>Scan</span>
            </button>
          </form>

          {/* Toggle Webcam Scanner */}
          <button
            type="button"
            onClick={() => setShowWebcam(!showWebcam)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center space-x-2 transition ${
              showWebcam
                ? 'bg-purple-700 text-white shadow-md'
                : 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 hover:bg-purple-200'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            </svg>
            <span>{showWebcam ? 'Close Camera' : 'Camera Scan'}</span>
          </button>
        </div>

        {/* Quick Demo Barcode Scanners */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-2 mb-2 scrollbar-none text-[11px]">
          <span className="text-slate-400 font-bold whitespace-nowrap text-[10px]">⚡ Quick Scan:</span>
          {[
            { name: 'Tata Salt', code: '8901030383701' },
            { name: 'Maggi', code: '8901058852333' },
            { name: 'Parle-G', code: '8901719101037' },
            { name: 'Fortune Oil', code: '8906007280014' },
            { name: 'Atta 5kg', code: '8901207010018' },
            { name: 'Butter', code: '8901262010053' }
          ].map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleCameraScan(item.code)}
              className="px-2 py-0.5 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-purple-700 dark:text-purple-300 font-semibold border border-purple-200/60 dark:border-slate-700 whitespace-nowrap transition"
            >
              {item.name}
            </button>
          ))}
        </div>

        {/* Optional Webcam Preview Collapsible in POS */}
        {showWebcam && (
          <div className="mb-4">
            <window.BarcodeCamera onScan={handleCameraScan} isScanning={showWebcam} />
          </div>
        )}

        {/* Search by Name */}
        <div className="relative mb-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products by name or brand..."
            className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
          />
        </div>

        {/* Category Pills Slider */}
        <div className="flex space-x-2 overflow-x-auto pb-2 mb-3 scrollbar-none">
          <button
            onClick={() => setSelectedCat('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
              selectedCat === 'all'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-purple-50'
            }`}
          >
            All Products
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCat(c.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                selectedCat === c.id
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-purple-50'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Product Catalog Cards Grid */}
        <div className="overflow-y-auto max-h-[640px] min-h-[360px] pr-1">
          {loadingProducts ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <svg className="w-12 h-12 mx-auto mb-2 text-purple-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <p className="text-sm font-semibold">No products found</p>
              <p className="text-xs">Try a different search or add a new item.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {products.map((prod) => {
                const inCart = cart.find((i) => i.product_id === prod.id);
                const isOutOfStock = prod.stock_quantity <= 0;
                return (
                  <div
                    key={prod.id}
                    onClick={() => !isOutOfStock && addToCart(prod)}
                    className={`relative p-3 rounded-2xl border transition text-left cursor-pointer flex flex-col justify-between ${
                      isOutOfStock
                        ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800 border-slate-200'
                        : 'bg-purple-50/20 dark:bg-slate-800/60 border-purple-100 dark:border-slate-700/60 hover:border-purple-400 hover:shadow-md'
                    }`}
                  >
                    {inCart && (
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-bold">
                        {inCart.quantity} in cart
                      </span>
                    )}

                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center text-purple-700 dark:text-purple-300 flex-shrink-0 overflow-hidden">
                        {prod.image_url ? (
                          <img
                            src={prod.image_url}
                            alt=""
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 24 24' fill='none' stroke='%238b5cf6' stroke-width='2'><path d='M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z'/></svg>";
                            }}
                          />
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                          </svg>
                        )}
                      </div>
                      <div className="overflow-hidden">
                        <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-semibold truncate block">
                          {prod.barcode}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate block">
                          {prod.category_name}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-2 leading-tight mb-2">
                        {prod.name}
                      </h4>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-purple-700 dark:text-purple-300 font-mono">
                          ₹{parseFloat(prod.selling_price).toFixed(2)}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          prod.stock_quantity <= prod.min_stock_alert
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}>
                          {prod.stock_quantity} {prod.unit}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right 5 Columns: Billing Cart, Customer Select, Summary, Checkout */}
      <div className="lg:col-span-5 flex flex-col bg-white dark:bg-slate-900 rounded-3xl p-5 border border-purple-100 dark:border-slate-800 shadow-sm lg:sticky lg:top-20">
        {/* Cart Header */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-purple-100 dark:border-slate-800">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-sm">
                {cart.length}
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-none">
                  Billing Cart
                </h3>
                <span className="text-[11px] text-slate-400">Items ready for invoice</span>
              </div>
            </div>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-rose-500 hover:text-rose-700 font-semibold"
              >
                Clear Cart
              </button>
            )}
          </div>

          {/* Customer Selection Row */}
          <div className="flex items-center space-x-2 my-3">
            <div className="flex-1">
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-purple-200/80 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">👤 Walk-in Customer (Default)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setQuickCustomerModal(true)}
              className="p-2 bg-purple-100 dark:bg-slate-800 text-purple-700 dark:text-purple-300 hover:bg-purple-200 rounded-xl text-xs font-bold transition flex items-center"
              title="Add New Customer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </button>
          </div>

          {/* Cart Items Table */}
          <div className="overflow-y-auto max-h-[340px] min-h-[140px] pr-1 space-y-2">
            {cart.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <svg className="w-12 h-12 mx-auto text-purple-200 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <p className="text-xs font-bold text-slate-500">Cart is empty</p>
                <p className="text-[11px]">Scan barcode or click items to add</p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product_id}
                  className="flex items-center justify-between p-2.5 rounded-2xl bg-purple-50/40 dark:bg-slate-800/40 border border-purple-100/80 dark:border-slate-800"
                >
                  <div className="flex-1 pr-2">
                    <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight">
                      {item.name}
                    </h5>
                    <span className="text-[10px] text-slate-400 font-mono">
                      ₹{item.unit_price.toFixed(2)} × {item.quantity} = ₹{(item.unit_price * item.quantity).toFixed(2)}
                    </span>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.product_id, -1)}
                      className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 shadow-sm border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="w-7 text-center font-bold text-xs font-mono">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.product_id, 1)}
                      className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 shadow-sm border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-100"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product_id)}
                      className="p-1 text-slate-300 hover:text-rose-500 transition ml-1"
                      title="Remove"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bottom Cart Calculations & Checkout */}
        <div className="pt-3 border-t border-purple-100 dark:border-slate-800 space-y-2 text-xs">
          {/* Subtotal */}
          <div className="flex justify-between text-slate-500">
            <span>Subtotal:</span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
              ₹{subtotal.toFixed(2)}
            </span>
          </div>

          {/* Discount inputs */}
          <div className="flex items-center justify-between space-x-2">
            <span className="text-slate-500">Discount:</span>
            <div className="flex items-center space-x-1">
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-bold"
              >
                <option value="fixed">₹ Flat</option>
                <option value="percentage">% Pct</option>
              </select>
              <input
                type="number"
                min="0"
                value={discountVal}
                onChange={(e) => setDiscountVal(e.target.value)}
                className="w-16 px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-right font-mono font-bold"
              />
            </div>
          </div>

          {/* GST Tax */}
          <div className="flex justify-between text-slate-500">
            <span>GST Tax:</span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
              + ₹{totalTax.toFixed(2)}
            </span>
          </div>

          {/* Grand Total */}
          <div className="flex justify-between items-center pt-2 border-t border-purple-200 dark:border-slate-700">
            <div>
              <span className="text-xs font-extrabold text-slate-800 dark:text-white uppercase tracking-wider block">
                Total Amount:
              </span>
              <span className="text-[10px] text-slate-400">Incl. all taxes</span>
            </div>
            <span className="text-2xl font-black text-purple-700 dark:text-purple-400 font-mono">
              ₹{grandTotal.toFixed(2)}
            </span>
          </div>

          {/* Checkout Button */}
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => onOpenPaymentModal({
              items: cart,
              customer_id: selectedCustomerId,
              subtotal,
              discount_type: discountType,
              discount_val: parseFloat(discountVal) || 0,
              grand_total: grandTotal
            })}
            className="w-full mt-2 py-3.5 bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-extrabold rounded-2xl shadow-lg purple-glow flex items-center justify-center space-x-2 transition disabled:opacity-50"
          >
            <span>Proceed to Payment</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Quick Add Customer Modal */}
      {quickCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-purple-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Quick Add Customer</h3>
            <form onSubmit={handleSaveCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickCustomerModal(false)}
                  className="flex-1 py-2 bg-slate-100 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-purple-600 text-white rounded-xl font-bold shadow"
                >
                  Save & Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
