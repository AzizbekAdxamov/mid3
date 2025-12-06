import React from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';

interface Props {
  data: { week: string; revenue: number; orders?: number }[];
}

export default function WeeklyChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ left: 12, right: 12 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="week" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip formatter={(value: any) => `$${value}`} />
        <Line type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={3} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
