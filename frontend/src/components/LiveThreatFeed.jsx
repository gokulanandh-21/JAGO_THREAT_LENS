import React, { useState, useEffect } from 'react';
import { acknowledgeAlert } from '../api/axios';

const SEVERITY_STYLES = {
  CRITICAL: { bg: 'bg-cyber-red/10', text: 'text-cyber-red', border: 'border-cyber-red/30', dot: 'bg-cyber-red' },
  HIGH: { bg: 'bg-cyber-amber/10', text: 'text-cyber-amber', border: 'border-cyber-amber/30', dot: 'bg-cyber-amber' },
  MEDIUM: { bg: 'bg-cyber-purple/10', text: 'text-cyber-purple', border: 'border-cyber-purple/30', dot: 'bg-cyber-purple' },
  LOW: { bg: 'bg-gray-800/50', text: 'text-gray-400', border: 'border-gray-700/30', dot: 'bg-gray-500' },
};

export default function LiveThreatFeed({ wsData }) {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (wsData?.type === 'logs' && wsData?.data?.length) {
      const newAlerts = wsData.data
        .filter((d) => d.severity === 'CRITICAL' || d.severity === 'HIGH' || d.severity === 'MEDIUM')
        .map((d) => ({
          id: d.id,
          severity: d.severity,
          threat_type: d.threat_type,
          source_ip: d.source_ip,
          created_at: d.timestamp,
        }));
      if (newAlerts.length > 0) {
        setAlerts((prev) => [...newAlerts, ...prev].slice(0, 20));
      }
    }
  }, [wsData]);

  const handleAck = async (id) => {
    try {
      await acknowledgeAlert(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch (e) {}
  };

  const formatTime = (ts) => {
    if (!ts) return '--:--:--';
    const d = new Date(ts);
    return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider">
            Live Threat Feed
          </h3>
          <span className="px-1.5 py-0.5 text-[9px] bg-cyber-neon/10 text-cyber-neon border border-cyber-neon/30 rounded font-mono">
            GROQ AI CLASSIFIED
          </span>
        </div>
        <span className="text-[10px] text-gray-500 font-mono">{alerts.length} active</span>
      </div>

      <div className="space-y-1.5 max-h-[320px] overflow-y-auto">
        {alerts.length === 0 && (
          <div className="text-center py-8 text-gray-600 text-xs font-mono">
            No active threats detected
          </div>
        )}
        {alerts.map((alert) => {
          const style = SEVERITY_STYLES[alert.severity] || SEVERITY_STYLES.LOW;
          return (
            <div
              key={alert.id}
              className={`flex items-center gap-2 px-3 py-2 rounded border ${style.border} ${style.bg} text-xs font-mono`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${style.dot} flex-shrink-0`}></span>
              <span className={`font-semibold ${style.text} w-14 flex-shrink-0 text-[10px]`}>
                {alert.severity}
              </span>
              <span className="text-gray-200 flex-1 truncate">{alert.threat_type}</span>
              <span className="text-gray-500 w-12 text-right truncate text-[10px]">{alert.source_ip}</span>
              <span className="text-gray-600 w-16 text-right text-[10px]">{formatTime(alert.created_at)}</span>
              <button
                onClick={() => handleAck(alert.id)}
                className="ml-1 px-1.5 py-0.5 text-[9px] text-gray-500 hover:text-cyber-neon hover:bg-cyber-neon/10 rounded transition-all"
                title="Acknowledge"
              >
                ✓
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
