import React from 'react';

function Rules({ count = 4 }) {
  return (
    <span className="wt-rules">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

function MarketingChart() {
  return (
    <svg className="wt-chart" viewBox="0 0 200 104" fill="none" aria-hidden="true" focusable="false">
      {[20, 46, 72, 96].map((y) => (
        <path key={y} d={`M8 ${y}H192`} stroke="#c7c1b6" strokeWidth="1" />
      ))}
      <path
        className="wt-chart-line wt-chart-secondary"
        d="M10 88L54 74L98 68L144 52L190 38"
        stroke="#b77b65"
        strokeWidth="2.8"
        pathLength="1"
      />
      <path
        className="wt-chart-line"
        d="M10 78L54 54L98 48L144 28L190 10"
        stroke="#991b1b"
        strokeWidth="3"
        pathLength="1"
      />
      {[
        [10, 78],
        [54, 54],
        [98, 48],
        [144, 28],
        [190, 10],
      ].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r="3.8" fill="#991b1b" />
      ))}
    </svg>
  );
}

function FinanceBars() {
  return (
    <svg className="wt-chart wt-chart-bars" viewBox="0 0 220 74" fill="none" aria-hidden="true" focusable="false">
      {[18, 42, 66].map((y) => (
        <path key={y} d={`M8 ${y}H212`} stroke="#c7c1b6" strokeWidth="1" />
      ))}
      {[
        { x: 24, h: 32, fill: '#b8837c' },
        { x: 74, h: 44, fill: '#ab5e62' },
        { x: 124, h: 52, fill: '#a33a44' },
        { x: 174, h: 60, fill: '#991b1b' },
      ].map(({ x, h, fill }, i) => (
        <rect
          key={x}
          className="wt-bar"
          x={x}
          y={66 - h}
          width="24"
          height={h}
          rx="1.5"
          fill={fill}
          style={{ animationDelay: `${i * 90}ms` }}
        />
      ))}
    </svg>
  );
}

function HypothesisTree() {
  return (
    <svg className="wt-tree" viewBox="0 0 240 98" fill="none" aria-hidden="true" focusable="false">
      {/* Orthogonal MECE branches */}
      <path
        className="wt-tree-branch"
        d="M42 49H86V18H132M86 49H132M86 49V80H132"
        stroke="#7e776c"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="1"
      />
      <path
        className="wt-tree-branch wt-tree-branch-accent"
        d="M156 18H198M156 49H198M156 80H198"
        stroke="#991b1b"
        strokeWidth="2.2"
        strokeLinecap="round"
        pathLength="1"
      />
      {/* Root node */}
      <rect x="10" y="37" width="32" height="24" rx="3" fill="#242321" />
      <path d="M18 49H34" stroke="#e9e3d7" strokeWidth="2" strokeLinecap="round" />
      {/* Driver nodes */}
      {[18, 49, 80].map((cy, i) => (
        <g key={cy}>
          <rect
            x="132"
            y={cy - 9}
            width="24"
            height="18"
            rx="2.5"
            fill={i === 1 ? '#991b1b' : '#d8d1c4'}
            stroke="#59544c"
            strokeWidth="1.2"
          />
          <circle
            className="wt-tree-leaf"
            cx="208"
            cy={cy}
            r="7"
            fill={i === 0 ? '#991b1b' : '#e9e3d7'}
            stroke="#991b1b"
            strokeWidth="2"
            style={{ animationDelay: `${260 + i * 110}ms` }}
          />
        </g>
      ))}
    </svg>
  );
}

