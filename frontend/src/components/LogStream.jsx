import React, { useState, useEffect, useRef } from 'react';

const SEVERITY_COLORS = {
  CRITICAL: 'text-cyber-red',
  HIGH: 'text-cyber-amber',
  MEDIUM: 'text-cyber-purple',
  LOW: 'text-gray-400',
};

export default function LogStream({ wsData }) {
  const [logs, setLogs] = useState([]);
  const containerRef = useRef(null);

  useEffect(() => {
    if (wsData?.type === 'logs' && wsData?.data?.length) {
      setLogs((prev) => {
        const combined = [...wsData.data, ...prev];
        return combined.slice(0, 8);
      });
    }
  }, [wsData]);

  const formatTime = (ts) => {
    if (!ts) return '--:--:--';
    const d = new Date(ts);
    return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="bg-[#0d1220] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider mb-3">
        Live Log Stream
        <span className="ml-2 text-[10px] text-cyber-neon font-mono">● REAL-TIME</span>
      </h3>
      <div ref={containerRef} className="space-y-1 font-mono text-xs max-h-[200px] overflow-y-auto">
        {logs.length === 0 && (
          <div className="text-gray-600 py-4 text-center">Waiting for logs...</div>
        )}
        {logs.map((log, i) => (
          <div key={log.id || i} className="flex items-start gap-2 py-1 border-b border-gray-800/50 last:border-0">
            <span className="text-cyber-neon text-[10px] whitespace-nowrap flex-shrink-0">
              [{formatTime(log.timestamp)}]
            </span>
            <span className={`${SEVERITY_COLORS[log.severity] || 'text-gray-400'} flex-shrink-0 w-14 text-[10px] font-semibold`}>
              {log.severity}
            </span>
            <span className="text-gray-300 flex-1 truncate">{log.event_type || log.raw_message}</span>
            <span className="text-gray-600 text-[10px] flex-shrink-0">{log.source_ip}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
