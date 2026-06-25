"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface Point {
  index: number;
  accuracy: number;
  baseline: number;
  memoriesUsed: number;
}

// Isolated recharts renderer. Loaded with ssr:false by AccuracyGraph so the
// chart library never runs during server prerender.
export default function AccuracyChart({ series }: { series: Point[] }) {
  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" />
          <XAxis
            dataKey="index"
            stroke="rgba(255,255,255,0.4)"
            tick={{ fontSize: 11 }}
          />
          <YAxis stroke="rgba(255,255,255,0.4)" tick={{ fontSize: 11 }} domain={[0, 100]} />
          <Tooltip
            contentStyle={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 12,
              fontSize: 12,
            }}
          />
          <Line
            type="monotone"
            dataKey="accuracy"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ r: 3 }}
            name="With memory"
          />
          <Line
            type="monotone"
            dataKey="baseline"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
            name="Baseline (no memory)"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
