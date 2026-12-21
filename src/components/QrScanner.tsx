import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import type { QuestionBank } from '../types/game';
import { decodeBank, parseQrChunk, reassembleChunks } from '../lib/qr';

interface QrScannerProps {
  onBankDecoded: (bank: QuestionBank) => void;
  onCancel?: () => void;
}

export function QrScanner({ onBankDecoded, onCancel }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const chunksRef = useRef<Map<number, string>>(new Map());
  const totalChunksRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [scanning, setScanning] = useState(false);
  const [status, setStatus] = useState<string>('Ready to scan QR code(s).');
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ got: number; total: number } | null>(null);
  const [manualPayload, setManualPayload] = useState('');

  const isInsecureOrigin =
    typeof window !== 'undefined' &&
    !window.isSecureContext &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  const handleScannedString = useCallback(
    (raw: string) => {
      try {
        const parsed = parseQrChunk(raw);
        if (totalChunksRef.current !== null && totalChunksRef.current !== parsed.total) {
          chunksRef.current.clear();
        }
        totalChunksRef.current = parsed.total;

        if (!chunksRef.current.has(parsed.index)) {
          chunksRef.current.set(parsed.index, parsed.payload);
          setProgress({ got: chunksRef.current.size, total: parsed.total });
          setStatus(`Captured chunk ${chunksRef.current.size} of ${parsed.total}…`);
        }

        if (chunksRef.current.size === parsed.total) {
          const fullPayload = reassembleChunks(chunksRef.current, parsed.total);
          const bank = decodeBank(fullPayload);
          stopCamera();
          setError(null);
          setStatus('Question bank loaded!');
          onBankDecoded(bank);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to decode scanned QR code.');
      }
    },
    [onBankDecoded, stopCamera],
  );

  const startCamera = useCallback(async () => {
    setError(null);
    chunksRef.current.clear();
    totalChunksRef.current = null;
    setProgress(null);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (isInsecureOrigin) {
          throw new Error(
            'Chrome blocks live camera access on non-HTTPS addresses (like http://192.168.x.x). Use "Take / Pick QR Photo" below (works over HTTP!), or deploy to HTTPS (e.g. GitHub Pages) for live scanning.',
          );
        }
        throw new Error(
          'Live camera access is not available in this browser. Use "Take / Pick QR Photo" or paste the payload below.',
        );
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      setScanning(true);
      setStatus('Point camera at the QR code on the projector/editor screen…');

      const tick = () => {
        const v = videoRef.current;
        const c = canvasRef.current;
        if (v && c && v.readyState === v.HAVE_ENOUGH_DATA) {
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const imageData = ctx.getImageData(0, 0, c.width, c.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'attemptBoth',
            });
            if (code?.data) {
              handleScannedString(code.data);
            }
          }
        }
        if (streamRef.current) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open camera.');
      stopCamera();
    }
  }, [handleScannedString, isInsecureOrigin, stopCamera]);

  const handlePhotoScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not initialize image decoder.');
      }
      ctx.drawImage(bitmap, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (!code?.data) {
        throw new Error('No QR code detected in that photo. Try getting closer and keeping it flat/bright.');
      }
      handleScannedString(code.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read QR code from photo.');
    } finally {
      e.target.value = '';
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleManualImport = () => {
    setError(null);
    try {
      const bank = decodeBank(manualPayload);
      onBankDecoded(bank);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid payload.');
    }
  };

  return (
    <div className="card">
      <div className="row space-between" style={{ marginBottom: '0.75rem' }}>
        <h2 className="card-title" style={{ margin: 0 }}>
          Scan Question Bank QR
        </h2>
        {onCancel && (
          <button type="button" className="btn-ghost btn-sm" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>

      <p className="muted" style={{ fontSize: '0.9rem', marginTop: 0 }}>
        {status}
      </p>

      {isInsecureOrigin && (
        <div className="banner-warning" style={{ fontSize: '0.88rem' }}>
          <strong>HTTP detected:</strong> Chrome disables live camera streaming on non-HTTPS LAN URLs.
          Tap <strong>Take / Pick QR Photo</strong> below — it opens your phone camera natively and works even on HTTP!
          (Once deployed to HTTPS like GitHub Pages, the live scanner will work too.)
        </div>
      )}

      {progress && (
        <div className="banner-ok">
          Scanned {progress.got} / {progress.total} chunk(s).
          {progress.got < progress.total ? ' Scan the next QR code.' : ''}
        </div>
      )}

      {error && <div className="banner-error">{error}</div>}

      <div className="row" style={{ marginBottom: '0.75rem' }}>
        {!scanning ? (
          <button type="button" className="btn-primary" onClick={startCamera}>
            Start Live Camera
          </button>
        ) : (
          <button type="button" className="btn-secondary" onClick={stopCamera}>
            Stop Camera
          </button>
        )}

        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={handlePhotoScan}
        />
        <button
          type="button"
          className="btn-secondary"
          onClick={() => photoInputRef.current?.click()}
        >
          Take / Pick QR Photo
        </button>
      </div>

      <div style={{ display: scanning ? 'block' : 'none', marginBottom: '1rem' }}>
        <video
          ref={videoRef}
          playsInline
          muted
          style={{ width: '100%', maxWidth: 420, borderRadius: 10, border: '1px solid var(--j-border)' }}
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>

      <details>
        <summary style={{ cursor: 'pointer', color: 'var(--j-muted)', fontSize: '0.9rem' }}>
          Or paste encoded payload / JSON manually
        </summary>
        <div className="field" style={{ marginTop: '0.6rem' }}>
          <textarea
            rows={4}
            placeholder="Paste compressed payload or JSON here…"
            value={manualPayload}
            onChange={(e) => setManualPayload(e.target.value)}
          />
          <div className="row" style={{ marginTop: '0.4rem' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={!manualPayload.trim()}
              onClick={handleManualImport}
            >
              Load Payload
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}
