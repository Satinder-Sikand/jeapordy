import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TopNav } from '../components/TopNav';
import { QrDisplay } from '../components/QrDisplay';
import { useGameStore } from '../store/gameStore';
import { validateBank } from '../lib/validation';
import { exportBank, importBank } from '../lib/exportImport';
import { valuesForRound } from '../lib/scoring';
import type { QuestionBank } from '../types/game';

export function EditorPage() {
  const navigate = useNavigate();
  const bank = useGameStore((s) => s.bank);
  const setBank = useGameStore((s) => s.setBank);
  const updateConfig = useGameStore((s) => s.updateConfig);
  const setPhase = useGameStore((s) => s.setPhase);
  const setCurrentRound = useGameStore((s) => s.setCurrentRound);
  const editingFocusQuestionId = useGameStore((s) => s.editingFocusQuestionId);
  const setEditingFocusQuestion = useGameStore((s) => s.setEditingFocusQuestion);

  const [activeRound, setActiveRound] = useState<1 | 2>(1);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [finalExpanded, setFinalExpanded] = useState(false);
  const [includeUsedExport, setIncludeUsedExport] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [ioError, setIoError] = useState<string | null>(null);
  const [ioSuccess, setIoSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const validation = useMemo(() => validateBank(bank), [bank]);

  useEffect(() => {
    if (!editingFocusQuestionId) return;
    if (bank.finalJeopardy?.id === editingFocusQuestionId) {
      setFinalExpanded(true);
    } else if (editingFocusQuestionId.startsWith('r2-')) {
      setActiveRound(2);
    } else if (editingFocusQuestionId.startsWith('r1-')) {
      setActiveRound(1);
    }
    // Expand the category containing the focused question.
    for (const r of bank.rounds) {
      for (const c of r.categories) {
        if (c.questions.some((q) => q.id === editingFocusQuestionId)) {
          setExpandedCategories((prev) => ({ ...prev, [c.id]: true }));
        }
      }
    }
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`edit-q-${editingFocusQuestionId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setEditingFocusQuestion(null);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [editingFocusQuestionId, setEditingFocusQuestion, bank.rounds, bank.finalJeopardy]);

  const toggleCategoryCollapse = (catId: string) => {
    setExpandedCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const setAllCategoriesCollapsed = (collapsed: boolean) => {
    const rd = bank.rounds.find((r) => r.roundNumber === activeRound);
    if (!rd) return;
    const next: Record<string, boolean> = {};
    rd.categories.forEach((c) => {
      next[c.id] = !collapsed;
    });
    setExpandedCategories((prev) => ({ ...prev, ...next }));
    setFinalExpanded(!collapsed);
  };

  const roundIndex = bank.rounds.findIndex((r) => r.roundNumber === activeRound);
  const currentRound = bank.rounds[roundIndex];

  const updateBank = (updater: (draft: QuestionBank) => QuestionBank) => {
    setBank(updater(bank));
  };

  const handleCategoryName = (catId: string, name: string) => {
    updateBank((b) => ({
      ...b,
      rounds: b.rounds.map((r) =>
        r.roundNumber === activeRound
          ? {
              ...r,
              categories: r.categories.map((c) => (c.id === catId ? { ...c, name } : c)),
            }
          : r,
      ),
    }));
  };

  const handleQuestionField = (
    catId: string,
    qId: string,
    patch: Partial<{ value: number; question: string; answer: string; dailyDouble: boolean }>,
  ) => {
    updateBank((b) => ({
      ...b,
      rounds: b.rounds.map((r) =>
        r.roundNumber === activeRound
          ? {
              ...r,
              categories: r.categories.map((c) =>
                c.id === catId
                  ? {
                      ...c,
                      questions: c.questions.map((q) =>
                        q.id === qId
                          ? {
                              ...q,
                              ...patch,
                              editedAfterUse: q.used ? true : q.editedAfterUse,
                            }
                          : q,
                      ),
                    }
                  : c,
              ),
            }
          : r,
      ),
    }));
  };

  const handleAddCategory = () => {
    if (!currentRound) return;
    const nextIdx = currentRound.categories.length;
    const values = valuesForRound(activeRound, bank.config.questionsPerCategory);
    const newCatId = `r${activeRound}-c${Date.now()}`;
    updateBank((b) => ({
      ...b,
      rounds: b.rounds.map((r) =>
        r.roundNumber === activeRound
          ? {
              ...r,
              categories: [
                ...r.categories,
                {
                  id: newCatId,
                  name: `Category ${nextIdx + 1}`,
                  questions: values.map((value, qIdx) => ({
                    id: `${newCatId}-q${qIdx}`,
                    value,
                    question: '',
                    answer: '',
                    dailyDouble: false,
                    used: false,
                  })),
                },
              ],
            }
          : r,
      ),
    }));
  };

  const handleDeleteCategory = (catId: string) => {
    updateBank((b) => ({
      ...b,
      rounds: b.rounds.map((r) =>
        r.roundNumber === activeRound
          ? { ...r, categories: r.categories.filter((c) => c.id !== catId) }
          : r,
      ),
    }));
  };

  const handleDeleteQuestion = (catId: string, qId: string) => {
    updateBank((b) => ({
      ...b,
      rounds: b.rounds.map((r) =>
        r.roundNumber === activeRound
          ? {
              ...r,
              categories: r.categories.map((c) =>
                c.id === catId ? { ...c, questions: c.questions.filter((q) => q.id !== qId) } : c,
              ),
            }
          : r,
      ),
    }));
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIoError(null);
    setIoSuccess(null);
    try {
      const imported = await importBank(file);
      setBank(imported);
      setIoSuccess(`Imported "${file.name}" successfully.`);
    } catch (err) {
      setIoError(err instanceof Error ? err.message : 'Failed to import JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const handleStartGame = () => {
    if (!validation.ok) return;
    setCurrentRound(1);
    setPhase('board');
    navigate('/play');
  };

  return (
    <div className="app-shell">
      <div className="app-container">
        <TopNav />

        <div className="card">
          <div className="row space-between">
            <div>
              <h1 style={{ margin: 0, fontSize: '1.7rem', color: 'var(--j-value)' }}>
                Question Bank Editor
              </h1>
              <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
                Edit clues, export/import JSON, generate QR codes for the host phone, and launch the game.
              </p>
            </div>
            <Link to="/help" className="btn-ghost btn-sm">
              ? Help
            </Link>
          </div>
        </div>

        {/* Config quick-panel */}
        <div className="card">
          <div className="row space-between">
            <div className="row">
              <label style={{ fontSize: '0.85rem', color: 'var(--j-muted)' }}>
                Rounds:{' '}
                <select
                  value={bank.config.regularRounds}
                  onChange={(e) => {
                    const val = Number(e.target.value) as 1 | 2;
                    updateConfig({ regularRounds: val });
                    if (val === 1) setActiveRound(1);
                  }}
                >
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                </select>
              </label>
              <label style={{ fontSize: '0.85rem', color: 'var(--j-muted)' }}>
                Final:{' '}
                <input
                  type="checkbox"
                  checked={bank.config.includeFinal}
                  onChange={(e) => updateConfig({ includeFinal: e.target.checked })}
                />
              </label>
              <label style={{ fontSize: '0.85rem', color: 'var(--j-muted)' }}>
                Daily Doubles:{' '}
                <input
                  type="checkbox"
                  checked={bank.config.includeDailyDouble}
                  onChange={(e) => updateConfig({ includeDailyDouble: e.target.checked })}
                />
              </label>
            </div>

            <div className="row">
              <label className="row" style={{ gap: '0.35rem', fontSize: '0.85rem', color: 'var(--j-muted)' }}>
                <input
                  type="checkbox"
                  checked={includeUsedExport}
                  onChange={(e) => setIncludeUsedExport(e.target.checked)}
                />
                Include used flags
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Import JSON
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => exportBank(bank, includeUsedExport)}
              >
                Export JSON
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={!validation.ok}
                onClick={() => setShowQr(true)}
              >
                Generate QR
              </button>
              <button
                type="button"
                className="btn-primary btn-sm"
                disabled={!validation.ok}
                onClick={handleStartGame}
              >
                Start Game →
              </button>
            </div>
          </div>
        </div>

        {ioError && <div className="banner-error">{ioError}</div>}
        {ioSuccess && <div className="banner-ok">{ioSuccess}</div>}

        {/* Validation banner */}
        {validation.errors.length > 0 ? (
          <div className="banner-error">
            <strong>{validation.errors.length} validation error(s):</strong>
            <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.25rem' }}>
              {validation.errors.slice(0, 10).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
              {validation.errors.length > 10 && (
                <li>…and {validation.errors.length - 10} more.</li>
              )}
            </ul>
          </div>
        ) : (
          <div className="banner-ok">
            Bank is valid and ready to play or share via QR!
          </div>
        )}

        {validation.warnings.length > 0 && (
          <div className="banner-warning">
            <strong>Warnings:</strong> {validation.warnings.join(' • ')}
          </div>
        )}

        {/* Round Tabs */}
        <div className="row" style={{ marginBottom: '0.85rem' }}>
          <button
            type="button"
            className={activeRound === 1 ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setActiveRound(1)}
          >
            Round 1
          </button>
          {bank.config.regularRounds === 2 && (
            <button
              type="button"
              className={activeRound === 2 ? 'btn-primary' : 'btn-secondary'}
              onClick={() => setActiveRound(2)}
            >
              Round 2 (Doubled)
            </button>
          )}
          <button type="button" className="btn-ghost btn-sm" onClick={handleAddCategory}>
            + Add Category
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => setAllCategoriesCollapsed(true)}
          >
            Collapse All
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => setAllCategoriesCollapsed(false)}
          >
            Expand All
          </button>
        </div>

        {/* Category editors */}
        {currentRound?.categories.map((cat) => {
          const isCollapsed = !expandedCategories[cat.id];
          const ddCount = cat.questions.filter((q) => q.dailyDouble).length;
          return (
          <div key={cat.id} className="card">
            <div className="row space-between" style={{ marginBottom: isCollapsed ? 0 : '0.75rem' }}>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => toggleCategoryCollapse(cat.id)}
                aria-expanded={!isCollapsed}
                aria-label={isCollapsed ? `Expand ${cat.name}` : `Collapse ${cat.name}`}
                style={{ minWidth: 36, fontSize: '1rem' }}
              >
                {isCollapsed ? '▸' : '▾'}
              </button>
              <input
                type="text"
                value={cat.name}
                onChange={(e) => handleCategoryName(cat.id, e.target.value)}
                aria-label="Category name"
                style={{ fontWeight: 700, fontSize: '1.05rem', flex: 1, minWidth: 180 }}
              />
              <span className="muted" style={{ fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                {cat.questions.length} clue{cat.questions.length === 1 ? '' : 's'}
                {ddCount > 0 ? ` • ${ddCount} DD` : ''}
              </span>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => handleDeleteCategory(cat.id)}
              >
                Delete Category
              </button>
            </div>

            {!isCollapsed && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {cat.questions.map((q) => (
                <div
                  key={q.id}
                  id={`edit-q-${q.id}`}
                  style={{
                    background: '#0f172a',
                    border: '1px solid var(--j-border)',
                    borderRadius: 10,
                    padding: '0.65rem',
                  }}
                >
                  <div className="row space-between" style={{ marginBottom: '0.45rem' }}>
                    <div className="row">
                      <input
                        type="number"
                        step={50}
                        min={50}
                        value={q.value}
                        onChange={(e) =>
                          handleQuestionField(cat.id, q.id, { value: Number(e.target.value) || 0 })
                        }
                        style={{ width: 92 }}
                        aria-label="Point value"
                      />
                      {bank.config.includeDailyDouble && (
                        <label className="row" style={{ gap: '0.3rem', fontSize: '0.85rem' }}>
                          <input
                            type="checkbox"
                            checked={q.dailyDouble}
                            onChange={(e) =>
                              handleQuestionField(cat.id, q.id, { dailyDouble: e.target.checked })
                            }
                          />
                          Daily Double
                        </label>
                      )}
                      {q.used && <span className="badge badge-used">Used</span>}
                      {q.dailyDouble && <span className="badge badge-dd">DD</span>}
                    </div>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => handleDeleteQuestion(cat.id, q.id)}
                    >
                      Delete
                    </button>
                  </div>

                  <div className="form-grid">
                    <div className="field">
                      <label>Question (Clue)</label>
                      <textarea
                        rows={2}
                        value={q.question}
                        onChange={(e) =>
                          handleQuestionField(cat.id, q.id, { question: e.target.value })
                        }
                        placeholder="Enter clue text shown on projector…"
                      />
                    </div>
                    <div className="field">
                      <label>Answer (Host only)</label>
                      <textarea
                        rows={2}
                        value={q.answer}
                        onChange={(e) =>
                          handleQuestionField(cat.id, q.id, { answer: e.target.value })
                        }
                        placeholder="What is …?"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            )}
          </div>
          );
        })}

        {/* Final Jeopardy Editor */}
        {bank.config.includeFinal && bank.finalJeopardy && (
          <div className="card" id={`edit-q-${bank.finalJeopardy.id}`}>
            <div className="row space-between" style={{ marginBottom: finalExpanded ? '0.75rem' : 0 }}>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => setFinalExpanded((v) => !v)}
                aria-expanded={finalExpanded}
                aria-label={finalExpanded ? 'Collapse Final Jeopardy' : 'Expand Final Jeopardy'}
                style={{ minWidth: 36, fontSize: '1rem' }}
              >
                {finalExpanded ? '▾' : '▸'}
              </button>
              <h2 className="card-title" style={{ margin: 0, flex: 1 }}>
                Final Jeopardy
              </h2>
              <span className="muted" style={{ fontSize: '0.82rem' }}>
                {bank.finalJeopardy.category || 'Untitled'}
              </span>
            </div>

            {finalExpanded && (
              <>
                <div className="field" style={{ marginBottom: '0.65rem' }}>
                  <label>Category</label>
                  <input
                    type="text"
                    value={bank.finalJeopardy.category}
                    onChange={(e) =>
                      updateBank((b) => ({
                        ...b,
                        finalJeopardy: b.finalJeopardy
                          ? { ...b.finalJeopardy, category: e.target.value }
                          : null,
                      }))
                    }
                  />
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label>Question (Clue)</label>
                    <textarea
                      rows={3}
                      value={bank.finalJeopardy.question}
                      onChange={(e) =>
                        updateBank((b) => ({
                          ...b,
                          finalJeopardy: b.finalJeopardy
                            ? { ...b.finalJeopardy, question: e.target.value }
                            : null,
                        }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label>Answer</label>
                    <textarea
                      rows={3}
                      value={bank.finalJeopardy.answer}
                      onChange={(e) =>
                        updateBank((b) => ({
                          ...b,
                          finalJeopardy: b.finalJeopardy
                            ? { ...b.finalJeopardy, answer: e.target.value }
                            : null,
                        }))
                      }
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showQr && <QrDisplay bank={bank} onClose={() => setShowQr(false)} />}
    </div>
  );
}
