// =========================================================
// Payment Simulator Modal Component (Demo Mode)
// =========================================================

window.PaymentModal = function PaymentModal({
  isOpen,
  onClose,
  totalAmount,
  storeSettings,
  customer,
  onPaymentSuccess
}) {
  const [method, setMethod] = React.useState('cash'); // 'cash' | 'upi' | 'card'
  const [cashTendered, setCashTendered] = React.useState(totalAmount);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [countdown, setCountdown] = React.useState(null);

  React.useEffect(() => {
    setCashTendered(totalAmount);
    setErrorMsg('');
  }, [isOpen, totalAmount]);

  if (!isOpen) return null;

  const changeReturn = Math.max(0, (parseFloat(cashTendered) || 0) - totalAmount);

  // Dynamic dummy UPI payment string for QR code
  // Format: upi://pay?pa={upi_id}&pn={store_name}&am={amount}&cu=INR
  const upiId = storeSettings?.upi_id || 'smartkirana@upi';
  const storeName = encodeURIComponent(storeSettings?.store_name || 'Apna Kirana');
  const upiPayload = `upi://pay?pa=${upiId}&pn=${storeName}&am=${totalAmount}&cu=INR&tn=KiranaStoreBill`;
  // We can render QR code using google chart api or simple dynamic canvas
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiPayload)}`;

  const handleCompletePayment = (simulateFailure = false) => {
    setErrorMsg('');
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);

      if (simulateFailure) {
        setErrorMsg('Simulated Payment Failed: Bank server timed out or declined.');
        if (window.kiranaApi) window.kiranaApi.playBeep('error');
        return;
      }

      // Trigger Confetti Celebration
      if (window.confetti) {
        window.confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      }

      if (window.kiranaApi) {
        window.kiranaApi.playBeep('bill');
      }

      let paymentRef = '';
      if (method === 'cash') {
        paymentRef = `Cash Tendered ₹${cashTendered}, Change ₹${changeReturn.toFixed(2)}`;
      } else if (method === 'upi') {
        paymentRef = `UPI Transaction #${Math.floor(100000000000 + Math.random() * 900000000000)}`;
      } else {
        paymentRef = `Card Auth Code #${Math.floor(100000 + Math.random() * 900000)}`;
      }

      onPaymentSuccess({
        payment_method: method,
        payment_ref: paymentRef,
        amount_paid: totalAmount
      });
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-purple-100 dark:border-slate-800 overflow-hidden animate-pop-in">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-purple-700 via-purple-800 to-indigo-800 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold">Collect Payment</h3>
              <p className="text-xs text-purple-200">
                Total Payable: <span className="font-extrabold text-white text-base">₹{totalAmount.toFixed(2)}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 rounded-xl hover:bg-white/10 text-purple-200 hover:text-white transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Demo Mode Notice Banner */}
        <div className="px-6 py-2 bg-amber-500/10 dark:bg-amber-900/20 border-b border-amber-500/20 flex items-center justify-between text-xs text-amber-700 dark:text-amber-300">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
            <span className="font-bold">DEMO PAYMENT SIMULATOR</span>
          </div>
          <span className="text-[11px] font-medium">Safe testing • No actual money charged</span>
        </div>

        {/* Tabs for Payment Mode */}
        <div className="p-6">
          <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => setMethod('cash')}
              className={`flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold transition ${
                method === 'cash'
                  ? 'bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span>Cash</span>
            </button>

            <button
              type="button"
              onClick={() => setMethod('upi')}
              className={`flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold transition ${
                method === 'upi'
                  ? 'bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
              <span>UPI QR</span>
            </button>

            <button
              type="button"
              onClick={() => setMethod('card')}
              className={`flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold transition ${
                method === 'card'
                  ? 'bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              <span>Card / POS</span>
            </button>
          </div>

          {/* Mode 1: CASH */}
          {method === 'cash' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Cash Tendered by Customer (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 font-bold">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    className="w-full pl-8 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono text-lg font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    placeholder="Enter cash amount"
                  />
                </div>
              </div>

              {/* Quick Cash Presets */}
              <div className="flex flex-wrap gap-2">
                {[totalAmount, Math.ceil(totalAmount / 100) * 100, Math.ceil(totalAmount / 500) * 500, 2000].filter(v => v >= totalAmount).map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCashTendered(preset)}
                    className="px-3 py-1 bg-purple-50 hover:bg-purple-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-purple-700 dark:text-purple-300 text-xs font-bold rounded-lg border border-purple-200 dark:border-slate-700 transition"
                  >
                    Exact ₹{preset}
                  </button>
                ))}
              </div>

              {/* Change Return Summary Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 block">
                    Change to Return:
                  </span>
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                    ₹{changeReturn.toFixed(2)}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
            </div>
          )}

          {/* Mode 2: UPI QR CODE */}
          {method === 'upi' && (
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="p-3 bg-white rounded-2xl shadow-lg border-2 border-purple-200 inline-block">
                <img
                  src={qrUrl}
                  alt="UPI QR Code"
                  className="w-44 h-44 object-contain"
                  onError={(e) => {
                    // Fallback to placeholder if external image fails
                    e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180"><rect width="180" height="180" fill="%23f3e8ff"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="14" fill="%236b21a8">DEMO UPI QR</text></svg>';
                  }}
                />
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Scan using Google Pay, PhonePe, Paytm, BHIM
                </p>
                <p className="text-xs font-mono text-purple-600 dark:text-purple-400 mt-0.5">
                  VPA: <span className="font-bold">{upiId}</span>
                </p>
              </div>

              <div className="w-full bg-purple-50 dark:bg-slate-800/80 p-3 rounded-xl text-xs text-slate-600 dark:text-slate-300 border border-purple-100 dark:border-slate-700">
                Click below to simulate customer scanning the QR code and completing payment.
              </div>
            </div>
          )}

          {/* Mode 3: CARD */}
          {method === 'card' && (
            <div className="space-y-4 text-center py-2">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Swipe or Insert Card on POS Terminal</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Ready for Visa, MasterCard, RuPay or Contactless NFC Tap payment.
              </p>
            </div>
          )}

          {/* Error message */}
          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2">
              <svg className="w-4 h-4 text-rose-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 space-y-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => handleCompletePayment(false)}
              className="w-full py-3.5 bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-2xl shadow-lg purple-glow flex items-center justify-center space-x-2 transition disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                  </svg>
                  <span>Processing Payment Simulation...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Confirm Payment & Print Receipt</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => handleCompletePayment(true)}
              className="w-full py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition"
            >
              Simulate Payment Failure (Test Error Handling)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
