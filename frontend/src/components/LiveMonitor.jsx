import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 30000 });

const SEV_COLORS = {
  CRITICAL: 'text-cyber-red border-cyber-red/30 bg-cyber-red/10',
  HIGH: 'text-cyber-amber border-cyber-amber/30 bg-cyber-amber/10',
  MEDIUM: 'text-cyber-purple border-cyber-purple/30 bg-cyber-purple/10',
  LOW: 'text-gray-400 border-gray-700/30 bg-gray-800/50',
};

export default function LiveMonitor({ wsData }) {
  const [monitorIp, setMonitorIp] = useState('');
  const [watching, setWatching] = useState('');
  const [events, setEvents] = useState([]);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({ total: 0, critical: 0, high: 0, medium: 0 });
  const [monitoring, setMonitoring] = useState(false);

  useEffect(() => {
    if (!watching) return;
    API.get(`/scan/history/${watching}`)
      .then((res) => setHistory(res.data || []))
      .catch(() => {});
  }, [watching]);

  useEffect(() => {
    if (!watching || !wsData) return;
    if (wsData.type === 'logs' && wsData.data) {
      const filtered = wsData.data.filter((l) => l.source_ip === watching);
      if (filtered.length > 0) {
        setEvents((prev) => [...filtered, ...prev].slice(0, 50));
        setStats((s) => ({
          total: s.total + filtered.length,
          critical: s.critical + filtered.filter((l) => l.severity === 'CRITICAL').length,
          high: s.high + filtered.filter((l) => l.severity === 'HIGH').length,
          medium: s.medium + filtered.filter((l) => l.severity === 'MEDIUM').length,
        }));
      }
    }
  }, [wsData, watching]);

  const handleWatch = async () => {
    const ip = monitorIp.trim();
    if (!ip) return;
    setWatching(ip);
    setEvents([]);
    setStats({ total: 0, critical: 0, high: 0, medium: 0 });
    try {
      await API.post('/monitor/start', { target_ip: ip });
      setMonitoring(true);
    } catch (e) {
      console.error('Failed to start monitor:', e);
    }
  };

  const handleStop = async () => {
    try {
      await API.post('/monitor/stop');
    } catch (e) {}
    setMonitoring(false);
    setWatching('');
    setEvents([]);
    setStats({ total: 0, critical: 0, high: 0, medium: 0 });
  };

  const formatTime = (ts) => {
    if (!ts) return '--:--:--';
    const d = new Date(ts);
    return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <div className="flex items-center gap-2 mb-3">
        <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider">Live IP Monitor</h3>
        <span className="px-1.5 py-0.5 text-[9px] bg-cyber-red/10 text-cyber-red border border-cyber-red/30 rounded font-mono">REAL-TIME</span>
        {monitoring && <span className="flex items-center gap-1 text-[9px] text-cyber-green"><span className="w-1.5 h-1.5 rounded-full bg-cyber-green animate-ping"></span>STREAMING</span>}
      </div>

      <div className="flex gap-2 mb-3">
        <input
          value={monitorIp}
          onChange={(e) => setMonitorIp(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !monitoring && handleWatch()}
          placeholder="Enter IP to monitor... e.g. 45.33.32.156"
          disabled={monitoring}
          className="flex-1 h-9 bg-[#0a0e17] border border-[rgba(0,245,196,0.15)] rounded px-3 text-xs font-mono text-gray-300 placeholder-gray-600 outline-none focus:border-cyber-neon/40 transition-all disabled:opacity-50"
        />
        {!monitoring ? (
          <button
            onClick={handleWatch}
            className="px-4 py-1 text-xs font-mono rounded border border-cyber-red/30 bg-cyber-red/10 text-cyber-red hover:bg-cyber-red/20 transition-all"
          >Watch</button>
        ) : (
          <button
            onClick={handleStop}
            className="px-4 py-1 text-xs font-mono rounded border border-gray-600 bg-gray-800 text-gray-400 hover:bg-gray-700 transition-all"
          >Stop</button>
        )}
      </div>

      {watching && (
        <>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-cyber-neon text-sm font-heading font-bold">{watching}</span>
            <span className="text-[10px] text-gray-500 font-mono">Events: {stats.total}</span>
            {stats.critical > 0 && <span className="px-1.5 py-0.5 text-[9px] bg-cyber-red/20 text-cyber-red rounded-full font-mono">{stats.critical} critical</span>}
            {stats.high > 0 && <span className="px-1.5 py-0.5 text-[9px] bg-cyber-amber/20 text-cyber-amber rounded-full font-mono">{stats.high} high</span>}
          </div>

          {history.length > 0 && (
            <div className="mb-2">
              <div className="text-[9px] text-gray-600 font-mono mb-1">Past Events ({history.length})</div>
              <div className="max-h-24 overflow-y-auto space-y-0.5">
                {history.slice(0, 10).map((h, i) => (
                  <div key={i} className={`text-[9px] font-mono px-2 py-0.5 rounded border ${SEV_COLORS[h.severity] || SEV_COLORS.LOW}`}>
                    <span className="text-[8px] text-gray-500 mr-2">[{formatTime(h.timestamp)}]</span>
                    <span className="font-semibold mr-2">{h.severity}</span>
                    <span className="text-gray-400">{h.event_type}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="max-h-32 overflow-y-auto space-y-0.5">
            {events.length === 0 && (
              <div className="text-center py-4 text-gray-600 text-[10px] font-mono">Waiting for events...</div>
            )}
            {events.map((e, i) => (
              <div key={i} className={`text-[10px] font-mono px-2 py-1 rounded border ${SEV_COLORS[e.severity] || SEV_COLORS.LOW}`}>
                <span className="text-cyber-neon text-[8px] mr-1.5">[{formatTime(e.timestamp)}]</span>
                <span className="font-semibold text-[9px] mr-1">{e.severity}</span>
                <span className="text-gray-300">{e.threat_type || e.event_type}</span>
                <span className="text-gray-600 ml-1">{e.mitre_tactic}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
