# Domains working table

This isolated homepage design replaces the mounted parchment accordion. All
artwork is HTML/CSS/SVG, with no external animation assets or new dependencies.

- `WorkingTable.jsx`: selection, accessible buttons, domain inspector, Connect link.
- `WorkArtifact.jsx`: seven illustrative desk objects and their animated diagrams.
- `domains.js`: the existing domain copy.
- `working-table.css`: styles and finite animations, scoped with `wt-` names.

To restore the previous design, replace the `WorkingTable` import and usage in
`../HomePage.jsx` with `StrategicDomainsAccordion` from
`./StrategicDomainsAccordion.jsx`, passing `onOpenJoin={onOpenJoin}`. Its source and existing global styles are
retained. No other component imports this folder.

Select objects or their index buttons using click, touch, Enter, or Space. The
selected object lifts; its diagram animates once, and the inspector changes.
Animations wait for the desk to enter view. Reduced motion shows static final
states. On smaller screens the inspector sits below the desk. Explore opens
`/connect`; the previous design's join callback is currently empty.

The objects represent work studies, not measured KCF financial or campaign data.
No outsourcing is needed for this version. Future photorealistic assets can be
introduced here without changing domain selection or the surrounding page.
