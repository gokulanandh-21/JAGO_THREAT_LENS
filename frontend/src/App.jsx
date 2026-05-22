import React, { useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import LoginPage from './pages/LoginPage';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import MetricCards from './components/MetricCards';
import EventChart from './components/EventChart';
import ThreatPieChart from './components/ThreatPieChart';
import LiveThreatFeed from './components/LiveThreatFeed';
import LogStream from './components/LogStream';
import ClaudeAnalysis from './components/ClaudeAnalysis';
import ArchitectureDiagram from './components/ArchitectureDiagram';
import ManualScan from './components/ManualScan';
import IpScanner from './components/IpScanner';
import LiveMonitor from './components/LiveMonitor';
import { useWebSocket } from './hooks/useWebSocket';

function Dashboard() {
  const [wsData, setWsData] = useState(null);
  const [activeTab, setActiveTab] = useState('Dashboard');

  const handleWsMessage = useCallback((data) => {
    setWsData(data);
  }, []);

  useWebSocket(handleWsMessage);

  const handleNavigate = (sectionId, tabLabel) => {
    setActiveTab(tabLabel);
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  return (
    <div className="min-h-screen bg-cyber-bg flex">
      <Sidebar activeTab={activeTab} onNavigate={handleNavigate} />
      <div className="flex-1 flex flex-col">
        <TopBar />
        <main className="flex-1 p-6 overflow-y-auto">
          <section id="section-dashboard">
            <MetricCards wsData={wsData} />
            <div className="grid grid-cols-2 gap-4 mb-6">
              <EventChart wsData={wsData} />
              <ThreatPieChart />
            </div>
          </section>
          <section id="section-threats">
            <h2 className="text-xs font-heading font-semibold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-800 pb-2">Live Threats</h2>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <LiveThreatFeed wsData={wsData} />
              <LogStream wsData={wsData} />
            </div>
          </section>
          <section id="section-logs" className="mb-6">
            <h2 className="text-xs font-heading font-semibold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-800 pb-2">Log Analysis</h2>
            <ManualScan />
          </section>
          <section id="section-network" className="mb-6">
            <h2 className="text-xs font-heading font-semibold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-800 pb-2">Network</h2>
            <IpScanner />
          </section>
          <section id="section-threat-hunt" className="mb-6">
            <h2 className="text-xs font-heading font-semibold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-800 pb-2">Threat Hunt</h2>
            <LiveMonitor wsData={wsData} />
          </section>
          <section id="section-ai-reports" className="mb-6">
            <h2 className="text-xs font-heading font-semibold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-800 pb-2">AI Reports</h2>
            <ClaudeAnalysis />
          </section>
          <section className="mb-6">
            <ArchitectureDiagram />
          </section>
          <footer className="text-center text-[10px] text-gray-700 font-mono py-4 border-t border-[rgba(0,245,196,0.15)]">
            JAGO THREAT LENS v1.0.0 — Built by{' '}
            <span className="text-cyber-neon">Gokul</span> | MCET Cyber Security
          </footer>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