function CompetitionBracket() {
  return (
    <svg className="wt-bracket" viewBox="0 0 260 90" fill="none" aria-hidden="true" focusable="false">
      {/* Round 1 slots */}
      {[12, 32, 58, 78].map((y) => (
        <rect key={y} x="8" y={y - 5} width="46" height="10" rx="2" fill="#d7d0c3" stroke="#968f82" strokeWidth="1" />
      ))}
      {/* Round 1 -> Semifinals */}
      <path
        className="wt-bracket-path"
        d="M54 12H78V32H54M78 22H102M54 58H78V78H54M78 68H102"
        stroke="#787166"
        strokeWidth="1.8"
        strokeLinejoin="round"
        pathLength="1"
      />
      {/* Semifinal slots */}
      {[22, 68].map((y) => (
        <rect key={y} x="102" y={y - 6} width="48" height="12" rx="2" fill="#cfc8b9" stroke="#787166" strokeWidth="1.1" />
      ))}
      {/* Semifinals -> Finals */}
      <path
        className="wt-bracket-path wt-bracket-accent"
        d="M150 22H174V68H150M174 45H200"
        stroke="#991b1b"
        strokeWidth="2.4"
        strokeLinejoin="round"
        pathLength="1"
      />
      {/* Winner badge */}
      <rect className="wt-bracket-winner" x="200" y="31" width="50" height="28" rx="4" fill="#991b1b" />
      <path d="M216 45L222 50L234 39" stroke="#f5eee2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function WorkArtifact({ kind, label }) {
  if (kind === 'creative-tech') {
    return (
      <span className="wt-sheet wt-sheet-creative-tech">
        <span className="wt-browser-bar">
          <i />
          <i />
          <i />
          <span>kcf / studio</span>
        </span>
        <span className="wt-sheet-title">{label}</span>
        <span className="wt-studio-split">
          <span className="wt-wireframe">
            <span className="wt-wire-nav">
              <b>KCF</b>
              <i />
              <i />
            </span>
            <span className="wt-wire-hero">
              <strong>Ideas into<br />impact.</strong>
              <Rules count={2} />
              <i />
            </span>
            <span className="wt-wire-grid">
              {[0, 1, 2].map((i) => (
                <span key={i}>
                  <span className="wt-image-box" />
                </span>
              ))}
            </span>
          </span>
          <span className="wt-studio-side">
            <span className="wt-code">
              {['<studio>', '  design();', '  ship();', '</studio>'].map((line, i) => (
                <span key={line} style={{ '--line': i }}>
                  <em>{i + 1}</em>
                  {line}
                </span>
              ))}
            </span>
            <span className="wt-swatch-strip">
              {['#7f1d1d', '#dc2626', '#c9a68b', '#242321'].map((color, i) => (
                <i
                  key={color}
                  className="wt-swatch-chip"
                  style={{ '--chip-color': color, '--chip-index': i }}
                />
              ))}
            </span>
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className={`wt-sheet wt-sheet-${kind}`}>
      {kind === 'public-corporate-relations' && (
        <span className="wt-masthead">The KCF Review</span>
      )}
      {kind === 'marketing' && (
        <span className="wt-meta-row">
          <span>01</span>
          <span>GROWTH STUDY</span>
        </span>
      )}
      {kind === 'operations' && (
        <span className="wt-meta-row">
          <span>02</span>
          <span>RUNBOOK</span>
        </span>
      )}
      {kind === 'research-development' && (
        <span className="wt-meta-row">
          <span>05</span>
          <span>LAB DOSSIER</span>
        </span>
      )}
      {kind === 'competition-workshop' && (
        <span className="wt-meta-row">
          <span>06</span>
          <span>CASE CIRCUIT</span>
        </span>
      )}
      {kind === 'project-finance' && (
        <span className="wt-meta-row">
          <span>07</span>
          <span>CLIENT MODEL</span>
        </span>
      )}

      <span className="wt-sheet-title">{label}</span>

      {kind === 'marketing' && (
        <>
          <span className="wt-sheet-subtitle">Channel velocity / Q3</span>
          <MarketingChart />
          <span className="wt-chart-legend">
            <i />
            Paid
            <i />
            Organic
            <b>+42%</b>
          </span>
        </>
      )}

      {kind === 'operations' && (
        <>
          <span className="wt-sheet-subtitle">Execution checklist</span>
          <span className="wt-checklist">
            {['Resource plan', 'Timeline & owners', 'Risk review', 'Launch readiness'].map((text, i) => (
              <span key={text}>
                <span className="wt-check">
                  <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                    <path
                      style={{ animationDelay: `${i * 180}ms` }}
                      pathLength="1"
                      d="M3 10L8 15L18 3"
                    />
                  </svg>
                </span>
                {text}
              </span>
            ))}
          </span>
          <span className="wt-ops-progress">
            <span>Cadence</span>
            <i />
            <b>4 / 4</b>
          </span>
        </>
      )}

      {kind === 'public-corporate-relations' && (
        <>
          <span className="wt-press-kicker">Public &amp; Corporate Relations</span>
          <span className="wt-press-headline">
            A clear story.
            <br />
            A lasting alliance.
          </span>
          <span className="wt-press-columns">
            <Rules count={6} />
            <span className="wt-press-building">
              <i />
              <i />
              <i />
            </span>
          </span>
          <Rules count={2} />
        </>
      )}

      {kind === 'research-development' && (
        <>
          <span className="wt-sheet-subtitle">Hypothesis tree / study</span>
          <HypothesisTree />
          <Rules count={3} />
        </>
      )}

      {kind === 'competition-workshop' && (
        <>
          <span className="wt-sheet-subtitle">Sprint bracket &amp; bootcamps</span>
          <CompetitionBracket />
          <span className="wt-workshop-pills">
            <span>Case Prep</span>
            <span>Decks</span>
            <span>Live Pitch</span>
          </span>
        </>
      )}

      {kind === 'project-finance' && (
        <>
          <span className="wt-sheet-subtitle">Client P&amp;L / Valuation</span>
          <span className="wt-model">
            {['Revenue', 'Margin', 'Capital'].map((text) => (
              <span key={text}>
                <b>{text}</b>
                <i />
                <i />
                <i />
              </span>
            ))}
          </span>
          <FinanceBars />
        </>
      )}
    </span>
  );
}
