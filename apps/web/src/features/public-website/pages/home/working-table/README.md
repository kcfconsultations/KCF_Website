# Domains working table

This isolated homepage design replaces the mounted parchment accordion. All
artwork is HTML/CSS/SVG, with no external animation assets or new dependencies.

- `WorkingTable.jsx`: `"Our Domains"` heading with `TitleUnderline` and muted subtitle, single-frame stage (`wt-frame`), accessible desk buttons, domain inspector, bottom index strip, and Connect link.
- `WorkArtifact.jsx`: seven illustrative desk studies and their finite SVG/CSS animations (Marketing, Operations, Public & Corporate Relation, Project & R&D, Tech, Creative, Event Management).
- `domains.js`: the seven current KCF domains and descriptions.
- `working-table.css`: organic hand-scattered card positions on `#0c0c0e`, single-frame viewport sizing (`svh` + `1.48` desk aspect ratio + container queries), and reduced-motion fallbacks, scoped with `wt-` names.

To restore the previous design, replace the `WorkingTable` import and usage in
`../HomePage.jsx` with `StrategicDomainsAccordion` from
`./StrategicDomainsAccordion.jsx`, passing `onOpenJoin={onOpenJoin}`. Its source and existing global styles are
retained. No other component imports this folder.

Select objects or their index buttons using click, touch, Enter, or Space. The
selected object lifts; its diagram animates once, and the inspector changes.
Animations wait for the desk to enter view. Reduced motion shows static final
states. On smaller screens the inspector sits below the desk. Explore opens
`/connect`.
