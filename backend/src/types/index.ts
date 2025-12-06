export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChartConfig {
  type: 'line' | 'bar' | 'pie';
  xKey: string;
  yKey: string;
  title: string;
  description?: string;
}

export interface AgentResponse {
  messages: ChatMessage[];
  data?: any;
  stats?: any;
  ticket?: any;
  chartConfig?: ChartConfig | null;
}
