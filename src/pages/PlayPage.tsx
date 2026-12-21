import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Board } from '../components/Board';
import { CountdownTimer } from '../components/CountdownTimer';
import { QrDisplay } from '../components/QrDisplay';
import { toPlayBank } from '../lib/playBank';
import {
  applyCorrect,
  applyWager,
  applyWrong,
  canParticipateInFinalJeopardy,
  dailyDoubleMaxWager,
} from '../lib/scoring';
import { recordOutcome } from '../hooks/useGameLog';
import { subscribeToCrossTabSync, useGameStore } from '../store/gameStore';
import { useSounds } from '../lib/useSounds';

/**
 * Public projector view & primary game controller.
 * HARD RULE: Strictly passes the bank through `toPlayBank()` so `answer` and
 * `dailyDouble` are never read from the bank on the board. When the user clicks
 * Reveal, `revealActiveAnswer()` / `setFinalAnswerRevealed(true)` fetches the
 * answer from the store on demand.
 */
export function PlayPage() {
  const navigate = useNavigate();
  const { playSound, unlockAudio } = useSounds();

  const rawBank = useGameStore((s) => s.bank);
  const teams = useGameStore((s) => s.teams);
  const currentRound = useGameStore((s) => s.currentRound);
  const controllingTeamId = useGameStore((s) => s.controllingTeamId);
  const activeQuestionId = useGameStore((s) => s.activeQuestionId);
  const answerRevealed = useGameStore((s) => s.answerRevealed);
  const revealedAnswer = useGameStore((s) => s.revealedAnswer);
  const lastFlash = useGameStore((s) => s.lastFlash);
  const roundSplash = useGameStore((s) => s.roundSplash);
  const finalState = useGameStore((s) => s.finalState);
  const phase = useGameStore((s) => s.phase);

  const openQuestion = useGameStore((s) => s.openQuestion);
  const setActiveQuestion = useGameStore((s) => s.setActiveQuestion);
  const setCurrentRound = useGameStore((s) => s.setCurrentRound);
  const setPhase = useGameStore((s) => s.setPhase);
  const setControllingTeam = useGameStore((s) => s.setControllingTeam);
  const setTeamScore = useGameStore((s) => s.setTeamScore);
  const adjustTeamScore = useGameStore((s) => s.adjustTeamScore);
  const revealActiveAnswer = useGameStore((s) => s.revealActiveAnswer);
  const triggerFlash = useGameStore((s) => s.triggerFlash);
  const setRoundSplash = useGameStore((s) => s.setRoundSplash);
  const markUsed = useGameStore((s) => s.markUsed);
  const appendLog = useGameStore((s) => s.appendLog);

  const setFinalWager = useGameStore((s) => s.setFinalWager);
  const setFinalOutcome = useGameStore((s) => s.setFinalOutcome);
  const setFinalQuestionVisible = useGameStore((s) => s.setFinalQuestionVisible);
  const startFinalTimer = useGameStore((s) => s.startFinalTimer);
  const setFinalAnswerRevealed = useGameStore((s) => s.setFinalAnswerRevealed);

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    controllingTeamId ?? teams[0]?.id ?? '',
  );
  const [ddWager, setDdWager] = useState<number>(0);

  // Reflect any external localStorage changes when testing dual tabs.
  useEffect(() => {
    return subscribeToCrossTabSync();
  }, []);

  // Sanitized data boundary — omits `answer` and `dailyDouble`.
  const playBank = useMemo(() => toPlayBank(rawBank), [rawBank]);

  const roundObj =
    playBank.rounds.find((r) => r.roundNumber === currentRound) ?? playBank.rounds[0];

  const rawRoundForMaxWager =
    rawBank.rounds.find((r) => r.roundNumber === currentRound) ?? rawBank.rounds[0];

  const allCurrentRoundUsed = useMemo(() => {
    if (!roundObj) return false;
    return roundObj.categories.every((c) => c.questions.every((q) => q.used));
  }, [roundObj]);

  const activeClue = useMemo(() => {
    if (!activeQuestionId) return null;
    for (const r of playBank.rounds) {
      for (const c of r.categories) {
        const q = c.questions.find((item) => item.id === activeQuestionId);
        if (q) {
          return {
            id: q.id,
            categoryName: c.name,
            value: q.value,
            questionText: q.question,
          };
        }
      }
    }
    return null;
  }, [activeQuestionId, playBank.rounds]);

  const activeTeam =
    teams.find((t) => t.id === selectedTeamId) ??
    teams.find((t) => t.id === controllingTeamId) ??
    teams[0];

  const isDailyDouble = phase === 'dailyDouble';
  const maxDdWager =
    isDailyDouble && rawRoundForMaxWager && activeTeam
      ? dailyDoubleMaxWager(activeTeam.score, rawRoundForMaxWager)
      : 0;

  const eligibleFinalTeams = teams.filter(canParticipateInFinalJeopardy);

  const handleStartGate = () => {
    unlockAudio();
    playSound('pageTransition');
    setAudioUnlocked(true);
    if (phase === 'setup' || phase === 'editor') {
      setPhase('board');
    }
  };

  const handleTileClick = (questionId: string) => {
    setSelectedTeamId(controllingTeamId ?? teams[0]?.id ?? '');
    const result = openQuestion(questionId);
    if (result.isDailyDouble) {
      setDdWager(result.value);
      playSound('dailyDouble');
    } else {
      setDdWager(result.value);
      playSound('tileSelect');
    }
  };

  const handleCorrect = () => {
    if (!activeClue || !activeTeam) return;
    const points = isDailyDouble ? Math.max(0, Math.min(ddWager, maxDdWager)) : activeClue.value;

    setTeamScore(
      activeTeam.id,
      isDailyDouble
        ? applyWager(activeTeam.score, points, 'correct')
        : applyCorrect(activeTeam.score, points),
    );
    setControllingTeam(activeTeam.id);
    revealActiveAnswer();
    triggerFlash('correct');
    playSound('correct');

    recordOutcome(
      { appendLog, markUsed },
      {
        round: currentRound,
        categoryName: activeClue.categoryName,
        value: activeClue.value,
        questionId: activeClue.id,
        outcome: 'correct',
        teamId: activeTeam.id,
        wager: isDailyDouble ? points : null,
      },
      true,
    );
  };

  const handleWrong = () => {
    if (!activeClue || !activeTeam) return;
    const points = isDailyDouble ? Math.max(0, Math.min(ddWager, maxDdWager)) : activeClue.value;

    setTeamScore(
      activeTeam.id,
      isDailyDouble
        ? applyWager(activeTeam.score, points, 'wrong')
        : applyWrong(activeTeam.score, points),
    );
    triggerFlash('wrong');
    playSound('wrong');

    recordOutcome(
      { appendLog, markUsed },
      {
        round: currentRound,
        categoryName: activeClue.categoryName,
        value: activeClue.value,
        questionId: activeClue.id,
        outcome: 'wrong',
        teamId: activeTeam.id,
        wager: isDailyDouble ? points : null,
      },
      isDailyDouble,
    );

    if (isDailyDouble) {
      revealActiveAnswer();
    }
  };

  const handleReveal = () => {
    if (!activeClue) return;
    revealActiveAnswer();
    recordOutcome(
      { appendLog, markUsed },
      {
        round: currentRound,
        categoryName: activeClue.categoryName,
        value: activeClue.value,
        questionId: activeClue.id,
        outcome: 'revealed',
        teamId: null,
        wager: null,
      },
      true,
    );
  };

  const handleCloseModal = () => {
    setActiveQuestion(null);
    setPhase('board');
  };

  const handleStartRound2 = () => {
    setCurrentRound(2);
    setActiveQuestion(null);
    setPhase('board');
    setRoundSplash(2);
    playSound('pageTransition');
    window.setTimeout(() => setRoundSplash(null), 2400);
  };

  const handleStartFinal = () => {
    setActiveQuestion(null);
    setPhase('final');
    playSound('pageTransition');
  };

  const handleScoreFinalTeam = (teamId: string, outcome: 'correct' | 'wrong') => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    const prevOutcome = finalState.outcomes[teamId];
    if (prevOutcome === outcome) return;

    const rawWager = finalState.wagers[teamId] ?? 0;
    const clampedWager = Math.max(0, Math.min(rawWager, team.score));

    let nextScore = team.score;
    if (prevOutcome === 'correct') nextScore -= clampedWager;
    if (prevOutcome === 'wrong') nextScore += clampedWager;
    nextScore = applyWager(nextScore, clampedWager, outcome);

    setTeamScore(teamId, nextScore);
    setFinalOutcome(teamId, outcome);
    triggerFlash(outcome);
    playSound(outcome);

    if (playBank.finalJeopardy) {
      recordOutcome(
        { appendLog, markUsed },
        {
          round: 3,
          categoryName: playBank.finalJeopardy.category,
          value: clampedWager,
          questionId: playBank.finalJeopardy.id,
          outcome,
          teamId,
          wager: clampedWager,
        },
        true,
      );
    }
  };

  const handleFinishGame = () => {
    setPhase('review');
    playSound('winner');
    navigate('/review');
  };

  return (
    <div className="play-shell">
      {/* Audio Unlock Gate */}
      {!audioUnlocked && (
        <div className="start-gate">
          <h1 className="start-gate-title">JEOPARDY!</h1>
          <p style={{ fontSize: '1.2rem', maxWidth: 540, color: '#e2e8f0', margin: 0 }}>
            Click below to enable game sounds and show the board. Use <strong>#/host</strong> on
            the host’s phone for the answer sheet.
          </p>
          <button
            type="button"
            className="btn-primary"
            style={{ fontSize: '1.35rem', padding: '0.85rem 2.2rem' }}
            onClick={handleStartGate}
          >
            Click to Start
          </button>
          <Link to="/setup" style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>
            Back to Setup
          </Link>
        </div>
      )}

      {/* Round Header + Phase Controls */}
      <header className="play-header" style={{ flexWrap: 'wrap' }}>
        <h1 className="play-round-title">
          {phase === 'final'
            ? 'FINAL JEOPARDY'
            : `ROUND ${currentRound}${currentRound === 2 ? ' — DOUBLE' : ''}`}
        </h1>
        <div className="row" style={{ gap: '0.45rem' }}>
          {phase !== 'final' && playBank.config.regularRounds === 2 && (
            <button
              type="button"
              className={
                allCurrentRoundUsed && currentRound === 1
                  ? 'btn-primary btn-sm'
                  : 'btn-secondary btn-sm'
              }
              onClick={handleStartRound2}
            >
              {currentRound === 1 ? 'Start Round 2 →' : 'Round 2 Active'}
            </button>
          )}
          {phase !== 'final' && playBank.config.includeFinal && playBank.finalJeopardy && (
            <button
              type="button"
              className={
                allCurrentRoundUsed &&
                (playBank.config.regularRounds === 1 || currentRound === 2)
                  ? 'btn-primary btn-sm'
                  : 'btn-secondary btn-sm'
              }
              onClick={handleStartFinal}
            >
              Final Jeopardy
            </button>
          )}
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setShowQr(true)}
          >
            Share QR
          </button>
          <button type="button" className="btn-ghost btn-sm" style={{ color: '#e2e8f0' }} onClick={handleFinishGame}>
            End → Review
          </button>
          <Link to="/host" className="btn-ghost btn-sm" style={{ color: '#e2e8f0' }}>
            Answer Sheet
          </Link>
          <Link to="/editor" className="btn-ghost btn-sm" style={{ color: '#e2e8f0' }}>
            Editor
          </Link>
        </div>
      </header>

      {/* Main Board */}
      {phase !== 'final' && roundObj && (
        <main className="play-board-wrap">
          <Board
            categories={roundObj.categories.map((c) => ({
              id: c.id,
              name: c.name,
              questions: c.questions.map((q) => ({
                id: q.id,
                value: q.value,
                used: q.used,
              })),
            }))}
            variant="play"
            onTileClick={handleTileClick}
          />
        </main>
      )}

      {/* Final Jeopardy Flow & Controls */}
      {phase === 'final' && playBank.finalJeopardy && (
        <main
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '1.25rem',
            padding: '1.25rem',
          }}
        >
          <div className="play-question-meta">
            CATEGORY: {playBank.finalJeopardy.category}
          </div>

          {finalState.questionVisible ? (
            <div className="play-question-text">{playBank.finalJeopardy.question}</div>
          ) : (
            <div className="play-question-text" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.5rem)' }}>
              Place your wagers!
            </div>
          )}

          <CountdownTimer
            startedAt={finalState.timerStartedAt}
            durationSeconds={finalState.timerSeconds}
            onComplete={() => playSound('timeUp')}
          />

          {finalState.answerRevealed && revealedAnswer && (
            <div className="play-answer-reveal">{revealedAnswer}</div>
          )}

          {/* Final Jeopardy Operator Controls */}
          <div
            style={{
              background: 'rgba(2, 6, 23, 0.72)',
              border: '1px solid rgba(255, 215, 0, 0.35)',
              borderRadius: 12,
              padding: '0.9rem 1.1rem',
              width: 'min(820px, 100%)',
              textAlign: 'left',
            }}
          >
            <div className="row" style={{ justifyContent: 'center', marginBottom: '0.85rem' }}>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setFinalQuestionVisible(!finalState.questionVisible)}
              >
                {finalState.questionVisible ? 'Hide Clue' : 'Show Clue'}
              </button>
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => {
                  setFinalQuestionVisible(true);
                  startFinalTimer(30);
                  playSound('finalThink');
                }}
              >
                Start 30s Timer
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setFinalAnswerRevealed(!finalState.answerRevealed)}
              >
                {finalState.answerRevealed ? 'Hide Answer' : 'Reveal Answer'}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPhase('board')}>
                ← Board
              </button>
              <button type="button" className="btn-correct btn-sm" onClick={handleFinishGame}>
                Finish Game →
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {teams.map((team) => {
                const eligible = canParticipateInFinalJeopardy(team);
                const wagerVal = finalState.wagers[team.id] ?? 0;
                const outcome = finalState.outcomes[team.id];
                return (
                  <div key={team.id} className="host-team-row" style={{ flexWrap: 'wrap' }}>
                    <div>
                      <strong>{team.name}</strong>{' '}
                      <span className="muted">(${team.score})</span>
                      {!eligible && (
                        <span className="muted" style={{ fontSize: '0.78rem', marginLeft: 8 }}>
                          Excluded (score &le; $0)
                        </span>
                      )}
                    </div>
                    {eligible && (
                      <div className="row">
                        <input
                          type="number"
                          min={0}
                          max={team.score}
                          value={wagerVal}
                          onChange={(e) =>
                            setFinalWager(team.id, Math.min(team.score, Number(e.target.value) || 0))
                          }
                          style={{ width: 96 }}
                          aria-label={`${team.name} wager`}
                        />
                        <button
                          type="button"
                          className={
                            outcome === 'correct' ? 'btn-correct btn-sm' : 'btn-secondary btn-sm'
                          }
                          onClick={() => handleScoreFinalTeam(team.id, 'correct')}
                        >
                          Correct
                        </button>
                        <button
                          type="button"
                          className={
                            outcome === 'wrong' ? 'btn-wrong btn-sm' : 'btn-secondary btn-sm'
                          }
                          onClick={() => handleScoreFinalTeam(team.id, 'wrong')}
                        >
                          Wrong
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              {eligibleFinalTeams.length === 0 && (
                <div className="banner-warning" style={{ marginBottom: 0 }}>
                  No teams have a positive score to wager.
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {/* Live Scoreboard with Quick Controls */}
      <footer className="play-scoreboard" aria-label="Team scores">
        {teams.map((team) => (
          <div
            key={team.id}
            className={`play-team-card${controllingTeamId === team.id ? ' controlling' : ''}`}
          >
            <button
              type="button"
              className="play-team-name"
              onClick={() => setControllingTeam(team.id)}
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                color: '#e2e8f0',
              }}
              title="Click to give this team board control"
            >
              {team.name} {controllingTeamId === team.id ? '★' : ''}
            </button>
            <div className={`play-team-score${team.score < 0 ? ' negative' : ''}`}>
              {team.score < 0 ? `-$${Math.abs(team.score)}` : `$${team.score}`}
            </div>
            <div className="row" style={{ justifyContent: 'center', marginTop: '0.25rem', gap: '0.35rem' }}>
              <button
                type="button"
                className="btn-ghost btn-sm"
                style={{ padding: '0.12rem 0.45rem', fontSize: '0.78rem', color: '#cbd5e1' }}
                onClick={() => adjustTeamScore(team.id, -100)}
              >
                −100
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                style={{ padding: '0.12rem 0.45rem', fontSize: '0.78rem', color: '#cbd5e1' }}
                onClick={() => adjustTeamScore(team.id, 100)}
              >
                +100
              </button>
            </div>
          </div>
        ))}
      </footer>

      {/* Active Question Modal WITH Correct / Wrong / Reveal Controls */}
      {activeClue && (phase === 'question' || phase === 'dailyDouble') && (
        <div className="play-question-modal" role="dialog" aria-modal="true">
          <div className="play-question-meta">
            {activeClue.categoryName} — ${activeClue.value}
            {isDailyDouble && (
              <span className="badge badge-dd" style={{ marginLeft: 12, fontSize: '0.9rem' }}>
                DAILY DOUBLE
              </span>
            )}
          </div>

          <div className="play-question-text">{activeClue.questionText}</div>

          {answerRevealed && revealedAnswer && (
            <div className="play-answer-reveal">{revealedAnswer}</div>
          )}

          {/* Bottom Control Bar */}
          <div
            style={{
              background: 'rgba(2, 6, 23, 0.78)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: 12,
              padding: '0.85rem 1rem',
              width: 'min(820px, 100%)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div className="row" style={{ justifyContent: 'center' }}>
              <span className="muted" style={{ fontSize: '0.85rem' }}>Team:</span>
              {teams.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={
                    activeTeam?.id === t.id ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'
                  }
                  onClick={() => setSelectedTeamId(t.id)}
                >
                  {t.name} (${t.score})
                </button>
              ))}
            </div>

            {isDailyDouble && (
              <div className="row" style={{ justifyContent: 'center' }}>
                <label style={{ fontSize: '0.9rem', color: 'var(--j-value)', fontWeight: 700 }}>
                  Daily Double Wager (max ${maxDdWager}):
                </label>
                <input
                  type="number"
                  min={0}
                  max={maxDdWager}
                  value={ddWager}
                  onChange={(e) =>
                    setDdWager(Math.min(maxDdWager, Math.max(0, Number(e.target.value) || 0)))
                  }
                  style={{ width: 120 }}
                />
              </div>
            )}

            <div className="row" style={{ justifyContent: 'center', gap: '0.6rem' }}>
              <button type="button" className="btn-correct" onClick={handleCorrect}>
                ✓ Correct
              </button>
              <button type="button" className="btn-wrong" onClick={handleWrong}>
                ✗ Wrong
              </button>
              <button type="button" className="btn-secondary" onClick={handleReveal}>
                Reveal &amp; Mark Used
              </button>
              <button type="button" className="btn-ghost" onClick={handleCloseModal}>
                Back to Board
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Round 2 Splash */}
      {roundSplash && (
        <div className="round-splash">
          <div className="start-gate-title">ROUND {roundSplash}</div>
          <div className="play-question-meta">VALUES ARE DOUBLED!</div>
        </div>
      )}

      {/* Correct / Wrong Flash Overlay */}
      {lastFlash && (
        <div
          key={lastFlash.nonce}
          className={`flash-overlay ${lastFlash.type}`}
          aria-hidden="true"
        />
      )}

      {/* Share QR Modal */}
      {showQr && <QrDisplay bank={rawBank} onClose={() => setShowQr(false)} />}
    </div>
  );
}
