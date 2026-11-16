import React from 'react';

function Rules({ count = 4 }) {
  return <span className="wt-rules">{Array.from({ length: count }, (_, i) => <i key={i} />)}</span>;
}

function Chart({ bars = false }) {
  return (
    <svg className="wt-chart" viewBox="0 0 200 130" fill="none">
      {[25, 55, 85, 115].map((y) => <path key={y} d={`M10 ${y}H190`} stroke="#c7c1b6" strokeWidth="1" />)}
      {bars ? [54, 78, 104].map((height, i) => (
        <rect key={height} className="wt-bar" x={26 + i * 57} y={120 - height} width="30" height={height} fill={i === 2 ? '#8f2639' : '#b36b73'} style={{ animationDelay: `${i * 120}ms` }} />
      )) : <>
        <path className="wt-chart-line wt-chart-secondary" d="M10 110L55 90L100 83L145 65L190 48" stroke="#b77b65" strokeWidth="3" pathLength="1" />
        <path className="wt-chart-line" d="M10 95L55 64L100 59L145 37L190 9" stroke="#8f2639" strokeWidth="3" pathLength="1" />
        {[[10,95],[55,64],[100,59],[145,37],[190,9]].map(([cx,cy]) => <circle key={cx} cx={cx} cy={cy} r="4" fill="#8f2639" />)}
      </>}
    </svg>
  );
}

export default function WorkArtifact({ kind, label }) {
  if (kind === 'creative-studio') return (
    <span className="wt-swatch-fan">
      {['#70202c', '#963d48', '#bd7467', '#dda28a', '#ecd5ba'].map((color, i) => (
        <span key={color} className="wt-swatch" style={{ '--swatch-angle': `${i * -13}deg`, '--swatch-color': color }} />
      ))}
      <span className="wt-swatch-cover"><i />{label}</span>
    </span>
  );

  return (
    <span className={`wt-sheet wt-sheet-${kind}`}>
      {kind === 'web-arch' && <span className="wt-browser-bar"><i /><i /><i /><span>kcf / workspace</span></span>}
      {kind === 'public-relations' && <span className="wt-masthead">The KCF Review</span>}
      <span className="wt-sheet-title">{label}</span>
      {kind === 'web-arch' && <span className="wt-code">
        {['<strategy>', '  const idea = discover();', '  build({', '    people,', '    purpose,', '    possibilities', '  });', '</strategy>'].map((line, i) => <span key={line} style={{ '--line': i }}><em>{i + 1}</em>{line}</span>)}
      </span>}
      {kind === 'public-relations' && <>
        <span className="wt-press-headline">A clear story.<br />A lasting connection.</span>
        <span className="wt-press-columns"><Rules count={7} /><span className="wt-press-building"><i /><i /><i /></span></span>
        <Rules count={3} />
      </>}
      {kind === 'venture-finance' && <>
        <span className="wt-sheet-subtitle">Financial model / study</span>
        <span className="wt-model">{['Revenue', 'Margin', 'Capital'].map((text) => <span key={text}><b>{text}</b><i /><i /><i /></span>)}</span>
        <Chart bars />
      </>}
      {kind === 'growth-marketing' && <>
        <span className="wt-sheet-subtitle">Channel performance / study</span><Chart />
        <span className="wt-chart-legend"><i />Paid <i />Organic</span>
      </>}
      {kind === 'ui-ux-systems' && <>
        <span className="wt-wireframe">
          <span className="wt-wire-nav"><b>KCF</b><i /><i /><i /></span>
          <span className="wt-wire-hero"><span><strong>Ideas into<br />impact.</strong><Rules count={3} /><i /></span><span className="wt-image-box" /></span>
          <span className="wt-wire-grid">{[0,1,2].map((i) => <span key={i}><span className="wt-image-box" /><Rules count={3} /></span>)}</span>
          <span className="wt-wire-footer"><span className="wt-image-box" /><Rules count={4} /></span>
        </span>
      </>}
      {kind === 'operations' && <>
        <span className="wt-sheet-subtitle">The execution plan</span>
        <span className="wt-checklist">{['Resource plan', 'Timeline & owners', 'Risk review', 'Launch readiness'].map((text, i) => <span key={text}><span className="wt-check"><svg viewBox="0 0 20 20"><path style={{ animationDelay: `${i * 220}ms` }} pathLength="1" d="M3 10L8 15L18 3" /></svg></span>{text}</span>)}</span>
      </>}
    </span>
  );
}
