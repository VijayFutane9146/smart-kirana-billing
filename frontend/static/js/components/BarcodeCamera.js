// =========================================================
// Barcode Camera Scanner Component (Html5Qrcode Enhanced)
// Features: Webcam scanning, Image upload scanning, Auto-detect
// =========================================================

window.BarcodeCamera = function BarcodeCamera({ onScan, isScanning = true }) {
  const [cameras, setCameras] = React.useState([]);
  const [selectedCameraId, setSelectedCameraId] = React.useState('');
  const [cameraActive, setCameraActive] = React.useState(false);
  const [scanError, setScanError] = React.useState('');
  const [lastScannedCode, setLastScannedCode] = React.useState('');
  const [fileScanning, setFileScanning] = React.useState(false);
  const scannerRef = React.useRef(null);
  const lastScanTimeRef = React.useRef(0);
  const fileInputRef = React.useRef(null);

  // Generate unique container ID for multiple instances
  const viewportId = React.useMemo(() => 'barcode-viewport-' + Math.random().toString(36).substring(2, 9), []);

  // Initialize and list cameras
  React.useEffect(() => {
    let isMounted = true;

    if (window.Html5Qrcode) {
      window.Html5Qrcode.getCameras()
        .then((devices) => {
          if (!isMounted) return;
          if (devices && devices.length) {
            setCameras(devices);
            // Default to back camera on mobile or first camera on laptop
            const backCam = devices.find(d => 
              d.label.toLowerCase().includes('back') || 
              d.label.toLowerCase().includes('rear') || 
              d.label.toLowerCase().includes('environment')
            );
            setSelectedCameraId(backCam ? backCam.id : devices[0].id);
          } else {
            setScanError('No webcam or camera device detected on your system. You can use image upload or manual barcode entry.');
          }
        })
        .catch((err) => {
          console.warn('Could not enumerate cameras:', err);
          setScanError('Camera permission not granted. You can use image upload or manual barcode entry.');
        });
    }

    return () => {
      isMounted = false;
      stopScanner();
    };
  }, []);

  // Start scanner when camera is selected and isScanning is true
  React.useEffect(() => {
    if (selectedCameraId && isScanning) {
      startScanner(selectedCameraId);
    } else {
      stopScanner();
    }
    return () => {
      stopScanner();
    };
  }, [selectedCameraId, isScanning]);

  const startScanner = async (cameraId) => {
    try {
      setScanError('');
      await stopScanner();

      const el = document.getElementById(viewportId);
      if (!el || !window.Html5Qrcode) return;

      const html5QrCode = new window.Html5Qrcode(viewportId);
      scannerRef.current = html5QrCode;

      // Safe formats check (never crashes if enum is missing)
      let formats = undefined;
      if (window.Html5QrcodeSupportedFormats) {
        formats = [
          window.Html5QrcodeSupportedFormats.EAN_13,
          window.Html5QrcodeSupportedFormats.EAN_8,
          window.Html5QrcodeSupportedFormats.CODE_128,
          window.Html5QrcodeSupportedFormats.CODE_39,
          window.Html5QrcodeSupportedFormats.UPC_A,
          window.Html5QrcodeSupportedFormats.UPC_E,
          window.Html5QrcodeSupportedFormats.QR_CODE
        ].filter(Boolean);
      }

      const config = {
        fps: 20,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const w = Math.min(viewfinderWidth * 0.85, 300);
          const h = Math.min(viewfinderHeight * 0.6, 180);
          return { width: Math.floor(w), height: Math.floor(h) };
        },
        aspectRatio: 1.333334,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true
        }
      };

      if (formats && formats.length > 0) {
        config.formatsToSupport = formats;
      }

      await html5QrCode.start(
        cameraId,
        config,
        (decodedText) => {
          const now = Date.now();
          if (now - lastScanTimeRef.current > 1200) {
            lastScanTimeRef.current = now;
            setLastScannedCode(decodedText);
            if (window.kiranaApi) {
              window.kiranaApi.playBeep('success');
            }
            if (onScan) {
              onScan(decodedText);
            }
          }
        },
        () => {
          // ignore per-frame parse failures
        }
      );

      setCameraActive(true);
    } catch (err) {
      console.warn('Camera start issue:', err);
      setScanError(`Camera access notice: ${err?.message || err}. You can use the photo upload button or manual input.`);
      setCameraActive(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch (e) {
        // silent
      }
      scannerRef.current = null;
      setCameraActive(false);
    }
  };

  // Upload Photo / Image to Scan Barcode
  const handleImageUpload = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !window.Html5Qrcode) return;

    try {
      setFileScanning(true);
      setScanError('');
      
      const tempId = 'temp-image-scanner-' + Date.now();
      const div = document.createElement('div');
      div.id = tempId;
      div.style.display = 'none';
      document.body.appendChild(div);

      const html5QrCode = new window.Html5Qrcode(tempId);
      const decodedText = await html5QrCode.scanFile(file, true);
      
      html5QrCode.clear();
      document.body.removeChild(div);

      setLastScannedCode(decodedText);
      if (window.kiranaApi) {
        window.kiranaApi.playBeep('success');
      }
      if (onScan) {
        onScan(decodedText);
      }
    } catch (err) {
      setScanError(`Could not detect barcode from image. Ensure barcode is clear and in focus.`);
      if (window.kiranaApi) {
        window.kiranaApi.playBeep('error');
      }
    } finally {
      setFileScanning(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="relative flex flex-col items-center bg-slate-950 rounded-2xl overflow-hidden border border-purple-500/30 shadow-2xl">
      {/* Top Bar inside Camera view */}
      <div className="w-full z-20 flex items-center justify-between px-4 py-2.5 bg-slate-900/90 backdrop-blur border-b border-purple-900/40 text-xs">
        <div className="flex items-center space-x-2">
          <span className={`w-2.5 h-2.5 rounded-full ${cameraActive ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`} />
          <span className="font-semibold text-slate-200">
            {cameraActive ? 'Camera Live' : 'Camera Ready'}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {/* Image upload trigger */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            disabled={fileScanning}
            className="px-2.5 py-1 bg-purple-600/80 hover:bg-purple-600 text-white rounded-lg text-[11px] font-bold transition flex items-center space-x-1"
            title="Scan from a photo or image file"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>{fileScanning ? 'Scanning File...' : 'Upload Image'}</span>
          </button>

          {cameras.length > 1 && (
            <select
              value={selectedCameraId}
              onChange={(e) => setSelectedCameraId(e.target.value)}
              className="bg-slate-800 text-slate-200 border border-purple-700/50 rounded-lg px-2 py-1 text-xs focus:outline-none"
            >
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label || `Camera ${c.id.substring(0, 5)}`}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Viewport Container */}
      <div className="relative w-full aspect-[4/3] max-h-[360px] bg-black flex items-center justify-center overflow-hidden">
        {/* Html5Qrcode video injects into this unique viewport */}
        <div id={viewportId} className="w-full h-full flex items-center justify-center" />

        {/* Reticle Overlay */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="relative w-64 h-36 border-2 border-dashed border-purple-400/80 rounded-xl flex items-center justify-center">
            {/* Corner Markers */}
            <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-purple-500 rounded-tl"></div>
            <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-purple-500 rounded-tr"></div>
            <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-purple-500 rounded-bl"></div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-purple-500 rounded-br"></div>

            {/* Red / Purple Animated Scanning Laser Line */}
            {cameraActive && <div className="scanner-laser-line"></div>}

            <span className="text-[10px] font-medium text-purple-200/90 bg-slate-900/80 px-2 py-0.5 rounded-full backdrop-blur">
              Hold barcode steady inside box
            </span>
          </div>
        </div>

        {/* Notification if camera blocked or error */}
        {scanError && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center text-rose-300 z-30">
            <svg className="w-8 h-8 text-rose-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-xs font-semibold mb-2">{scanError}</p>
            <button
              type="button"
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              className="px-3 py-1.5 bg-purple-600 text-white font-bold text-xs rounded-xl shadow"
            >
              Scan Barcode From Photo / Image
            </button>
          </div>
        )}
      </div>

      {/* Last Scanned Status Bar */}
      <div className="w-full bg-slate-900 px-4 py-2 flex items-center justify-between text-xs border-t border-purple-900/40">
        <span className="text-slate-400">Last Scanned:</span>
        <span className="font-mono font-bold text-purple-400">
          {lastScannedCode || 'None yet'}
        </span>
      </div>
    </div>
  );
};
