import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { getAlerts } from '../api/axios';

const COLORS = ['#ff4d6d', '#ffb347', '#a78bfa', '#00f5c4', '#00c3ff', '#6ee7b7'];
const RADIAN = Math.PI / 180;

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  const radius = outerRadius + 20;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="#9ca3af" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize={10} fontFamily="JetBrains Mono">
      {(percent * 100).toFixed(0)}%
    </text>
  );
};

const CustomLegend = ({ payload }) => (
  <div className="flex flex-wrap justify-center gap-3 mt-3">
    {payload.map((entry, index) => (
      <div key={index} className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }}></span>
        <span className="text-[10px] font-mono text-gray-400">{entry.value}</span>
      </div>
    ))}
  </div>
);

export default function ThreatPieChart() {
  const [data, setData] = useState([]);

  if (data.length === 0) {
    return (
      <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
        <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider mb-4">
          Threat Categories
        </h3>
        <div className="flex items-center justify-center h-[250px] text-gray-600 text-xs font-mono">
          No threat data yet
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#111827] rounded-lg border border-[rgba(0,245,196,0.15)] p-4">
      <h3 className="text-xs font-heading font-semibold text-gray-300 uppercase tracking-wider mb-4">
        Threat Categories
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={renderCustomizedLabel}
            outerRadius={80}
            innerRadius={40}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Legend content={<CustomLegend />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
