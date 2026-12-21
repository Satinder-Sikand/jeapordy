import { useEffect, useState } from 'react';

interface CountdownTimerProps {
  startedAt: number | null;
  durationSeconds: number;
  onComplete?: () => void;
}

export function CountdownTimer({ startedAt, durationSeconds, onComplete }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState<number>(durationSeconds);

  useEffect(() => {
    if (!startedAt) {
      setRemaining(durationSeconds);
      return;
    }

    let firedComplete = false;
    const update = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const next = Math.max(0, durationSeconds - elapsed);
      setRemaining(next);
      if (next === 0 && !firedComplete) {
        firedComplete = true;
        onComplete?.();
      }
    };

    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [startedAt, durationSeconds, onComplete]);

  return (
    <div className={`timer-pill${remaining <= 5 && startedAt ? ' urgent' : ''}`} aria-live="polite">
      {remaining}s
    </div>
  );
}
