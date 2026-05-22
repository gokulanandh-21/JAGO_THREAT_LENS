import React, { useState } from 'react';
import axios from 'axios';

const API = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 30000 });

const SEV_COLORS = {
  CRITICAL: { text: 'text-cyber-red', bg: 'bg-cyber-red/10', border: 'border-cyber-red/30', dot: 'bg-cyber-red' },
  HIGH: { text: 'text-cyber-amber', bg: 'bg-cyber-amber/10', border: 'border-cyber-amber/30', dot: 'bg-cyber-amber' },
  MEDIUM: { text: 'text-cyber-purple', bg: 'bg-cyber-purple/10', border: 'border-cyber-purple/30', dot: 'bg-cyber-purple' },
  LOW: { text: 'text-gray-400', bg: 'bg-gray-800/50', border: 'border-gray-700/30', dot: 'bg-gray-500' },
};

export default function IpScanner() {
  const [target, setTarget] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleScan = async () => {
    if (!target.trim()) { setError('Enter an IP or domain'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await API.post('/scan/ip', { target: target.trim() });
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || 'Scan failed. Backend running?');
    }
    setLoading(false);
  };

  const severity = result ? SEV_COLORS[result.severity] || SEV_COLORS.LOW : null;

  return (
    <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <div className="flex items-center gap-2 mb-3">
        <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider">IP / Domain Scanner</h3>
        <span className="px-1.5 py-0.5 text-[9px] bg-cyber-blue/10 text-cyber-blue border border-cyber-blue/30 rounded font-mono">RECON</span>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleScan()}
          placeholder="Enter IP or domain... e.g. 45.33.32.156 or example.com"
          className="flex-1 h-9 bg-[#0a0e17] border border-[rgba(0,245,196,0.15)] rounded px-3 text-xs font-mono text-gray-300 placeholder-gray-600 outline-none focus:border-cyber-neon/40 transition-all"
        />
        <button
          onClick={handleScan}
          disabled={loading}
          className={`px-4 py-1 text-xs font-mono rounded border transition-all ${
            loading ? 'bg-gray-800 text-gray-500 border-gray-700 cursor-not-allowed' : 'bg-cyber-blue/10 text-cyber-blue border-cyber-blue/30 hover:bg-cyber-blue/20'
          }`}
        >{loading ? 'Scanning...' : 'Scan'}</button>
      </div>

      {error && <div className="text-cyber-red text-[10px] font-mono mb-2">{error}</div>}

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-cyber-neon text-sm font-heading font-bold">{result.hostname}</span>
              <span className="text-gray-500 text-xs ml-2 font-mono">({result.ip})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 text-[10px] font-mono rounded border ${severity.border} ${severity.bg} ${severity.text}`}>
                {result.severity}
              </span>
              <span className="text-xs font-mono text-gray-400">Risk: <span className="text-cyber-neon">{result.risk_score}</span></span>
            </div>
          </div>

          <div className="flex gap-1.5 text-[10px] font-mono flex-wrap">
            <span className="px-2 py-1 bg-cyber-neon/10 text-cyber-neon rounded border border-cyber-neon/20">
              Ports: {result.open_count}/{result.total_ports} open
            </span>
            <span className={`px-2 py-1 rounded border ${severity.bg} ${severity.border} ${severity.text}`}>
              {result.threat_intel.category}
            </span>
            <span className="px-2 py-1 bg-gray-800 text-gray-400 rounded border border-gray-700/50">
              {result.threat_intel.reputation.toUpperCase()}
            </span>
          </div>

          {result.open_ports.length > 0 && (
            <div>
              <div className="text-[10px] text-gray-500 font-mono mb-1">Open Ports</div>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {result.open_ports.map((p, i) => (
                  <div key={i} className="flex items-center gap-2 text-[10px] font-mono px-2 py-1 bg-[#0a0e17] rounded border border-gray-800/50">
                    <span className="text-cyber-neon w-12">{p.port}</span>
                    <span className="text-gray-300 w-16">{p.service}</span>
                    <span className="text-gray-600 flex-1 truncate">{p.version}</span>
                    <span className="text-cyber-amber">{p.cves.length > 0 ? `${p.cves.length} CVE` : ''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.vulnerabilities.length > 0 && (
            <div>
              <div className="text-[10px] text-cyber-red font-mono mb-1">Vulnerabilities ({result.vulnerabilities.length})</div>
              <div className="max-h-32 overflow-y-auto space-y-1">
                {result.vulnerabilities.map((cve, i) => (
                  <div key={i} className="flex items-center gap-2 text-[10px] font-mono px-2 py-1 bg-cyber-red/5 rounded border border-cyber-red/20">
                    <span className="text-cyber-red font-semibold">{cve.id}</span>
                    <span className="text-gray-400 flex-1 truncate">{cve.desc}</span>
                    <span className="text-cyber-amber">CVSS {cve.cvss}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border-l-2 border-cyber-neon pl-3 py-2 bg-[#0a0e17] rounded">
            <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap">{result.report}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
