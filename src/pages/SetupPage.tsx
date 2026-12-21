import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TopNav } from '../components/TopNav';
import { useGameStore } from '../store/gameStore';
import { requiredQuestionCount } from '../lib/validation';
import { createEmptyBank } from '../data/sampleBank';

export function SetupPage() {
  const navigate = useNavigate();
  const bank = useGameStore((s) => s.bank);
  const teams = useGameStore((s) => s.teams);
  const updateConfig = useGameStore((s) => s.updateConfig);
  const addTeam = useGameStore((s) => s.addTeam);
  const removeTeam = useGameStore((s) => s.removeTeam);
  const renameTeam = useGameStore((s) => s.renameTeam);
  const loadSampleBank = useGameStore((s) => s.loadSampleBank);
  const setBank = useGameStore((s) => s.setBank);
  const setPhase = useGameStore((s) => s.setPhase);

  const [newTeamName, setNewTeamName] = useState('');
  const config = bank.config;
  const totalRequired = requiredQuestionCount(config);

  const handleAddTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    addTeam(newTeamName);
    setNewTeamName('');
  };

  const handleContinue = () => {
    setPhase('editor');
    navigate('/editor');
  };

  return (
    <div className="app-shell">
      <div className="app-container">
        <TopNav />

        <div className="card">
          <div className="row space-between">
            <div>
              <h1 style={{ margin: 0, fontSize: '1.8rem', color: 'var(--j-value)' }}>Game Setup</h1>
              <p className="muted" style={{ margin: '0.35rem 0 0' }}>
                Configure your Jeopardy game for a projector screen (<code>#/play</code>) and host phone (<code>#/host</code>).
              </p>
            </div>
            <Link to="/help" className="btn-ghost btn-sm">
              ? Help & Guide
            </Link>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">1. Game Configuration</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="regularRounds">Regular Rounds</label>
              <select
                id="regularRounds"
                value={config.regularRounds}
                onChange={(e) => updateConfig({ regularRounds: Number(e.target.value) as 1 | 2 })}
              >
                <option value={1}>1 Round</option>
                <option value={2}>2 Rounds (Round 2 doubled)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="categoriesPerRound">Categories per Round (3–6)</label>
              <input
                id="categoriesPerRound"
                type="number"
                min={3}
                max={6}
                value={config.categoriesPerRound}
                onChange={(e) =>
                  updateConfig({
                    categoriesPerRound: Math.min(6, Math.max(3, Number(e.target.value) || 3)),
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="questionsPerCategory">Questions per Category (3–5)</label>
              <input
                id="questionsPerCategory"
                type="number"
                min={3}
                max={5}
                value={config.questionsPerCategory}
                onChange={(e) =>
                  updateConfig({
                    questionsPerCategory: Math.min(5, Math.max(3, Number(e.target.value) || 3)),
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="includeFinal">Final Jeopardy</label>
              <select
                id="includeFinal"
                value={config.includeFinal ? 'yes' : 'no'}
                onChange={(e) => updateConfig({ includeFinal: e.target.value === 'yes' })}
              >
                <option value="yes">Enabled</option>
                <option value="no">Disabled</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="includeDailyDouble">Daily Doubles</label>
              <select
                id="includeDailyDouble"
                value={config.includeDailyDouble ? 'yes' : 'no'}
                onChange={(e) => updateConfig({ includeDailyDouble: e.target.value === 'yes' })}
              >
                <option value="yes">Enabled</option>
                <option value="no">Disabled</option>
              </select>
            </div>

            {config.includeDailyDouble && (
              <div className="field">
                <label htmlFor="dailyDoublesPerRound">Daily Doubles per Round (0–2)</label>
                <input
                  id="dailyDoublesPerRound"
                  type="number"
                  min={0}
                  max={2}
                  value={config.dailyDoublesPerRound}
                  onChange={(e) =>
                    updateConfig({
                      dailyDoublesPerRound: Math.min(2, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                />
              </div>
            )}
          </div>

          <p className="muted" style={{ marginTop: '0.85rem', marginBottom: 0, fontSize: '0.9rem' }}>
            Required clues: <strong>{totalRequired}</strong> ({config.regularRounds} ×{' '}
            {config.categoriesPerRound} × {config.questionsPerCategory}
            {config.includeFinal ? ' + 1 Final' : ''})
          </p>
        </div>

        <div className="card">
          <h2 className="card-title">2. Teams</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.85rem' }}>
            {teams.map((team) => (
              <div key={team.id} className="row">
                <input
                  type="text"
                  value={team.name}
                  onChange={(e) => renameTeam(team.id, e.target.value)}
                  aria-label="Team name"
                  style={{ flex: 1, minWidth: 160 }}
                />
                <span className="muted" style={{ fontSize: '0.85rem', minWidth: 70 }}>
                  ${team.score}
                </span>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  disabled={teams.length <= 1}
                  onClick={() => removeTeam(team.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddTeam} className="row">
            <input
              type="text"
              placeholder="New team name…"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              style={{ flex: 1, minWidth: 180 }}
            />
            <button type="submit" className="btn-secondary">
              + Add Team
            </button>
          </form>
        </div>

        <div className="card">
          <div className="row space-between">
            <div className="row">
              <button type="button" className="btn-secondary" onClick={loadSampleBank}>
                Load Sample 2-Round Bank
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setBank(createEmptyBank(config))}
              >
                Start Blank Bank
              </button>
            </div>
            <button type="button" className="btn-primary" onClick={handleContinue}>
              Continue to Editor →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
