// =========================================================
// Smart Kirana Billing System - Main React App Entry
// =========================================================

function App() {
  const [user, setUser] = React.useState(null);
  const [loadingUser, setLoadingUser] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState('dashboard');
  const [darkMode, setDarkMode] = React.useState(false);
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [storeSettings, setStoreSettings] = React.useState(null);
  const [dbEngine, setDbEngine] = React.useState('SQLITE');

  // POS State
  const [cart, setCart] = React.useState([]);
  const [paymentModalData, setPaymentModalData] = React.useState(null);
  const [activeInvoice, setActiveInvoice] = React.useState(null);
  const [initialAddBarcode, setInitialAddBarcode] = React.useState('');
  const [lowStockCount, setLowStockCount] = React.useState(0);

  // Initialize theme & load current user & store settings
  React.useEffect(() => {
    // Check dark mode preference
    const savedTheme = localStorage.getItem('kirana_theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setDarkMode(false);
      document.documentElement.classList.remove('dark');
    }

    // Verify auth token
    const token = window.kiranaApi.getToken();
    if (token) {
      window.kiranaApi.auth.me()
        .then((res) => {
          setUser(res.user);
          loadInitialStoreData();
        })
        .catch(() => {
          window.kiranaApi.removeToken();
          setUser(null);
        })
        .finally(() => {
          setLoadingUser(false);
        });
    } else {
      setLoadingUser(false);
      window.kiranaApi.settings.get()
        .then((res) => setStoreSettings(res.settings))
        .catch(() => {});
    }
  }, []);

  // Update HTML class on theme change
  React.useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('kirana_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('kirana_theme', 'light');
    }
  }, [darkMode]);

  // Global Keyboard Shortcuts & Hardware Barcode Scanner Gun Listener
  React.useEffect(() => {
    let barcodeBuffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e) => {
      // F2 -> POS
      if (e.key === 'F2') {
        e.preventDefault();
        setActiveTab('pos');
        return;
      }
      // F3 -> Scanner
      if (e.key === 'F3') {
        e.preventDefault();
        setActiveTab('scanner');
        return;
      }

      // Hardware Barcode Scanner auto-detection
      const activeEl = document.activeElement;
      const isInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');

      const now = Date.now();
      const diff = now - lastKeyTime;
      lastKeyTime = now;

      if (e.key === 'Enter') {
        if (barcodeBuffer.length >= 6) {
          const scannedCode = barcodeBuffer.trim();
          barcodeBuffer = '';
          handleQuickScan(scannedCode);
        } else {
          barcodeBuffer = '';
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        if (diff > 120 && !isInput) {
          barcodeBuffer = e.key;
        } else if (diff <= 120) {
          barcodeBuffer += e.key;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const loadInitialStoreData = async () => {
    try {
      const setRes = await window.kiranaApi.settings.get();
      setStoreSettings(setRes.settings);

      const token = window.kiranaApi.getToken();
      if (token) {
        const [dbRes, lowRes] = await Promise.all([
          window.kiranaApi.settings.getDbStatus().catch(() => ({ engine: 'SQLITE' })),
          window.kiranaApi.dashboard.getLowStock().catch(() => ({ low_stock_products: [] }))
        ]);
        setDbEngine(dbRes.engine || 'SQLITE');
        setLowStockCount((lowRes.low_stock_products || []).length);
      }
    } catch (e) {
      console.warn('Initial store data load:', e);
    }
  };

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setActiveTab('dashboard');
    loadInitialStoreData();
  };

  const handleLogout = () => {
    window.kiranaApi.removeToken();
    setUser(null);
    setCart([]);
  };

  // Quick scan from header search bar
  const handleQuickScan = async (code) => {
    try {
      const res = await window.kiranaApi.products.getByBarcode(code);
      if (res.product) {
        // Add to cart and switch to POS
        setCart((prev) => {
          const ex = prev.find(i => i.product_id === res.product.id);
          if (ex) {
            return prev.map(i => i.product_id === res.product.id ? { ...i, quantity: i.quantity + 1 } : i);
          }
          return [
            ...prev,
            {
              product_id: res.product.id,
              name: res.product.name,
              barcode: res.product.barcode,
              unit_price: parseFloat(res.product.selling_price),
              tax_rate: parseFloat(res.product.tax_rate || 0),
              stock_quantity: res.product.stock_quantity,
              quantity: 1,
              unit: res.product.unit || 'pcs'
            }
          ];
        });
        setActiveTab('pos');
        if (window.kiranaApi) window.kiranaApi.playBeep('success');
      }
    } catch (e) {
      if (window.kiranaApi) window.kiranaApi.playBeep('error');
      const addIt = confirm(`Barcode "${code}" not found! Add as new product?`);
      if (addIt) {
        setInitialAddBarcode(code);
        setActiveTab('products');
      }
    }
  };

  // When checkout button is clicked in POS
  const handleOpenPaymentModal = (checkoutData) => {
    setPaymentModalData(checkoutData);
  };

  // When payment is simulated as success
  const handlePaymentSuccess = async (paymentResult) => {
    if (!paymentModalData) return;

    try {
      const payload = {
        items: paymentModalData.items,
        customer_id: paymentModalData.customer_id || null,
        payment_method: paymentResult.payment_method,
        discount_type: paymentModalData.discount_type,
        discount_val: paymentModalData.discount_val,
        payment_ref: paymentResult.payment_ref
      };

      const res = await window.kiranaApi.billing.checkout(payload);

      // Clear Cart & Payment Modal
      setCart([]);
      setPaymentModalData(null);

      // Open Invoice Receipt
      setActiveInvoice(res.invoice);

      // Refresh store data & low stock badges
      loadInitialStoreData();
    } catch (err) {
      alert(`Billing Error: ${err.message}`);
    }
  };

  // Open invoice detail from recent bills or invoices table
  const handleSelectBill = async (invoiceNumber) => {
    try {
      const res = await window.kiranaApi.billing.getBill(invoiceNumber);
      if (res.bill) {
        setActiveInvoice({
          ...res.bill,
          items: res.items,
          customer: {
            name: res.bill.customer_name,
            phone: res.bill.customer_phone,
            address: res.bill.customer_address
          },
          store: res.store
        });
      }
    } catch (err) {
      alert(err.message);
    }
  };

  if (loadingUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <h2 className="text-lg font-bold">Smart Kirana System Loading...</h2>
        </div>
      </div>
    );
  }

  // Not logged in -> Show Login Page
  if (!user) {
    return <window.LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors">
      {/* Sidebar Navigation */}
      <window.Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lowStockCount={lowStockCount}
        dbEngine={dbEngine}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        storeSettings={storeSettings}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <window.Header
          user={user}
          onLogout={handleLogout}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onQuickScan={handleQuickScan}
          dbEngine={dbEngine}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        {/* Dynamic Page Views */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {activeTab === 'dashboard' && (
            <window.DashboardPage
              setActiveTab={setActiveTab}
              onSelectBill={handleSelectBill}
            />
          )}

          {activeTab === 'pos' && (
            <window.POSBillingPage
              cart={cart}
              setCart={setCart}
              storeSettings={storeSettings}
              onOpenPaymentModal={handleOpenPaymentModal}
              onOpenQuickAddProduct={(code) => {
                setInitialAddBarcode(code);
                setActiveTab('products');
              }}
            />
          )}

          {activeTab === 'scanner' && (
            <window.BarcodeScannerPage
              onAddToCart={(prod) => {
                setCart((prev) => {
                  const ex = prev.find(i => i.product_id === prod.id);
                  if (ex) return prev.map(i => i.product_id === prod.id ? { ...i, quantity: i.quantity + 1 } : i);
                  return [
                    ...prev,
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
                });
              }}
              onOpenQuickAddProduct={(code) => {
                setInitialAddBarcode(code);
                setActiveTab('products');
              }}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'products' && (
            <window.ProductsPage
              initialAddBarcode={initialAddBarcode}
              onClearInitialBarcode={() => setInitialAddBarcode('')}
            />
          )}

          {activeTab === 'inventory' && (
            <window.InventoryPage />
          )}

          {activeTab === 'customers' && (
            <window.CustomersPage onSelectBill={handleSelectBill} />
          )}

          {activeTab === 'invoices' && (
            <window.InvoicesPage onSelectBill={handleSelectBill} />
          )}

          {activeTab === 'reports' && (
            <window.ReportsPage />
          )}

          {activeTab === 'settings' && (
            <window.SettingsPage
              storeSettings={storeSettings}
              onSettingsUpdated={loadInitialStoreData}
            />
          )}
        </main>
      </div>

      {/* Payment Simulator Modal */}
      {paymentModalData && (
        <window.PaymentModal
          isOpen={!!paymentModalData}
          onClose={() => setPaymentModalData(null)}
          totalAmount={paymentModalData.grand_total}
          storeSettings={storeSettings}
          customer={null}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}

      {/* Invoice Receipt Modal */}
      {activeInvoice && (
        <window.InvoiceModal
          isOpen={!!activeInvoice}
          onClose={() => setActiveInvoice(null)}
          invoice={activeInvoice}
        />
      )}
    </div>
  );
}

// Mount React Root
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
