import React, { useId } from "react";
import { random } from "./scramble.js";
import IdeaBulb from "./illustrations/idea-bulb/IdeaBulb.jsx";

function Trace({ d, kind, index }) {
  return (
    <g data-trace-group={kind}>
      <path d={d} className="ap-trace-base" />
      <path
        d={d}
        pathLength="1"
        data-trace={kind}
        data-index={index}
        className="ap-trace ap-trace-glow"
      />
      <path
        d={d}
        pathLength="1"
        data-trace={kind}
        data-index={index}
        className="ap-trace"
      />
    </g>
  );
}
export default function PathLayer({ layout }) {
  const maskId = useId();
  const { W, H, nodes, ring } = layout;
  return (
    <svg
      className="ap-path"
      data-part="path-layer"
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
    >
      <path
        d={layout.phaseA}
        data-part="sampling-path"
        fill="none"
        stroke="none"
      />
      <path
        d={layout.circuit}
        data-part="circuit-sampling"
        fill="none"
        stroke="none"
      />
      <defs>
        <mask id={maskId}>
          <path
            d={layout.phaseA}
            pathLength="1"
            stroke="white"
            strokeWidth="8"
            fill="none"
            strokeDasharray="1"
            strokeDashoffset="1"
            data-part="dotted-mask"
          />
        </mask>
      </defs>
      <path
        d={layout.phaseA}
        className="ap-dotted-fallback"
        data-part="dotted-fallback"
        mask={`url(#${maskId})`}
      />
      <g className="ap-constellation">
        {Array.from(
          { length: Math.min(200, Math.ceil((nodes[3].y - nodes[0].y) / 16)) },
          (_, i) => (
            <circle
              data-dot={i}
              r={1.6 + random(i) * 1}
              fill={`hsla(${random(i + 4) < 0.6 ? 12 : random(i + 8) < 0.5 ? 28 : 355},95%,60%,.85)`}
              key={i}
            />
          ),
        )}
        <g data-part="problem-synapses">
          {layout.problems.map((node, i) => (
            <g key={i}>
              <path
                d={`M${node.x},${node.y}L${nodes[2].x},${nodes[2].y}`}
                pathLength="1"
                className="ap-synapse ap-inbound"
              />
            </g>
          ))}
        </g>
        {nodes.slice(1, 4).map((node, i) => (
          <g
            data-ember-node={i}
            key={i}
            style={{ transformOrigin: `${node.x}px ${node.y}px` }}
          >
            <circle cx={node.x} cy={node.y} r="18" className="ap-spark-halo" />
            <circle cx={node.x} cy={node.y} r="5" className="ap-ember-core" />
            {[0, 1, 2, 3].map((j) => {
              const x = node.x + (random(i * 20 + j + 3) - 0.5) * 150,
                y = node.y + (random(i * 20 + j + 7) - 0.5) * 110;
              return (
                <g key={j}>
                  <path
                    d={`M${x},${y}L${node.x},${node.y}`}
                    className="ap-synapse"
                  />
                  <circle cx={x} cy={y} r="1.5" className="ap-star" />
                </g>
              );
            })}
          </g>
        ))}
      </g>
      <g className="ap-circuit">
        <Trace d={layout.circuit} kind="main" />
        {layout.branches.map((d, i) => (
          <Trace d={d} kind="branch" index={i} key={`b${i}`} />
        ))}
        {layout.merges.map((d, i) => (
          <Trace d={d} kind="merge" index={i} key={`m${i}`} />
        ))}
        {layout.tracks.map((d, i) => (
          <Trace d={d} kind="track" index={i} key={`t${i}`} />
        ))}
        {layout.converges.map((d, i) => (
          <Trace d={d} kind="converge" index={i} key={`c${i}`} />
        ))}
        <g data-part="bulb-circuit">
          <path d={layout.bulb.feed} className="ap-trace-base" />
          <path
            d={layout.bulb.feed}
            pathLength="1"
            className="ap-trace"
            data-part="bulb-feed"
          />
          <IdeaBulb placement={layout.bulb} />
        </g>
        {["branch", "track"].flatMap((kind) =>
          [0, 1, 2, 3].map((i) => (
            <circle
              data-branch-spark={kind}
              data-index={i}
              r="3"
              className="ap-branch-spark"
              key={`${kind}-${i}`}
            />
          )),
        )}
        {[...nodes.slice(4), ...layout.methodPads, ...layout.pillarPads].map(
          (node, i) => (
            <circle
              className="ap-pad"
              data-pad-y={node.y}
              cx={node.x}
              cy={node.y}
              r="6"
              key={i}
            />
          ),
        )}
        {nodes
          .slice(3)
          .flatMap((node, i) =>
            [0, 1].map((j) => (
              <circle
                className="ap-via"
                cx={node.x + 12 + j * 8}
                cy={node.y + 26 + i * 3}
                r="3"
                key={`${i}-${j}`}
              />
            )),
          )}
      </g>
      <g className="ap-silkscreen">
        <text
          x={nodes[4].x - 20}
          y={nodes[4].y - 30}
          textAnchor={layout.narrow ? "middle" : "end"}
          transform={
            layout.narrow
              ? `rotate(-90 ${nodes[4].x - 20} ${nodes[4].y - 30})`
              : undefined
          }
          data-part="structure-label"
        >
          Structure
        </text>
        <text x={nodes[4].x + 20} y={nodes[4].y - 30}>
          Issue tree
        </text>
        <text x={nodes[7].x + 20} y={layout.stops[5].y - 50}>
          BUS ×4
        </text>
        <text x={ring.x + ring.radius + 10} y={ring.y}>
          OUT
        </text>
      </g>
      <g data-part="ring" className="ap-ring">
        <circle
          cx={ring.x}
          cy={ring.y}
          r={ring.radius}
          className="ap-ring-draw"
          pathLength="1"
        />
        <circle
          cx={ring.x}
          cy={ring.y}
          r={ring.radius * 0.82}
          className="ap-ring-inner"
        />
        <circle
          cx={ring.x}
          cy={ring.y}
          r={ring.radius * 1.08}
          className="ap-ring-dashes"
        />
      </g>
      <g data-part="spark" className="ap-spark">
        <circle r="22" className="ap-spark-halo" />
        <circle r="4" className="ap-spark-core" />
        {[0, 1, 2, 3].map((i) => (
          <circle
            key={i}
            data-tail={i}
            r={2.5 - i * 0.4}
            className="ap-spark-core"
          />
        ))}
      </g>
    </svg>
  );
}
