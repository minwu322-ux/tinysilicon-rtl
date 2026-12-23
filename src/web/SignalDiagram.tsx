import { type ReactElement, useId } from 'react';
import type { IpCore } from '../catalog';

interface SignalDiagramProps {
  readonly core: IpCore;
}

export function SignalDiagram({ core }: SignalDiagramProps): ReactElement {
  const titleId = useId();
  const midX = 330;
  const leftX = 34;
  const rightX = 626;
  const rows = Math.max(core.ports.length, 2);
  const height = 76 + rows * 42;
  return (
    <svg
      className="h-auto w-full"
      viewBox={`0 0 660 ${height}`}
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>{core.title} signal flow diagram</title>
      <defs>
        <pattern id="signal-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path
            d="M 20 0 L 0 0 0 20"
            fill="none"
            stroke="var(--border)"
            strokeWidth="0.6"
            opacity="0.55"
          />
        </pattern>
        <marker id="signal-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--accent)" />
        </marker>
      </defs>
      <rect width="660" height={height} rx="14" fill="url(#signal-grid)" />
      <rect
        x={midX - 104}
        y="28"
        width="208"
        height={height - 56}
        rx="12"
        fill="var(--surface-2)"
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      <text x={midX} y="53" fill="var(--text)" textAnchor="middle" fontSize="13" fontWeight="700">
        {core.title}
      </text>
      <text x={midX} y="71" fill="var(--muted)" textAnchor="middle" fontSize="10">
        parameterized datapath
      </text>
      {core.ports.map((port, index) => {
        const y = 102 + index * 42;
        const left = index % 2 === 0;
        const color = left ? '#22c55e' : '#f59e0b';
        const startX = left ? leftX : rightX;
        const endX = left ? midX - 104 : midX + 104;
        return (
          <g key={port}>
            <line
              x1={startX}
              y1={y}
              x2={endX}
              y2={y}
              stroke={color}
              strokeWidth="2"
              markerEnd={left ? 'url(#signal-arrow)' : undefined}
            />
            {!left && <circle cx={endX} cy={y} r="3.5" fill={color} />}
            <rect
              x={left ? 18 : 500}
              y={y - 14}
              width="142"
              height="28"
              rx="7"
              fill="var(--surface)"
              stroke="var(--border)"
            />
            <text
              x={left ? 89 : 571}
              y={y + 4}
              fill="var(--text)"
              textAnchor="middle"
              fontSize="10"
              className="mono"
            >
              {port}
            </text>
          </g>
        );
      })}
      <circle cx={midX - 104} cy={height / 2} r="4" fill="#22d3ee" />
      <circle cx={midX + 104} cy={height / 2} r="4" fill="#fb7185" />
    </svg>
  );
}
