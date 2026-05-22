import React from 'react';

const CARD_STYLE = {
  CRITICAL: { border: 'border-t-cyber-red', text: 'text-cyber-red' },
  HIGH: { border: 'border-t-cyber-amber', text: 'text-cyber-amber' },
  MEDIUM: { border: 'border-t-cyber-purple', text: 'text-cyber-purple' },
  DEFAULT: { border: 'border-t-cyber-neon', text: 'text-cyber-neon' },
};

export default function MetricCards() {
  const cards = [
    { label: 'Events / Min', value: '--', style: 'DEFAULT', suffix: '' },
    { label: 'Critical Alerts', value: '--', style: 'CRITICAL', suffix: '' },
    { label: 'AI Anomalies', value: '--', style: 'HIGH', suffix: '' },
    { label: 'MITRE Tactics', value: '--', style: 'MEDIUM', suffix: '' },
  ];

  return (
    <div className="grid grid-cols-4 gap-4 mb-6">
      {cards.map((card) => {
        const style = CARD_STYLE[card.style];
        return (
          <div
            key={card.label}
            className={`bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] border-t-2 ${style.border} p-4`}
          >
            <div className="text-[10px] uppercase tracking-wider text-gray-500 font-mono mb-1">
              {card.label}
            </div>
            <div className={`text-2xl font-heading font-bold ${style.text}`}>
              {card.value}
              {card.suffix && <span className="text-sm text-gray-500 ml-1">{card.suffix}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
