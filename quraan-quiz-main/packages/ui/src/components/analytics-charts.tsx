"use client";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const tooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  fontSize: 12,
};

const COLORS = [
  "oklch(0.55 0.16 190)",
  "hsl(221 83% 53%)",
  "hsl(142 71% 45%)",
  "hsl(38 92% 50%)",
  "hsl(0 72% 51%)",
  "hsl(270 67% 47%)",
  "hsl(185 84% 39%)",
  "hsl(330 81% 60%)",
];

type BarItem = { [key: string]: string | number | null };
type PieItem = { name: string; value: number };

const TICK = { fontSize: 11, fill: "hsl(var(--muted-foreground))" };

export function SimpleBarChart({
  data,
  xKey,
  valueKey,
  height = 260,
  color,
}: {
  data: BarItem[];
  xKey: string;
  valueKey: string;
  height?: number;
  color?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
        <XAxis dataKey={xKey} tick={TICK} tickLine={false} axisLine={false} interval={data.length > 14 ? Math.ceil(data.length / 6) - 1 : 0} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar
          dataKey={valueKey}
          fill={color ?? "oklch(0.55 0.16 190)"}
          radius={[4, 4, 0, 0]}
          maxBarSize={48}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SimpleLineChart({
  data,
  xKey,
  lines,
  height = 260,
}: {
  data: BarItem[];
  xKey: string;
  lines: { key: string; label: string; color?: string }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
        <XAxis dataKey={xKey} tick={TICK} tickLine={false} axisLine={false} interval={data.length > 10 ? Math.floor(data.length / 7) : 0} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} padding={{ top: 10, bottom: 10 }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            fontSize: 12,
          }}
        />
        {lines.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {lines.map((l, i) => (
          <Line
            key={l.key}
            type="monotone"
            dataKey={l.key}
            name={l.label}
            stroke={l.color ?? COLORS[i % COLORS.length]}
            strokeWidth={2}
            dot={{ r: 4, fill: l.color ?? COLORS[i % COLORS.length], strokeWidth: 0 }}
            activeDot={{ r: 6 }}
            connectNulls={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SimplePieChart({
  data,
  height = 260,
  innerRadius = 0,
}: {
  data: PieItem[];
  height?: number;
  innerRadius?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={height / 2 - 30}
          dataKey="value"
          nameKey="name"
        >
          {data.map((_, index) => (
            <Cell
              key={`cell-${index}`}
              fill={COLORS[index % COLORS.length]}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function MultiBarChart({
  data,
  xKey,
  bars,
  height = 260,
}: {
  data: BarItem[];
  xKey: string;
  bars: { key: string; label: string; color?: string }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
        <XAxis dataKey={xKey} tick={TICK} tickLine={false} axisLine={false} interval={data.length > 10 ? Math.floor(data.length / 7) : 0} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {bars.map((b, i) => (
          <Bar
            key={b.key}
            dataKey={b.key}
            name={b.label}
            fill={b.color ?? COLORS[i % COLORS.length]}
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/**
 * DualLineChart — two lines on independent Y-axes.
 * Use when the two series have very different scales (e.g. Count vs Percentage).
 * leftLine  → left Y-axis  (e.g. submission count: 0..N)
 * rightLine → right Y-axis (e.g. avg score %: 0..100)
 */
export function DualLineChart({
  data,
  xKey,
  leftLine,
  rightLine,
  rightDomain,
  height = 260,
}: {
  data: BarItem[];
  xKey: string;
  leftLine: { key: string; label: string; color?: string };
  rightLine: { key: string; label: string; color?: string };
  rightDomain?: [number, number];
  height?: number;
}) {
  const axisStyle = { fontSize: 11 };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 20, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
        <XAxis dataKey={xKey} tick={axisStyle} tickLine={false} />
        <YAxis
          yAxisId="left"
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          domain={rightDomain ?? [0, 100]}
          tickFormatter={(v: number) => `${v}%`}
        />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey={leftLine.key}
          name={leftLine.label}
          stroke={leftLine.color ?? COLORS[0]}
          strokeWidth={2}
          dot={{ r: 3, strokeWidth: 0 }}
          activeDot={{ r: 5 }}
          connectNulls={false}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey={rightLine.key}
          name={rightLine.label}
          stroke={rightLine.color ?? COLORS[1]}
          strokeWidth={2}
          strokeDasharray="4 2"
          dot={{ r: 3, strokeWidth: 0 }}
          activeDot={{ r: 5 }}
          connectNulls={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
