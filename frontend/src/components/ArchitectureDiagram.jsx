import React from 'react';

const NODES = [
  { id: 'sources', label: 'Data Sources', icon: '📡', x: 0 },
  { id: 'ingestion', label: 'Log Ingestion', icon: '📥', x: 1 },
  { id: 'groq', label: 'Groq AI', icon: '⚡', x: 2 },
  { id: 'claude', label: 'Claude AI', icon: '🧠', x: 3 },
  { id: 'api', label: 'FastAPI', icon: '⚙️', x: 4 },
  { id: 'ui', label: 'React UI', icon: '🖥️', x: 5 },
  { id: 'railway', label: 'Railway', icon: '☁️', x: 6 },
];

const CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6],
];

const SUBNODES = {
  sources: ['Auth Logs', 'Syslog', 'Nginx', 'Network'],
  ingestion: ['Parse & Normalize', 'SQLite Storage', 'WebSocket Broadcast'],
  groq: ['Real-time Detection', 'Severity Classification', 'MITRE Mapping'],
  claude: ['Deep Analysis', 'IOC Extraction', 'Actionable Report'],
  api: ['REST Endpoints', 'CVE Lookup', 'Stats Aggregation'],
  ui: ['Dashboard', 'Live Feed', 'Charts', 'Reports'],
  railway: ['Public URL', 'Auto Deploy', '24/7 Uptime'],
};

export default function ArchitectureDiagram() {
  const nodeWidth = 110;
  const nodeHeight = 70;
  const gapX = 30;
  const startX = 20;
  const startY = 60;

  return (
    <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider mb-4">
        System Architecture
      </h3>
      <div className="overflow-x-auto pb-2">
        <svg width={NODES.length * (nodeWidth + gapX) + 40} height="220" className="min-w-full">
          <defs>
            <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="rgba(0,245,196,0.4)" />
            </marker>
          </defs>

          {CONNECTIONS.map(([from, to]) => {
            const x1 = startX + from * (nodeWidth + gapX) + nodeWidth;
            const y1 = startY + nodeHeight / 2;
            const x2 = startX + to * (nodeWidth + gapX);
            const y2 = startY + nodeHeight / 2;
            return (
              <line
                key={`conn-${from}-${to}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(0,245,196,0.3)"
                strokeWidth="1.5"
                markerEnd="url(#arrowhead)"
                strokeDasharray="4 2"
              />
            );
          })}

          {NODES.map((node, i) => {
            const x = startX + i * (nodeWidth + gapX);
            const y = startY;
            const isActive = node.id === 'groq' || node.id === 'claude' || node.id === 'api';
            return (
              <g key={node.id}>
                <rect
                  x={x}
                  y={y}
                  width={nodeWidth}
                  height={nodeHeight}
                  rx="6"
                  fill={isActive ? 'rgba(0,245,196,0.08)' : 'rgba(255,255,255,0.03)'}
                  stroke={isActive ? 'rgba(0,245,196,0.4)' : 'rgba(255,255,255,0.1)'}
                  strokeWidth="1"
                />
                <text x={x + nodeWidth / 2} y={y + 28} textAnchor="middle" fontSize="16">
                  {node.icon}
                </text>
                <text
                  x={x + nodeWidth / 2}
                  y={y + 52}
                  textAnchor="middle"
                  fill="#9ca3af"
                  fontSize="9"
                  fontFamily="JetBrains Mono"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-7 gap-1 mt-2">
        {NODES.map((node) => (
          <div key={node.id} className="text-center">
            <div className="text-[9px] font-mono text-gray-500 mb-1">{node.icon} {node.label}</div>
            <div className="space-y-0.5">
              {SUBNODES[node.id].map((sub) => (
                <div key={sub} className="text-[8px] text-gray-600 truncate">
                  {sub}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
