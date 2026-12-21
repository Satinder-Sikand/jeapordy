import { TopNav } from '../components/TopNav';

export function HelpContent() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <section className="card">
        <h2 className="card-title">1. Quick Start</h2>
        <ol style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.7 }}>
          <li>Go to <strong>Setup</strong> to pick rounds, categories, questions per category, and team names.</li>
          <li>Go to <strong>Editor</strong> to write clues or use the built-in sample bank / JSON import.</li>
          <li>Open <strong>Play (Projector)</strong> on the big screen and click <em>Click to Start</em> to unlock audio.</li>
          <li>Click <strong>Generate QR</strong> in the Editor and scan it on the host’s phone at <strong>#/host</strong> for the read-only answer sheet.</li>
          <li>Control tiles, Correct/Wrong/Reveal, Daily Double wagers, Round 2, and Final Jeopardy directly from <strong>#/play</strong>.</li>
        </ol>
      </section>

      <section className="card">
        <h2 className="card-title">2. Game Rules</h2>
        <p className="muted" style={{ lineHeight: 1.6, margin: 0 }}>
          A correct response adds the tile value (or wager) and gives that team board control.
          A wrong response subtracts the value and leaves the tile unlocked for other teams.
          Revealing after everyone misses marks the tile used with no points awarded. Round 2 values are doubled.
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">3. Daily Double</h2>
        <p className="muted" style={{ lineHeight: 1.6, margin: 0 }}>
          Only the controlling team may wager and answer. Maximum wager is{' '}
          <code>Math.max(teamScore, highestBoardValue)</code>. Correct adds the wager; wrong subtracts it.
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">4. Final Jeopardy</h2>
        <p className="muted" style={{ lineHeight: 1.6, margin: 0 }}>
          Teams with a score greater than $0 wager between $0 and their current score. Teams with
          scores &le; $0 are excluded. Start the 30-second timer, reveal the answer, then mark each team Correct or Wrong.
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">5. Host Answer Sheet</h2>
        <p className="muted" style={{ lineHeight: 1.6, margin: 0 }}>
          The dark slate Host view (<code>#/host</code>) is a phone-friendly, read-only answer sheet.
          Scan the QR code once to load the full deck, tap any tile (or open the full answer list) to check the
          question, answer, and Daily Double flag, and use local checkmarks to keep your place.
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">6. Play View &amp; Controls</h2>
        <p className="muted" style={{ lineHeight: 1.6, margin: 0 }}>
          The projector Play view (<code>#/play</code>) uses <code>toPlayBank()</code> to keep answers and
          Daily Double markers off the board. Because there is no P2P link between devices, Correct, Wrong,
          Reveal, Daily Double wagers, Round 2, Final Jeopardy, and score adjustments are all controlled from Play view.
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">7. Import / Export</h2>
        <p className="muted" style={{ lineHeight: 1.6, margin: 0 }}>
          Export your question bank to JSON from Editor or Review. Toggle <em>Include used flags</em> to
          either save game progress or share a clean deck.
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">8. QR Sharing</h2>
        <p className="muted" style={{ lineHeight: 1.6, margin: 0 }}>
          QR sharing compresses the entire bank with LZString and splits it into multi-chunk QR codes
          (<code>JQR|1/N|...</code>). Used flags are stripped automatically on share so the host starts fresh.
          No per-question QR codes are needed!
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">9. Troubleshooting</h2>
        <ul style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.7 }} className="muted">
          <li><strong>GitHub Pages 404s:</strong> The app uses <code>HashRouter</code> (<code>#/play</code>, <code>#/host</code>), so refreshes never 404.</li>
          <li><strong>No sound:</strong> Browsers block autoplay until a click. Use the Start Gate button on PlayPage.</li>
          <li><strong>Camera blocked on phone:</strong> Browsers require HTTPS for camera access. You can also paste the encoded payload manually in the scanner.</li>
          <li><strong>Two tabs on one laptop:</strong> Changes in Host automatically sync to Play via <code>localStorage</code> storage events!</li>
        </ul>
      </section>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="app-shell">
      <div className="app-container">
        <TopNav />
        <div className="card">
          <h1 style={{ margin: 0, fontSize: '1.8rem', color: 'var(--j-value)' }}>
            Help & Instructions
          </h1>
        </div>
        <HelpContent />
      </div>
    </div>
  );
}
