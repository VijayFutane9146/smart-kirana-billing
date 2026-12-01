// =========================================================
// Invoice and Receipt Modal Component (Printable & jsPDF)
// =========================================================

window.InvoiceModal = function InvoiceModal({ isOpen, onClose, invoice }) {
  if (!isOpen || !invoice) return null;

  const store = invoice.store || {
    store_name: 'Apna Smart Kirana Store',
    tagline: 'Sabse Sasta, Sabse Accha Grocery Mart',
    address: 'Shop No. 14-16, Sai Arcade, Station Road, Kalyan West, Mumbai - 421301',
    phone: '+91 98200 12345',
    email: 'contact@apnasmartkirana.com',
    gstin: '27AABCS1429B1Z',
    receipt_footer: 'Thank you for shopping with us! No returns on opened items. Visit again!'
  };

  const customer = invoice.customer || {
    name: 'Walk-in Customer',
    phone: '-'
  };

  const items = invoice.items || [];

  // Print Handler (opens browser native print dialog with thermal or A4 formatting)
  const handlePrint = () => {
    window.print();
  };

  // Download PDF Handler using jsPDF
  const handleDownloadPDF = () => {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert('jsPDF library is loading. Please try again or use the Print button.');
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, 200 + items.length * 8] // Thermal 80mm roll format
    });

    // Thermal Receipt Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(store.store_name, 40, 10, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(store.tagline || '', 40, 15, { align: "center" });
    doc.text(store.address || '', 40, 19, { align: "center", maxWidth: 70 });
    doc.text(`Ph: ${store.phone} | GSTIN: ${store.gstin}`, 40, 27, { align: "center" });

    doc.setLineDash([1, 1]);
    doc.line(5, 30, 75, 30);

    // Bill Details
    doc.setFontSize(8);
    doc.text(`Invoice: ${invoice.invoice_number}`, 5, 35);
    doc.text(`Date: ${invoice.created_at || new Date().toLocaleString()}`, 5, 39);
    doc.text(`Customer: ${customer.name} (${customer.phone || '-'})`, 5, 43);
    doc.text(`Payment: ${invoice.payment_method?.toUpperCase()} [COMPLETED]`, 5, 47);

    doc.line(5, 50, 75, 50);

    // Items Table Header
    doc.setFont("helvetica", "bold");
    doc.text("Item", 5, 54);
    doc.text("Qty", 45, 54);
    doc.text("Rate", 55, 54);
    doc.text("Total", 75, 54, { align: "right" });

    doc.setFont("helvetica", "normal");
    let y = 59;
    items.forEach((item) => {
      const name = item.product_name || item.name;
      const truncatedName = name.length > 22 ? name.substring(0, 20) + '..' : name;
      doc.text(truncatedName, 5, y);
      doc.text(`${item.quantity}`, 45, y);
      doc.text(`${parseFloat(item.unit_price).toFixed(1)}`, 55, y);
      doc.text(`${parseFloat(item.total_price).toFixed(2)}`, 75, y, { align: "right" });
      y += 5;
    });

    doc.line(5, y, 75, y);
    y += 5;

    // Totals
    doc.text("Subtotal:", 45, y);
    doc.text(`INR ${parseFloat(invoice.subtotal).toFixed(2)}`, 75, y, { align: "right" });
    y += 4;

    if (parseFloat(invoice.discount_amount) > 0) {
      doc.text("Discount:", 45, y);
      doc.text(`- INR ${parseFloat(invoice.discount_amount).toFixed(2)}`, 75, y, { align: "right" });
      y += 4;
    }

    if (parseFloat(invoice.tax_amount) > 0) {
      doc.text("Tax (GST):", 45, y);
      doc.text(`INR ${parseFloat(invoice.tax_amount).toFixed(2)}`, 75, y, { align: "right" });
      y += 4;
    }

    doc.line(5, y, 75, y);
    y += 5;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("GRAND TOTAL:", 5, y);
    doc.text(`INR ${parseFloat(invoice.grand_total).toFixed(2)}`, 75, y, { align: "right" });

    y += 8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(store.receipt_footer || 'Thank you! Visit again.', 40, y, { align: "center", maxWidth: 70 });

    doc.save(`${invoice.invoice_number}.pdf`);
  };

  // WhatsApp Share Link
  const waText = encodeURIComponent(
    `*${store.store_name}*\n` +
    `Invoice: ${invoice.invoice_number}\n` +
    `Total: ₹${parseFloat(invoice.grand_total).toFixed(2)}\n` +
    `Payment: ${invoice.payment_method?.toUpperCase()}\n` +
    `Thank you for shopping with us!`
  );
  const waUrl = customer.phone && customer.phone !== '-'
    ? `https://api.whatsapp.com/send?phone=${customer.phone.replace(/[^0-9]/g, '')}&text=${waText}`
    : `https://api.whatsapp.com/send?text=${waText}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in no-print-overlay">
      <div className="relative w-full max-w-lg max-h-[90vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-purple-100 dark:border-slate-800 flex flex-col overflow-hidden animate-pop-in">
        {/* Top Actions Bar (Hidden during print) */}
        <div className="no-print flex items-center justify-between px-6 py-4 bg-purple-700 text-white">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-purple-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="font-bold text-sm">Receipt Preview</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-white text-purple-700 hover:bg-purple-50 font-bold text-xs rounded-xl shadow transition flex items-center space-x-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              <span>Print</span>
            </button>

            <button
              onClick={handleDownloadPDF}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-800 text-white font-bold text-xs rounded-xl transition flex items-center space-x-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>PDF</span>
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition"
              title="Share on WhatsApp"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
              </svg>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 text-purple-200 hover:text-white rounded-xl hover:bg-white/10"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable Receipt Canvas */}
        <div className="overflow-y-auto p-6 bg-slate-50 dark:bg-slate-950 flex justify-center">
          <div
            id="printable-receipt"
            className="w-full max-w-[360px] bg-white text-slate-900 p-6 rounded-2xl shadow-md border border-slate-200 font-mono text-xs leading-relaxed"
          >
            {/* Store Details Header */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h2 className="text-base font-extrabold tracking-tight uppercase">
                {store.store_name}
              </h2>
              <p className="text-[10px] text-slate-600 mt-0.5">{store.tagline}</p>
              <p className="text-[10px] text-slate-600 mt-1">{store.address}</p>
              <div className="text-[10px] text-slate-700 mt-1 font-semibold flex justify-center space-x-2">
                <span>Ph: {store.phone}</span>
                <span>•</span>
                <span>GST: {store.gstin}</span>
              </div>
            </div>

            {/* Bill Meta */}
            <div className="py-2.5 border-b border-dashed border-slate-300 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice No:</span>
                <span className="font-bold">{invoice.invoice_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date & Time:</span>
                <span>{invoice.created_at || new Date().toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold">{customer.name} ({customer.phone || '-'})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment:</span>
                <span className="font-bold uppercase text-purple-700">{invoice.payment_method}</span>
              </div>
            </div>

            {/* Items Table */}
            <div className="py-3 border-b border-dashed border-slate-300">
              <div className="grid grid-cols-12 text-[10px] font-bold text-slate-500 uppercase pb-1 border-b border-slate-200">
                <span className="col-span-6">Item</span>
                <span className="col-span-2 text-center">Qty</span>
                <span className="col-span-2 text-right">Rate</span>
                <span className="col-span-2 text-right">Total</span>
              </div>

              <div className="divide-y divide-slate-100">
                {items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 py-1.5 text-[11px] items-center">
                    <div className="col-span-6 pr-1">
                      <p className="font-semibold leading-tight">{item.product_name || item.name}</p>
                      <span className="text-[9px] text-slate-400 font-mono">{item.barcode}</span>
                    </div>
                    <span className="col-span-2 text-center font-bold">{item.quantity}</span>
                    <span className="col-span-2 text-right text-slate-600">₹{parseFloat(item.unit_price).toFixed(1)}</span>
                    <span className="col-span-2 text-right font-bold">₹{parseFloat(item.total_price).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Calculations Breakdown */}
            <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span>₹{parseFloat(invoice.subtotal).toFixed(2)}</span>
              </div>

              {parseFloat(invoice.discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Discount:</span>
                  <span>- ₹{parseFloat(invoice.discount_amount).toFixed(2)}</span>
                </div>
              )}

              {parseFloat(invoice.tax_amount) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST (CGST + SGST):</span>
                  <span>₹{parseFloat(invoice.tax_amount).toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between items-center pt-2 text-sm font-extrabold border-t border-slate-300 text-slate-900">
                <span>GRAND TOTAL:</span>
                <span className="text-base text-purple-700">₹{parseFloat(invoice.grand_total).toFixed(2)}</span>
              </div>
            </div>

            {/* Footer Notice */}
            <div className="text-center pt-3 text-[10px] text-slate-500 space-y-1">
              <p className="font-medium">{store.receipt_footer}</p>
              <p className="text-[9px] text-slate-400">Computer Generated Smart Kirana Tax Invoice</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
