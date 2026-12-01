// =========================================================
// Dedicated Barcode Scanner Page (Webcam & Manual)
// =========================================================

window.BarcodeScannerPage = function BarcodeScannerPage({
  onAddToCart,
  onOpenQuickAddProduct,
  setActiveTab
}) {
  const [manualCode, setManualCode] = React.useState('');
  const [scannedProduct, setScannedProduct] = React.useState(null);
  const [notFoundCode, setNotFoundCode] = React.useState('');
  const [scanHistory, setScanHistory] = React.useState([]);
  const [searching, setSearching] = React.useState(false);

  const lookupBarcode = async (barcode) => {
    const code = barcode.trim();
    if (!code) return;

    try {
      setSearching(true);
      setNotFoundCode('');
      const res = await window.kiranaApi.products.getByBarcode(code);
      if (res.product) {
        setScannedProduct(res.product);
        setScanHistory((prev) => [res.product, ...prev.filter(p => p.id !== res.product.id)].slice(0, 10));
        if (window.kiranaApi) window.kiranaApi.playBeep('success');
      }
    } catch (err) {
      setScannedProduct(null);
      setNotFoundCode(code);
      if (window.kiranaApi) window.kiranaApi.playBeep('error');
    } finally {
      setSearching(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    lookupBarcode(manualCode);
    setManualCode('');
  };

  const handleAddToCartAndGo = (prod) => {
    if (onAddToCart) {
      onAddToCart(prod);
    }
    setActiveTab('pos');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-800 to-indigo-900 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
            Real-Time Optical Recognition
          </span>
          <h2 className="text-xl md:text-2xl font-black mt-1">
            Webcam Barcode Scanner
          </h2>
          <p className="text-xs text-purple-200 mt-1">
            Hold product barcode in front of your camera or enter barcode manually below.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('pos')}
          className="px-4 py-2 bg-white text-purple-700 hover:bg-purple-50 rounded-xl font-bold text-xs shadow transition flex items-center space-x-1.5"
        >
          <span>Return to POS Bill</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Camera Viewport */}
        <div className="lg:col-span-7 space-y-4">
          <window.BarcodeCamera onScan={lookupBarcode} isScanning={true} />

          {/* Manual Entry Form Below Camera */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-purple-100 dark:border-slate-800 shadow-sm">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Manual Barcode Entry / USB Handheld Scanner
            </h4>
            <form onSubmit={handleManualSubmit} className="flex space-x-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Type or paste barcode digits (e.g. 8901030383701)..."
                className="flex-1 px-4 py-2.5 bg-purple-50/50 dark:bg-slate-800 border border-purple-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="submit"
                disabled={searching}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1 shadow"
              >
                {searching ? (
                  <span>Searching...</span>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <span>Lookup</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Quick-Scan Demo Barcodes Toolbar */}
          <div className="p-4 bg-purple-50/60 dark:bg-slate-900 rounded-2xl border border-purple-100 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1">
                <span>⚡ 1-Click Test Scanners (Instant Demo Barcodes):</span>
              </span>
              <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold">
                Simulates Hardware Scan
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { name: 'Tata Salt 1kg', code: '8901030383701' },
                { name: 'Maggi Noodles', code: '8901058852333' },
                { name: 'Parle-G 1kg', code: '8901719101037' },
                { name: 'Fortune Oil 1L', code: '8906007280014' },
                { name: 'Aashirvaad Atta 5kg', code: '8901207010018' },
                { name: 'Red Label Tea 500g', code: '8901030825270' },
                { name: 'Amul Butter 500g', code: '8901262010053' },
                { name: 'Dettol Soap 4x', code: '8901030582012' }
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => lookupBarcode(item.code)}
                  className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-purple-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-purple-200 dark:border-slate-700 text-[11px] font-bold transition flex items-center space-x-1 shadow-sm"
                >
                  <span className="text-purple-600 font-bold">⚡</span>
                  <span>{item.name}</span>
                  <span className="text-[9px] text-slate-400 font-mono">({item.code.slice(-4)})</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Scanned Product Detail or Not Found Card */}
        <div className="lg:col-span-5 space-y-4">
          {/* Active Scanned Product Box */}
          {scannedProduct ? (
            <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border-2 border-purple-500/40 shadow-xl space-y-4 animate-pop-in">
              <div className="flex items-center justify-between pb-3 border-b border-purple-100 dark:border-slate-800">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Product Found
                </span>
                <span className="text-xs font-mono font-bold text-purple-600 dark:text-purple-400">
                  {scannedProduct.barcode}
                </span>
              </div>

              <div className="flex space-x-4 items-center">
                <div className="w-20 h-20 rounded-2xl bg-purple-50 dark:bg-slate-800 flex items-center justify-center overflow-hidden border border-purple-100 dark:border-slate-700 flex-shrink-0">
                  {scannedProduct.image_url ? (
                    <img src={scannedProduct.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <svg className="w-10 h-10 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  )}
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    {scannedProduct.category_name}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                    {scannedProduct.name}
                  </h3>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="text-lg font-black text-purple-700 dark:text-purple-300 font-mono">
                      ₹{parseFloat(scannedProduct.selling_price).toFixed(2)}
                    </span>
                    {parseFloat(scannedProduct.mrp) > parseFloat(scannedProduct.selling_price) && (
                      <span className="text-xs text-slate-400 line-through">
                        MRP ₹{parseFloat(scannedProduct.mrp).toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Stock info badge */}
              <div className="p-3 rounded-2xl bg-purple-50/60 dark:bg-slate-800/60 flex items-center justify-between text-xs">
                <span className="text-slate-500">Available Stock:</span>
                <span className="font-bold text-slate-900 dark:text-white font-mono">
                  {scannedProduct.stock_quantity} {scannedProduct.unit}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => onAddToCart && onAddToCart(scannedProduct)}
                  className="py-3 bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <span>Add to Cart</span>
                </button>

                <button
                  onClick={() => handleAddToCartAndGo(scannedProduct)}
                  className="py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow purple-glow transition flex items-center justify-center space-x-1"
                >
                  <span>Add & Bill Now</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </button>
              </div>
            </div>
          ) : notFoundCode ? (
            /* Not Found Alert */
            <div className="p-6 bg-rose-50 dark:bg-rose-950/40 rounded-3xl border-2 border-rose-300 dark:border-rose-900/60 text-center space-y-3 animate-pop-in">
              <div className="w-12 h-12 mx-auto rounded-full bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center text-rose-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Product Not Found in Database
              </h4>
              <p className="text-xs text-rose-700 dark:text-rose-300 font-mono">
                Barcode: <span className="font-bold">{notFoundCode}</span>
              </p>
              <p className="text-[11px] text-slate-500">
                This item is not registered in your store catalogue yet.
              </p>
              <button
                onClick={() => onOpenQuickAddProduct && onOpenQuickAddProduct(notFoundCode)}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center justify-center space-x-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                <span>Add This Product to Inventory</span>
              </button>
            </div>
          ) : (
            /* Standby Prompt */
            <div className="p-8 bg-white dark:bg-slate-900 rounded-3xl border border-purple-100 dark:border-slate-800 text-center text-slate-400">
              <svg className="w-16 h-16 mx-auto mb-3 text-purple-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Awaiting Scan</p>
              <p className="text-[11px] mt-1">Point your camera at any product barcode to preview pricing and stock.</p>
            </div>
          )}

          {/* Recent Scans Session List */}
          {scanHistory.length > 0 && (
            <div className="p-4 bg-white dark:bg-slate-900 rounded-3xl border border-purple-100 dark:border-slate-800">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">
                Recent Scans in this Session
              </h4>
              <div className="space-y-2">
                {scanHistory.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setScannedProduct(item)}
                    className="flex items-center justify-between p-2 rounded-xl bg-purple-50/50 dark:bg-slate-800/50 hover:bg-purple-100 cursor-pointer transition text-xs"
                  >
                    <div className="overflow-hidden pr-2">
                      <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{item.name}</p>
                      <span className="text-[10px] font-mono text-purple-600">{item.barcode}</span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      ₹{parseFloat(item.selling_price).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
