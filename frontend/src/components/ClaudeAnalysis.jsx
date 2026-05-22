import React, { useState } from 'react';
import { triggerAnalysis } from '../api/axios';

export default function ClaudeAnalysis() {
  const [report, setReport] = useState('No analysis has been run yet.');
  const [triggering, setTriggering] = useState(false);

  const handleTrigger = async () => {
    setTriggering(true);
    try {
      const res = await triggerAnalysis();
      if (res.data?.report) {
        setReport(res.data.report);
      }
    } catch (e) {
      setReport('Analysis failed. Please check backend connection.');
    }
    setTriggering(false);
  };

  const renderReport = (text) => {
    if (!text || text === 'No analysis has been run yet.') {
      return <p className="text-gray-500 text-xs font-mono">{text}</p>;
    }

    const lines = text.split('\n');
    return lines.map((line, i) => {
      if (line.startsWith('## ')) {
        return (
          <h4 key={i} className="text-cyber-neon text-sm font-heading font-semibold mt-4 mb-2">
            {line.replace('## ', '')}
          </h4>
        );
      }
      if (line.startsWith('### ')) {
        return (
          <h5 key={i} className="text-gray-300 text-xs font-semibold mt-3 mb-1">
            {line.replace('### ', '')}
          </h5>
        );
      }
      if (line.startsWith('- ')) {
        return (
          <li key={i} className="text-gray-400 text-xs ml-4 list-disc">
            {line.replace('- ', '')}
          </li>
        );
      }
      if (line.startsWith('| ')) {
        if (i === 0 || lines[i - 1].startsWith('| ---')) return null;
        const cells = line.split('|').filter(Boolean);
        return (
          <div key={i} className="flex gap-4 text-[10px] text-gray-400 py-0.5 border-b border-gray-800/30">
            {cells.map((cell, ci) => (
              <span key={ci} className="flex-1">{cell.trim()}</span>
            ))}
          </div>
        );
      }
      if (line.trim() === '') return <div key={i} className="h-2" />;
      return (
        <p key={i} className="text-gray-400 text-xs">
          {line}
        </p>
      );
    });
  };

  return (
    <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider">
            Claude AI Threat Analysis
          </h3>
          <span className="px-1.5 py-0.5 text-[9px] bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30 rounded font-mono">
            DEEP ANALYSIS
          </span>
        </div>
        <button
          onClick={handleTrigger}
          disabled={triggering}
          className={`px-3 py-1 text-[10px] font-mono rounded border transition-all ${
            triggering
              ? 'bg-gray-800 text-gray-500 border-gray-700 cursor-not-allowed'
              : 'bg-cyber-purple/10 text-cyber-purple border-cyber-purple/30 hover:bg-cyber-purple/20'
          }`}
        >
          {triggering ? 'Analyzing...' : 'Trigger Analysis'}
        </button>
      </div>

      <div
        className="border-l-2 border-cyber-purple pl-3 py-2 max-h-[400px] overflow-y-auto text-xs"
        style={{ backgroundColor: 'rgba(167,139,250,0.02)' }}
      >
        {renderReport(report)}
      </div>
    </div>
  );
}
