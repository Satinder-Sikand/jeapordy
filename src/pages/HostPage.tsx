import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Board } from '../components/Board';
import { QrScanner } from '../components/QrScanner';
import { HelpContent } from './HelpPage';
import { useGameStore } from '../store/gameStore';
import type { Category, Question } from '../types/game';

interface LookupResult {
  question: Question;
  category: Category;
}

/**
 * Phone-optimized read-only Answer Sheet for the Host.
 * All scoring, timers, reveals, and round transitions live on PlayPage (projector),
 * since there is no P2P connection between the host phone and the projector laptop.
 */
export function HostPage() {
  const bank = useGameStore((s) => s.bank);
  const hasBankLoaded = useGameStore((s) => s.hasBankLoaded);
  const setBank = useGameStore((s) => s.setBank);

  const [showScanner, setShowScanner] = useState(!hasBankLoaded);
  const [showHelp, setShowHelp] = useState(false);
  const [selectedTab, setSelectedTab] = useState<1 | 2 | 'final'>(1);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [seenIds, setSeenIds] = useState<Record<string, boolean>>({});

  const roundObj =
    selectedTab === 'final'
      ? null
      : bank.rounds.find((r) => r.roundNumber === selectedTab) ?? bank.rounds[0];

  const selectedLookup: LookupResult | null = useMemo(() => {
    if (!selectedQuestionId) return null;
    for (const r of bank.rounds) {
      for (const c of r.categories) {
        const q = c.questions.find((item) => item.id === selectedQuestionId);
        if (q) return { question: q, category: c };
      }
    }
    return null;
  }, [selectedQuestionId, bank.rounds]);

  const toggleSeen = (questionId: string) => {
    setSeenIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleResetSeen = () => {
    setSeenIds({});
  };

  return (
    <div className="host-shell">
      {/* Header */}
      <div className="card" style={{ padding: '0.75rem 0.9rem' }}>
        <div className="row space-between">
          <div>
            <strong style={{ color: 'var(--j-value)', fontSize: '1.1rem' }}>
              HOST ANSWER SHEET
            </strong>
            <div className="muted" style={{ fontSize: '0.8rem' }}>
              Read-only reference — control game &amp; scores from Play view
            </div>
          </div>
          <div className="row" style={{ gap: '0.35rem' }}>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setShowScanner((s) => !s)}
            >
              Scan QR
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setShowHelp(true)}
              aria-label="Help"
            >
              ?
            </button>
            <Link to="/play" className="btn-ghost btn-sm">
              Play
            </Link>
          </div>
        </div>
      </div>

      {/* QR Scanner */}
      {showScanner && (
        <QrScanner
          onBankDecoded={(loadedBank) => {
            setBank(loadedBank);
            setSeenIds({});
            setSelectedTab(1);
            setSelectedQuestionId(null);
            setShowScanner(false);
          }}
          onCancel={hasBankLoaded ? () => setShowScanner(false) : undefined}
        />
      )}

      {/* Round Tabs */}
      <div className="row space-between" style={{ marginBottom: '0.75rem' }}>
        <div className="row" style={{ gap: '0.4rem' }}>
          <button
            type="button"
            className={selectedTab === 1 ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
            onClick={() => {
              setSelectedTab(1);
              setSelectedQuestionId(null);
            }}
          >
            Round 1
          </button>
          {bank.config.regularRounds === 2 && (
            <button
              type="button"
              className={selectedTab === 2 ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
              onClick={() => {
                setSelectedTab(2);
                setSelectedQuestionId(null);
              }}
            >
              Round 2
            </button>
          )}
          {bank.config.includeFinal && bank.finalJeopardy && (
            <button
              type="button"
              className={selectedTab === 'final' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
              onClick={() => {
                setSelectedTab('final');
                setSelectedQuestionId(null);
              }}
            >
              Final
            </button>
          )}
        </div>
        {Object.values(seenIds).some(Boolean) && (
          <button type="button" className="btn-ghost btn-sm" onClick={handleResetSeen}>
            Reset Checkmarks
          </button>
        )}
      </div>

      {/* Board Answer Grid */}
      {selectedTab !== 'final' && roundObj && (
        <div className="card" style={{ padding: '0.6rem' }}>
          <Board
            categories={roundObj.categories.map((c) => ({
              id: c.id,
              name: c.name,
              questions: c.questions.map((q) => ({
                id: q.id,
                value: q.value,
                used: Boolean(seenIds[q.id]),
                isDailyDouble: q.dailyDouble,
              })),
            }))}
            variant="host"
            onTileClick={(qId) => setSelectedQuestionId(qId)}
          />
          <p className="muted" style={{ fontSize: '0.8rem', margin: '0.5rem 0 0' }}>
            Tap any tile to view its clue and answer. Local checkmarks only affect this phone.
          </p>
        </div>
      )}

      {/* Final Jeopardy Reference */}
      {selectedTab === 'final' && bank.finalJeopardy && (
        <div className="card">
          <div className="row space-between" style={{ marginBottom: '0.5rem' }}>
            <h2 className="card-title" style={{ margin: 0 }}>
              Final Jeopardy: {bank.finalJeopardy.category}
            </h2>
          </div>
          <div
            style={{
              background: '#0f172a',
              borderRadius: 10,
              padding: '0.9rem',
              marginBottom: '0.75rem',
              fontSize: '1.05rem',
              lineHeight: 1.45,
            }}
          >
            {bank.finalJeopardy.question || '(Empty clue)'}
          </div>
          <div
            style={{
              background: 'rgba(34, 197, 94, 0.14)',
              border: '1px solid var(--j-correct)',
              borderRadius: 10,
              padding: '0.85rem',
              color: '#86efac',
              fontWeight: 700,
              fontSize: '1.1rem',
            }}
          >
            Answer: {bank.finalJeopardy.answer || '(Empty answer)'}
          </div>
        </div>
      )}

      {/* Quick List for Fast Phone Scrolling */}
      {selectedTab !== 'final' && roundObj && (
        <details className="card">
          <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--j-value)' }}>
            View full Round {roundObj.roundNumber} answer list
          </summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.8rem' }}>
            {roundObj.categories.map((cat) => (
              <div key={cat.id}>
                <div style={{ fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                  {cat.name}
                </div>
                {cat.questions.map((q) => (
                  <div
                    key={q.id}
                    style={{
                      borderLeft: q.dailyDouble ? '3px solid #ea580c' : '3px solid var(--j-border)',
                      padding: '0.35rem 0.65rem',
                      marginBottom: '0.4rem',
                      opacity: seenIds[q.id] ? 0.5 : 1,
                    }}
                  >
                    <div className="row" style={{ gap: '0.4rem' }}>
                      <strong style={{ color: 'var(--j-value)' }}>${q.value}</strong>
                      {q.dailyDouble && <span className="badge badge-dd">DD</span>}
                      <span style={{ fontSize: '0.9rem' }}>{q.question}</span>
                    </div>
                    <div style={{ color: '#86efac', fontSize: '0.9rem', fontWeight: 600 }}>
                      → {q.answer}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Clue & Answer Modal */}
      {selectedLookup && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Clue and answer reference"
        >
          <div className="modal-card">
            <div className="row space-between" style={{ marginBottom: '0.75rem' }}>
              <div className="row">
                <span style={{ color: 'var(--j-value)', fontWeight: 800 }}>
                  {selectedLookup.category.name} — ${selectedLookup.question.value}
                </span>
                {selectedLookup.question.dailyDouble && (
                  <span className="badge badge-dd">Daily Double</span>
                )}
              </div>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => setSelectedQuestionId(null)}
              >
                Close
              </button>
            </div>

            <div
              style={{
                background: '#0f172a',
                borderRadius: 10,
                padding: '1rem',
                marginBottom: '0.85rem',
                fontSize: '1.15rem',
                lineHeight: 1.45,
              }}
            >
              {selectedLookup.question.question || '(Empty question)'}
            </div>

            <div
              style={{
                background: 'rgba(34, 197, 94, 0.14)',
                border: '1px solid var(--j-correct)',
                borderRadius: 10,
                padding: '0.85rem 1rem',
                marginBottom: '1rem',
                color: '#86efac',
                fontWeight: 700,
                fontSize: '1.15rem',
              }}
            >
              Answer: {selectedLookup.question.answer || '(Empty answer)'}
            </div>

            <div className="row space-between">
              <button
                type="button"
                className={seenIds[selectedLookup.question.id] ? 'btn-secondary' : 'btn-primary'}
                onClick={() => {
                  toggleSeen(selectedLookup.question.id);
                  setSelectedQuestionId(null);
                }}
              >
                {seenIds[selectedLookup.question.id] ? 'Unmark Checked' : '✓ Mark Checked'}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setSelectedQuestionId(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {showHelp && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Help guide">
          <div className="modal-card">
            <div className="row space-between" style={{ marginBottom: '0.75rem' }}>
              <h2 style={{ margin: 0, color: 'var(--j-value)' }}>Host Help</h2>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setShowHelp(false)}>
                Close
              </button>
            </div>
            <HelpContent />
          </div>
        </div>
      )}
    </div>
  );
}
