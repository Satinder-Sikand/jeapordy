import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TopNav } from '../components/TopNav';
import { useGameStore } from '../store/gameStore';
import { exportBank } from '../lib/exportImport';
import type { Outcome } from '../types/game';

interface ReviewRow {
  questionId: string;
  round: number;
  categoryName: string;
  value: number;
  question: string;
  answer: string;
  used: boolean;
  outcome: Outcome;
  teamName: string;
  wager: number | null;
}

export function ReviewPage() {
  const navigate = useNavigate();
  const bank = useGameStore((s) => s.bank);
  const teams = useGameStore((s) => s.teams);
  const log = useGameStore((s) => s.log);
  const markUsed = useGameStore((s) => s.markUsed);
  const clearUsedFlags = useGameStore((s) => s.clearUsedFlags);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const setEditingFocusQuestion = useGameStore((s) => s.setEditingFocusQuestion);

  const [usedFilter, setUsedFilter] = useState<'all' | 'used' | 'unused'>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | Outcome>('all');
  const [includeUsedExport, setIncludeUsedExport] = useState(true);

  const sortedTeams = useMemo(
    () => [...teams].sort((a, b) => b.score - a.score),
    [teams],
  );
  const winner = sortedTeams[0];

  const rows: ReviewRow[] = useMemo(() => {
    const teamMap = new Map(teams.map((t) => [t.id, t.name]));
    const latestLog = new Map<string, (typeof log)[number]>();
    log.forEach((entry) => {
      latestLog.set(entry.questionId, entry);
    });

    const out: ReviewRow[] = [];
    bank.rounds.forEach((r) => {
      r.categories.forEach((c) => {
        c.questions.forEach((q) => {
          const entry = latestLog.get(q.id);
          out.push({
            questionId: q.id,
            round: r.roundNumber,
            categoryName: c.name,
            value: q.value,
            question: q.question,
            answer: q.answer,
            used: q.used,
            outcome: entry?.outcome ?? (q.used ? 'revealed' : 'unused'),
            teamName: entry?.teamId ? teamMap.get(entry.teamId) ?? '—' : '—',
            wager: entry?.wager ?? null,
          });
        });
      });
    });

    if (bank.finalJeopardy) {
      const entry = latestLog.get(bank.finalJeopardy.id);
      out.push({
        questionId: bank.finalJeopardy.id,
        round: 3,
        categoryName: `Final: ${bank.finalJeopardy.category}`,
        value: entry?.wager ?? 0,
        question: bank.finalJeopardy.question,
        answer: bank.finalJeopardy.answer,
        used: bank.finalJeopardy.used,
        outcome: entry?.outcome ?? (bank.finalJeopardy.used ? 'revealed' : 'unused'),
        teamName: entry?.teamId ? teamMap.get(entry.teamId) ?? '—' : '—',
        wager: entry?.wager ?? null,
      });
    }

    return out;
  }, [bank, log, teams]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (usedFilter === 'used' && !row.used) return false;
      if (usedFilter === 'unused' && row.used) return false;
      if (outcomeFilter !== 'all' && row.outcome !== outcomeFilter) return false;
      return true;
    });
  }, [rows, usedFilter, outcomeFilter]);

  const handleEditJump = (questionId: string) => {
    setEditingFocusQuestion(questionId);
    navigate('/editor');
  };

  const handleNewGame = () => {
    startNewGame();
    navigate('/play');
  };

  return (
    <div className="app-shell">
      <div className="app-container">
        <TopNav />

        {/* Summary Header */}
        <div className="card">
          <div className="row space-between">
            <div>
              <h1 style={{ margin: 0, fontSize: '1.8rem', color: 'var(--j-value)' }}>
                Game Review
              </h1>
              {winner && (
                <p style={{ margin: '0.35rem 0 0', fontSize: '1.05rem' }}>
                  Leader: <strong style={{ color: '#4ade80' }}>{winner.name}</strong> with{' '}
                  <strong>${winner.score}</strong>
                </p>
              )}
            </div>
            <div className="row">
              <button type="button" className="btn-secondary btn-sm" onClick={clearUsedFlags}>
                Clear Used Flags
              </button>
              <label className="row" style={{ gap: '0.35rem', fontSize: '0.85rem', color: 'var(--j-muted)' }}>
                <input
                  type="checkbox"
                  checked={includeUsedExport}
                  onChange={(e) => setIncludeUsedExport(e.target.checked)}
                />
                Include used
              </label>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => exportBank(bank, includeUsedExport)}
              >
                Export JSON
              </button>
              <button type="button" className="btn-primary btn-sm" onClick={handleNewGame}>
                New Game
              </button>
            </div>
          </div>

          <div className="row" style={{ marginTop: '0.9rem' }}>
            {sortedTeams.map((t, idx) => (
              <div
                key={t.id}
                style={{
                  background: '#0f172a',
                  border: '1px solid var(--j-border)',
                  borderRadius: 8,
                  padding: '0.45rem 0.8rem',
                }}
              >
                <span className="muted">#{idx + 1}</span> <strong>{t.name}</strong>:{' '}
                <span style={{ color: 'var(--j-value)', fontWeight: 700 }}>${t.score}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="card">
          <div className="row">
            <label style={{ fontSize: '0.85rem', color: 'var(--j-muted)' }}>
              Status:{' '}
              <select
                value={usedFilter}
                onChange={(e) => setUsedFilter(e.target.value as 'all' | 'used' | 'unused')}
              >
                <option value="all">All ({rows.length})</option>
                <option value="used">Used ({rows.filter((r) => r.used).length})</option>
                <option value="unused">Unused ({rows.filter((r) => !r.used).length})</option>
              </select>
            </label>
            <label style={{ fontSize: '0.85rem', color: 'var(--j-muted)' }}>
              Outcome:{' '}
              <select
                value={outcomeFilter}
                onChange={(e) => setOutcomeFilter(e.target.value as 'all' | Outcome)}
              >
                <option value="all">All outcomes</option>
                <option value="correct">Correct</option>
                <option value="wrong">Wrong</option>
                <option value="revealed">Revealed</option>
                <option value="unused">Unused</option>
              </select>
            </label>
            <span className="muted" style={{ fontSize: '0.85rem' }}>
              Showing {filteredRows.length} clue(s)
            </span>
          </div>
        </div>

        {/* Question Table */}
        <div className="card review-table-wrap">
          <table className="review-table">
            <thead>
              <tr>
                <th>Rnd</th>
                <th>Category</th>
                <th>Value</th>
                <th>Question</th>
                <th>Answer</th>
                <th>Outcome</th>
                <th>Team</th>
                <th>Wager</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={row.questionId}>
                  <td>{row.round === 3 ? 'Final' : row.round}</td>
                  <td>{row.categoryName}</td>
                  <td>${row.value}</td>
                  <td>{row.question || <span className="muted">—</span>}</td>
                  <td>{row.answer || <span className="muted">—</span>}</td>
                  <td>
                    <span className={`badge badge-${row.outcome}`}>{row.outcome}</span>
                  </td>
                  <td>{row.teamName}</td>
                  <td>{row.wager !== null ? `$${row.wager}` : '—'}</td>
                  <td>
                    <div className="row" style={{ gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => handleEditJump(row.questionId)}
                      >
                        Edit
                      </button>
                      {row.used && (
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          onClick={() => markUsed(row.questionId, false)}
                        >
                          Mark Unused
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
