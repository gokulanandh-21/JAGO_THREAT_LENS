import React, { useState, useEffect } from 'react';

export default function TopBar() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (d) => {
    return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatDate = (d) => {
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  };

  return (
    <header className="h-14 border-b border-[rgba(0,245,196,0.15)] bg-[#0d1220] flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <span className="text-2xl">🛡️</span>
        <h1 className="text-lg font-heading font-bold text-cyber-neon tracking-wider">
          JAGO<span className="text-gray-400 font-mono text-sm ml-1">THREAT LENS</span>
        </h1>
        <span className="ml-3 px-2 py-0.5 text-[10px] font-mono bg-cyber-neon/10 text-cyber-neon border border-cyber-neon/30 rounded">
          v1.0.0
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyber-green opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyber-green"></span>
          </span>
          <span className="text-xs text-gray-400">LIVE</span>
        </div>

        <div className="px-2 py-0.5 text-[10px] font-mono bg-cyber-blue/10 text-cyber-blue border border-cyber-blue/30 rounded">
          AI ENGINE ACTIVE
        </div>

        <div className="text-right">
          <div className="text-xs font-mono text-cyber-neon">{formatTime(time)}</div>
          <div className="text-[10px] text-gray-500">{formatDate(time)}</div>
        </div>
      </div>
    </header>
  );
}
