"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const GOLD = "#d4b38a";
const PALETTE = ["#d4b38a", "#8b6b4a", "#e8c9a0", "#a67b5b", "#f0dcc0", "#6b4f35"];

function ChartCard({ title, subtitle, action, children, height = 260 }) {
  return (
    <div className="animate-item rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-md p-4 lg:p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-white text-sm font-sans">{title}</p>
          {subtitle && <p className="text-[11px] text-zinc-500 font-sans mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div style={{ width: "100%", height }}>{children}</div>
    </div>
  );
}

const tooltipStyle = {
  contentStyle: {
    background: "#18181b",
    border: "1px solid rgba(212,179,138,0.3)",
    borderRadius: "0.75rem",
    fontSize: "12px",
  },
  labelStyle: { color: "#d4b38a" },
  itemStyle: { color: "#e4e4e7" },
};

export function RevenueAreaChart({ title, subtitle, data, xKey, yKey, yLabel = "Revenue", action }) {
  return (
    <ChartCard title={title} subtitle={subtitle} action={action}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={GOLD} stopOpacity={0.5} />
              <stop offset="95%" stopColor={GOLD} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey={xKey} tick={{ fill: "#71717a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#71717a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip {...tooltipStyle} formatter={(v) => [v, yLabel]} />
          <Area type="monotone" dataKey={yKey} stroke={GOLD} strokeWidth={2} fill="url(#goldFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function SimpleBarChart({ title, subtitle, data, xKey, yKey, yLabel = "Count", action, color = GOLD }) {
  return (
    <ChartCard title={title} subtitle={subtitle} action={action}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey={xKey} tick={{ fill: "#71717a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#71717a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip {...tooltipStyle} formatter={(v) => [v, yLabel]} />
          <Bar dataKey={yKey} fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function MultiBarChart({ title, subtitle, data, xKey, bars, action }) {
  return (
    <ChartCard title={title} subtitle={subtitle} action={action}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey={xKey} tick={{ fill: "#71717a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#71717a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip {...tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: "11px", color: "#a1a1aa" }} />
          {bars.map((b, i) => (
            <Bar key={b.key} dataKey={b.key} name={b.label} fill={PALETTE[i % PALETTE.length]} radius={[6, 6, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function DonutChart({ title, subtitle, data, nameKey, valueKey, action }) {
  const total = data.reduce((sum, d) => sum + (d[valueKey] || 0), 0);
  return (
    <ChartCard title={title} subtitle={subtitle} action={action}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey={valueKey}
            nameKey={nameKey}
            innerRadius="55%"
            outerRadius="80%"
            paddingAngle={2}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} stroke="#0c0c0c" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip
            {...tooltipStyle}
            formatter={(v, n) => [`${v} (${total ? ((v / total) * 100).toFixed(0) : 0}%)`, n]}
          />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            wrapperStyle={{ fontSize: "11px", color: "#a1a1aa" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export { ChartCard };
