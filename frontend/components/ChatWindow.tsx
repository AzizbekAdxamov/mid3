'use client';

import React, { useMemo, useState } from 'react';
import axios from 'axios';
import MessageBubble from './MessageBubble';
import DataTable from './DataTable';
import StatsCard from './StatsCard';
import { ChartConfig, ChatMessage } from '../types';
import MonthlyTrendChart from './charts/MonthlyTrendChart';
import WeeklyChart from './charts/WeeklyChart';
import CategoryChart from './charts/CategoryChart';
import TopProductsChart from './charts/TopProductsChart';
import TopCustomersChart from './charts/TopCustomersChart';

interface AgentPayload {
  messages: ChatMessage[];
  data?: any;
  stats?: any;
  ticket?: any;
  chartConfig?: ChartConfig | null;
}

const chartRenderers: Record<string, (data: any[]) => React.ReactNode> = {
  'line:month:revenue': (data) => <MonthlyTrendChart data={data} />, 
  'line:week:revenue': (data) => <WeeklyChart data={data} />, 
  'bar:category:total': (data) => <CategoryChart data={data} />, 
  'bar:name:revenue': (data) => <TopProductsChart data={data} />, 
  'bar:customerName:totalRevenue': (data) => <TopCustomersChart data={data} />, 
};

function renderChart(chartConfig: ChartConfig | null | undefined, data: any[] | undefined) {
  if (!chartConfig || !data) return null;
  const key = `${chartConfig.type}:${chartConfig.xKey}:${chartConfig.yKey}`;
  const renderer = chartRenderers[key];
  if (!renderer) return null;
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">{chartConfig.title}</h3>
        {chartConfig.description && <span className="text-xs text-gray-500">{chartConfig.description}</span>}
      </div>
      {renderer(data)}
    </div>
  );
}

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [data, setData] = useState<any[] | null>(null);
  const [stats, setStats] = useState<any | null>(null);
  const [ticket, setTicket] = useState<any | null>(null);
  const [chartConfig, setChartConfig] = useState<ChartConfig | null>(null);
  const [pendingChartConfig, setPendingChartConfig] = useState<ChartConfig | null>(null);
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMsg: ChatMessage = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await axios.post<AgentPayload>('http://localhost:4000/api/agent', { message: input });
      const payload = res.data;
      const assistantMessages = payload.messages || [];
      setMessages((prev) => [...prev, ...assistantMessages]);
      setData(payload.data || null);
      setStats(payload.stats || null);
      setTicket(payload.ticket || null);

      // Chart handling
      if (assistantMessages.some((m) => m.content.includes("Diagramma ko‘rsatib beraymi"))) {
        setPendingChartConfig(payload.chartConfig || null);
        setChartConfig(null);
      } else if (assistantMessages.some((m) => m.content.includes('Mana diagramma'))) {
        setChartConfig(payload.chartConfig || null);
        setPendingChartConfig(null);
      } else if (assistantMessages.some((m) => m.content.includes('Mayli, faqat jadval'))) {
        setChartConfig(null);
        setPendingChartConfig(null);
      } else {
        setChartConfig(payload.chartConfig || null);
      }
    } catch (error) {
      const errMsg: ChatMessage = { role: 'assistant', content: 'Xatolik yuz berdi. Serverga ulanib bo‘lmadi.' };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setInput('');
      setLoading(false);
    }
  };

  const statsList = useMemo(() => {
    if (!stats) return [];
    const entries: { label: string; value: string | number }[] = [];
    if (stats.totalUsers !== undefined) entries.push({ label: 'Foydalanuvchilar', value: stats.totalUsers });
    if (stats.totalProducts !== undefined) entries.push({ label: 'Mahsulotlar', value: stats.totalProducts });
    if (stats.totalOrders !== undefined) entries.push({ label: 'Buyurtmalar', value: stats.totalOrders });
    if (stats.totalRevenue !== undefined) entries.push({ label: 'Jami daromad', value: `$${stats.totalRevenue}` });
    return entries;
  }, [stats]);

  return (
    <div className="space-y-4">
      <div className="border rounded-xl bg-white p-4 h-[520px] overflow-y-auto space-y-3">
        {messages.length === 0 && <div className="text-gray-500 text-sm">Salom! Savolingizni yozing.</div>}
        {messages.map((msg, idx) => (
          <MessageBubble key={idx} role={msg.role} content={msg.content} />
        ))}
      </div>

      <div className="flex gap-2">
        <input
          className="input"
          placeholder="Savolingizni yozing..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !loading) sendMessage();
          }}
          disabled={loading}
        />
        <button className="btn" onClick={sendMessage} disabled={loading}>
          {loading ? 'Yuborilmoqda...' : 'Yuborish'}
        </button>
      </div>

      {statsList.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {statsList.map((item) => (
            <StatsCard key={item.label} label={item.label} value={item.value} />
          ))}
        </div>
      )}

      {data && Array.isArray(data) && data.length > 0 && <DataTable data={data} />}

      {renderChart(chartConfig, data || undefined)}
      {pendingChartConfig && (
        <div className="text-sm text-gray-600">Diagramma ko‘rsatish uchun agentga "yes" yoki "no" deb yozing.</div>
      )}

      {ticket && (
        <div className="card p-4">
          <h3 className="font-semibold mb-1">Yangi ticket</h3>
          <p className="text-sm">ID: {ticket.id} — {ticket.status}</p>
          <p className="text-sm text-gray-600 mt-1">{ticket.subject}</p>
        </div>
      )}
    </div>
  );
}
