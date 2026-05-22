import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function EventChart({ wsData }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    if (wsData?.type === 'logs' && wsData?.data?.length) {
      setData((prev) => {
        const newData = [...prev];
        const now = new Date();
        const timeLabel = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const incoming = wsData.data;
        const newPoint = {
          time: timeLabel,
          events: incoming.length,
          threats: incoming.filter((d) => d.severity === 'CRITICAL' || d.severity === 'HIGH').length,
        };
        newData.push(newPoint);
        if (newData.length > 30) newData.shift();
        return newData;
      });
    }
  }, [wsData]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#111827] border border-cyber-neon/30 rounded p-2 text-xs font-mono">
          <p className="text-gray-400 mb-1">{label}</p>
          {payload.map((p, i) => (
            <p key={i} style={{ color: p.color }}>
              {p.name}: {p.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider">
          Event Volume (12h)
        </h3>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-[10px] text-cyber-neon">
            <span className="w-2 h-2 rounded-full bg-cyber-neon"></span>
            Events
          </span>
          <span className="flex items-center gap-1 text-[10px] text-cyber-red">
            <span className="w-2 h-2 rounded-full bg-cyber-red"></span>
            Threats
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="eventsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00f5c4" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#00f5c4" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="threatsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ff4d6d" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#ff4d6d" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,245,196,0.05)" />
          <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="events"
            stroke="#00f5c4"
            strokeWidth={2}
            fill="url(#eventsFill)"
            dot={false}
            activeDot={{ r: 4, fill: '#00f5c4' }}
          />
          <Area
            type="monotone"
            dataKey="threats"
            stroke="#ff4d6d"
            strokeWidth={2}
            fill="url(#threatsFill)"
            dot={false}
            activeDot={{ r: 4, fill: '#ff4d6d' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
