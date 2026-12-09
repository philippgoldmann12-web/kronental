import React, { useMemo } from 'react';
import { create } from 'qrcode';

/** Öffentliche Adresse des Spiels (GitHub Pages). Der Teilen-QR-Code zeigt immer hierhin. */
export const PUBLIC_GAME_URL = 'https://philippgoldmann12-web.github.io/kronental/';

interface QRCodeProps {
  url: string;
  size?: number;
}

/** Ruhezone (weißer Rand) in Modulen, damit Handykameras den Code sicher erkennen. */
const QUIET_ZONE = 4;

/**
 * Erzeugt den QR-Code lokal im Browser als SVG.
 * Kein externer Dienst nötig, funktioniert also auch offline.
 */
export const QRCode: React.FC<QRCodeProps> = ({ url, size = 200 }) => {
  const qr = useMemo(() => {
    try {
      const { modules } = create(url, { errorCorrectionLevel: 'M' });
      const n = modules.size;
      let path = '';
      for (let row = 0; row < n; row++) {
        for (let col = 0; col < n; col++) {
          if (modules.data[row * n + col]) {
            path += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
          }
        }
      }
      return { path, viewBox: n + QUIET_ZONE * 2 };
    } catch {
      return null;
    }
  }, [url]);

  if (!qr) {
    return (
      <p className="max-w-[220px] text-center text-xs text-[#9A3B2E]">
        Für diesen Link kann kein QR-Code erzeugt werden.
      </p>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${qr.viewBox} ${qr.viewBox}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR-Code für ${url}`}
      className="rounded-lg"
    >
      <rect width={qr.viewBox} height={qr.viewBox} fill="#FFFFFF" />
      <path d={qr.path} fill="#000000" />
    </svg>
  );
};

/** Teilen-Bereich für den Startbildschirm: QR-Code plus Link als Text. */
export const ShareQRCode: React.FC<{ size?: number }> = ({ size = 200 }) => (
  <div className="flex flex-col items-center gap-2">
    <QRCode url={PUBLIC_GAME_URL} size={size} />
    <p className="text-xs text-[#7A6B56]">Zum Spielen scannen</p>
    <p className="max-w-[260px] break-all text-center text-[10px] text-[#9A8A72]">{PUBLIC_GAME_URL}</p>
  </div>
);
