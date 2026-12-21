import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import type { QuestionBank } from '../types/game';
import { chunkForQr, encodeBank } from '../lib/qr';

interface QrDisplayProps {
  bank: QuestionBank;
  onClose: () => void;
}

export function QrDisplay({ bank, onClose }: QrDisplayProps) {
  const { encoded, chunks } = useMemo(() => {
    const encodedStr = encodeBank(bank);
    return { encoded: encodedStr, chunks: chunkForQr(encodedStr) };
  }, [bank]);

  const [index, setIndex] = useState(0);
  const [autoCycle, setAutoCycle] = useState(false);
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const safeIndex = Math.min(index, Math.max(chunks.length - 1, 0));
  const currentChunk = chunks[safeIndex] ?? '';

  useEffect(() => {
    if (!autoCycle || chunks.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % chunks.length);
    }, 1200);
    return () => window.clearInterval(id);
  }, [autoCycle, chunks.length]);

  useEffect(() => {
    let active = true;
    setError(null);
    QRCode.toDataURL(currentChunk, {
      width: 380,
      margin: 4,
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to generate QR code.');
      });
    return () => {
      active = false;
    };
  }, [currentChunk]);

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(encoded);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy to clipboard.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Share bank via QR code">
      <div className="modal-card" style={{ maxWidth: 520, textAlign: 'center' }}>
        <div className="row space-between" style={{ marginBottom: '0.75rem' }}>
          <h2 style={{ margin: 0, color: 'var(--j-value)' }}>Share to Host Phone</h2>
          <button type="button" className="btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="muted" style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
          Open <strong>#/host</strong> on the host’s phone and scan{' '}
          {chunks.length === 1 ? 'this QR code' : `all ${chunks.length} QR codes`} (used flags are stripped).
        </p>

        {error && <div className="banner-error">{error}</div>}

        <div
          style={{
            background: '#ffffff',
            display: 'inline-flex',
            padding: '12px',
            borderRadius: '12px',
            marginBottom: '1rem',
          }}
        >
          {dataUrl ? (
            <img src={dataUrl} alt={`QR code ${safeIndex + 1} of ${chunks.length}`} width={320} height={320} />
          ) : (
            <div style={{ width: 320, height: 320, color: '#111', display: 'grid', placeItems: 'center' }}>
              Generating…
            </div>
          )}
        </div>

        <div style={{ fontWeight: 700, marginBottom: '0.75rem' }}>
          Chunk {safeIndex + 1} of {chunks.length} ({encoded.length.toLocaleString()} chars compressed)
        </div>

        {chunks.length > 1 && (
          <div className="row" style={{ justifyContent: 'center', marginBottom: '1rem' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={safeIndex === 0}
              onClick={() => {
                setAutoCycle(false);
                setIndex((i) => Math.max(0, i - 1));
              }}
            >
              ← Prev
            </button>
            <button
              type="button"
              className={autoCycle ? 'btn-wrong' : 'btn-secondary'}
              onClick={() => setAutoCycle((on) => !on)}
            >
              {autoCycle ? 'Stop Auto-Cycle' : 'Auto-Cycle'}
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={safeIndex >= chunks.length - 1}
              onClick={() => {
                setAutoCycle(false);
                setIndex((i) => Math.min(chunks.length - 1, i + 1));
              }}
            >
              Next →
            </button>
          </div>
        )}

        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn-ghost btn-sm" onClick={handleCopyPayload}>
            {copied ? 'Copied payload!' : 'Copy raw payload'}
          </button>
        </div>
      </div>
    </div>
  );
}
