"use client";

import QRCode from "qrcode";
import { useMemo } from "react";

/** Renders `value` as a QR code in SVG, dark modules in the text colour on a white tile. */
export function QrCode({ value, size = 184, label }: { value: string; size?: number; label: string }) {
  const path = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const n = qr.modules.size;
    let d = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
    return { d, n };
  }, [value]);
  return (
    <span className="inline-grid rounded-lg bg-[#fff] p-3">
      <svg viewBox={`0 0 ${path.n} ${path.n}`} width={size} height={size} role="img" aria-label={label} shapeRendering="crispEdges">
        <path d={path.d} fill="#0b0f14" />
      </svg>
    </span>
  );
}
