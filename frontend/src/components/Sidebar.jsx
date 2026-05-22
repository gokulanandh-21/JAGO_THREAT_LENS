import React from 'react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Dashboard', icon: '📊', id: 'section-dashboard' },
  { label: 'Threats', icon: '⚠️', id: 'section-threats' },
  { label: 'Log Analysis', icon: '📝', id: 'section-logs' },
  { label: 'Network', icon: '🌐', id: 'section-network' },
  { label: 'Threat Hunt', icon: '🔍', id: 'section-threat-hunt' },
  { label: 'AI Reports', icon: '🤖', id: 'section-ai-reports' },
];

const INTEGRATIONS = [
  { label: 'NVD / CVE', icon: '📦', color: 'text-cyber-blue' },
  { label: 'MITRE ATT&CK', icon: '⚔️', color: 'text-cyber-amber' },
  { label: 'Groq AI', icon: '⚡', color: 'text-cyber-neon' },
  { label: 'Claude AI', icon: '🧠', color: 'text-cyber-purple' },
];

export default function Sidebar({ activeTab, onNavigate }) {
  const { user, logout } = useAuth();

  return (
    <aside className="w-56 h-screen bg-[#0d1220] border-r border-[rgba(0,245,196,0.15)] flex flex-col">
      <div className="flex-1 py-4">
        <div className="px-4 mb-4">
          <div className="text-xs font-heading font-bold text-cyber-neon tracking-wider">JAGO THREAT LENS</div>
          <div className="text-[9px] text-gray-600 font-mono">SIEM Dashboard</div>
        </div>

        <nav className="space-y-0.5 px-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.label;
            return (
              <button
                key={item.label}
                onClick={() => onNavigate(item.id, item.label)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded text-xs transition-all ${
                  isActive
                    ? 'bg-cyber-neon/10 text-cyber-neon border-l-2 border-cyber-neon'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-white/5 border-l-2 border-transparent'
                }`}
              >
                <span className="text-sm">{item.icon}</span>
                <span className="font-mono">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-8 px-4">
          <h3 className="text-[10px] uppercase tracking-widest text-gray-600 font-heading font-semibold mb-3">
            Integrations
          </h3>
          <div className="space-y-2">
            {INTEGRATIONS.map((int) => (
              <div key={int.label} className="flex items-center gap-2 text-xs text-gray-500">
                <span className={`${int.color}`}>{int.icon}</span>
                <span>{int.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-[rgba(0,245,196,0.15)]">
        {user && (
          <div className="mb-3 pb-3 border-b border-[rgba(0,245,196,0.08)]">
            <div className="text-xs text-gray-300 font-mono">{user.username}</div>
            <div className="text-[9px] text-gray-600 font-mono">
              {user.role} • {user.email}
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="w-full text-[10px] text-gray-600 hover:text-red-400 font-mono transition text-left"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
