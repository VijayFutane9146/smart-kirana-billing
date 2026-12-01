// =========================================================
// Barcode Visual Renderer Component
// Renders actual scannable black & white vertical barcode stripes
// using JsBarcode with a built-in procedural SVG fallback
// =========================================================

// Procedural Code 128B Barcode Patterns Table (Fallback)
const CODE128_PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112"
];

function generateCode128SvgData(text) {
  // Simple robust Code 128 Set B generator
  const clean = text.trim() || "000000";
  let checksum = 104; // Start B
  const codes = [104];

  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i) - 32;
    if (code >= 0 && code <= 95) {
      codes.push(code);
      checksum += code * (i + 1);
    }
  }

  codes.push(checksum % 103);
  codes.push(106); // Stop code

  let modules = "";
  for (let i = 0; i < codes.length; i++) {
    const pattern = CODE128_PATTERNS[codes[i]] || "212222";
    let isBar = true;
    for (let j = 0; j < pattern.length; j++) {
      const width = parseInt(pattern[j], 10);
      modules += (isBar ? "1" : "0").repeat(width);
      isBar = !isBar;
    }
  }

  return { modules, text: clean };
}

window.BarcodeVisual = function BarcodeVisual({
  value = "",
  width = 2,
  height = 50,
  displayValue = true,
  className = "",
  showBorder = false
}) {
  const svgRef = React.useRef(null);
  const [renderMode, setRenderMode] = React.useState('jsbarcode');

  React.useEffect(() => {
    if (!value || !svgRef.current) return;

    if (window.JsBarcode) {
      try {
        window.JsBarcode(svgRef.current, String(value), {
          format: "CODE128",
          width: width,
          height: height,
          displayValue: displayValue,
          font: "monospace",
          fontSize: 13,
          textMargin: 4,
          margin: 6,
          background: "#ffffff",
          lineColor: "#0f172a"
        });
        setRenderMode('jsbarcode');
        return;
      } catch (err) {
        console.warn("JsBarcode fallback triggered:", err);
      }
    }

    // Fallback renderer
    setRenderMode('fallback');
  }, [value, width, height, displayValue]);

  if (!value) {
    return (
      <div className="flex items-center justify-center p-3 text-xs text-slate-400 bg-slate-50 dark:bg-slate-800 rounded-xl border border-dashed">
        No barcode number provided
      </div>
    );
  }

  const fallbackData = generateCode128SvgData(String(value));
  const totalModules = fallbackData.modules.length;
  const unitWidth = width;
  const svgWidth = totalModules * unitWidth + 16;
  const svgHeight = height + (displayValue ? 20 : 8);

  return (
    <div className={`inline-flex flex-col items-center bg-white p-2 rounded-xl ${showBorder ? 'border-2 border-slate-200 shadow-sm' : ''} ${className}`}>
      {renderMode === 'jsbarcode' ? (
        <svg ref={svgRef} className="max-w-full h-auto" />
      ) : (
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="max-w-full h-auto"
        >
          <rect width="100%" height="100%" fill="#ffffff" />
          <g transform="translate(8, 6)">
            {fallbackData.modules.split('').map((m, idx) => (
              m === '1' ? (
                <rect
                  key={idx}
                  x={idx * unitWidth}
                  y="0"
                  width={unitWidth}
                  height={height}
                  fill="#0f172a"
                />
              ) : null
            ))}
          </g>
          {displayValue && (
            <text
              x={svgWidth / 2}
              y={height + 17}
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="12"
              fontWeight="600"
              fill="#0f172a"
            >
              {fallbackData.text}
            </text>
          )}
        </svg>
      )}
    </div>
  );
};
