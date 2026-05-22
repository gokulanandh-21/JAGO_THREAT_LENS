import React, { useState } from 'react';
import { scanLogs } from '../api/axios';

const SAMPLE_LOGS = `Failed password for root from 192.168.1.105 port 22 ssh2
port scan detected from 45.33.32.156: scanned ports 1-1024
SQLi blocking: 203.0.113.42 attempted UNION SELECT on /products?id=
REVERSE SHELL: 185.220.101.42 connected to external C2 on port 4444
ClamAV: Win.Trojan.Agent-2409 detected on 172.16.0.15
user gokul: TTY=tty1 executed sudo su from 10.0.0.88
LSASS process accessed by suspicious PID 4401 from 192.168.1.105
Suspicious DNS query to 51.75.144.201: unusual TLD detected
RDP brute force: 91.121.87.34 - 500 failed login attempts in 5 minutes
SMB enumeration attempt from 162.247.74.201: listing shares on ADMIN$`;

const SEVERITY_COLORS = {
  CRITICAL: { bg: 'bg-cyber-red/10', text: 'text-cyber-red', border: 'border-cyber-red/30' },
  HIGH: { bg: 'bg-cyber-amber/10', text: 'text-cyber-amber', border: 'border-cyber-amber/30' },
  MEDIUM: { bg: 'bg-cyber-purple/10', text: 'text-cyber-purple', border: 'border-cyber-purple/30' },
  LOW: { bg: 'bg-gray-800/50', text: 'text-gray-400', border: 'border-gray-700/30' },
};

export default function ManualScan() {
  const [rawLogs, setRawLogs] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const handleScan = async () => {
    if (!rawLogs.trim()) {
      setError('Paste some logs first!');
      return;
    }
    setLoading(true);
    setError('');
    setResults(null);

    const lines = rawLogs.trim().split('\n').filter(Boolean);
    const logs = lines.map((line) => ({
      raw_message: line.trim(),
      source_ip: line.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/)?.[0] || '0.0.0.0',
      event_type: 'Manual Input',
    }));

    try {
      const res = await scanLogs({ logs, deep_analysis: true });
      setResults(res.data);
    } catch (e) {
      setError('Scan failed. Is the backend running?');
    }
    setLoading(false);
  };

  const loadSample = () => setRawLogs(SAMPLE_LOGS);

  return (
    <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider">
            Manual Log Scan
          </h3>
          <span className="px-1.5 py-0.5 text-[9px] bg-cyber-neon/10 text-cyber-neon border border-cyber-neon/30 rounded font-mono">
            PASTE & SCAN
          </span>
        </div>
        <button
          onClick={loadSample}
          className="px-2 py-1 text-[10px] font-mono text-gray-500 border border-gray-700/50 rounded hover:text-gray-300 hover:border-gray-600 transition-all"
        >
          Load Sample
        </button>
      </div>

      <div className="flex gap-3 mb-3">
        <textarea
          value={rawLogs}
          onChange={(e) => setRawLogs(e.target.value)}
          placeholder="Paste your security logs here...&#10;One log entry per line.&#10;&#10;Example:&#10;Failed password for root from 192.168.1.105 port 22"
          className="flex-1 h-32 bg-[#0a0e17] border border-[rgba(0,245,196,0.15)] rounded p-3 text-xs font-mono text-gray-300 placeholder-gray-600 resize-none outline-none focus:border-cyber-neon/40 transition-all"
          spellCheck={false}
        />
        <button
          onClick={handleScan}
          disabled={loading}
          className={`px-5 py-2 text-xs font-mono rounded border transition-all self-end ${
            loading
              ? 'bg-gray-800 text-gray-500 border-gray-700 cursor-not-allowed'
              : 'bg-cyber-neon/10 text-cyber-neon border-cyber-neon/30 hover:bg-cyber-neon/20'
          }`}
        >
          {loading ? 'Scanning...' : 'Scan Logs'}
        </button>
      </div>

      {error && (
        <div className="text-cyber-red text-[10px] font-mono mb-2">{error}</div>
      )}

      {results && (
        <div className="space-y-3">
          <div className="flex gap-2 text-[10px] font-mono">
            <span className="px-2 py-1 bg-cyber-neon/10 text-cyber-neon rounded border border-cyber-neon/20">
              Logs: {results.total_logs}
            </span>
            <span className="px-2 py-1 bg-cyber-red/10 text-cyber-red rounded border border-cyber-red/20">
              Critical: {results.critical}
            </span>
            <span className="px-2 py-1 bg-cyber-amber/10 text-cyber-amber rounded border border-cyber-amber/20">
              High: {results.high}
            </span>
            <span className="px-2 py-1 bg-cyber-purple/10 text-cyber-purple rounded border border-cyber-purple/20">
              Medium: {results.medium}
            </span>
            <span className="px-2 py-1 bg-gray-800 text-gray-400 rounded border border-gray-700/50">
              Low: {results.low}
            </span>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1">
            {results.results?.map((r, i) => {
              const s = SEVERITY_COLORS[r.severity] || SEVERITY_COLORS.LOW;
              return (
                <div
                  key={i}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded border ${s.border} ${s.bg} text-xs font-mono`}
                >
                  <span className={`font-semibold ${s.text} w-14 text-[10px]`}>{r.severity}</span>
                  <span className="text-cyber-neon text-[10px] w-20 truncate">{r.source_ip}</span>
                  <span className="text-gray-300 flex-1 truncate">{r.raw_message}</span>
                  <span className="text-cyber-blue text-[10px] truncate max-w-[140px]">{r.threat_type}</span>
                  <span className="text-gray-600 text-[9px]">{r.mitre_tactic}</span>
                </div>
              );
            })}
          </div>

          {results.deep_report && (
            <div className="border-l-2 border-cyber-purple pl-3 py-2 bg-[#0a0e17] rounded max-h-48 overflow-y-auto">
              <div className="text-[10px] text-cyber-purple font-semibold mb-1 font-mono">Claude AI Report</div>
              <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap">{results.deep_report}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
