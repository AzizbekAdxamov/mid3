import Groq from 'groq-sdk';
import prisma from '../config/db';
import {
  getCategorySales,
  getDataStats,
  getMonthlyOrderStats,
  getProducts,
  getTopCustomers,
  getTopSellingProducts,
  getUsers,
  getWeeklyOrderStats,
  runRawSQL,
  searchOrdersByDateRange,
} from './tools';
import { AgentResponse, ChartConfig, ChatMessage } from '../types';
import {
  summarizeCategoryStats,
  summarizeMonthlyStats,
  summarizeTopList,
  summarizeWeeklyStats,
} from '../utils/trendAnalyst';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

interface IntentPayload {
  intent: string;
  category?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  trendType?: string | null;
  sql?: string | null;
}

async function detectIntent(userMessage: string): Promise<IntentPayload> {
  const systemPrompt = `Siz Data Insights ilovasining yordamchi agentisiz. Faqat JSON qaytaring.
  
  Format:
  {
    "intent": "get_stats" | "get_users" | "get_orders" | "get_products" | "get_trends" | "get_top_customers" | "sql_query" | "create_ticket" | "general_ai_answer",
    "category": null,
    "minPrice": null,
    "maxPrice": null,
    "startDate": null,
    "endDate": null,
    "trendType": "monthly" | "weekly" | "category" | "product" | "",
    "sql": ""
  }

  Faqat foydalanuvchi matniga qarab qiymatlarni to'ldiring.`;

  const completion = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
  });

  const raw = completion.choices[0]?.message?.content || '{}';
  const parsed = JSON.parse(raw) as IntentPayload;
  console.log('INTENT:', parsed);
  return parsed;
}

function buildMessage(content: string): ChatMessage[] {
  return [{ role: 'assistant', content }];
}

function makeChartConfig(type: ChartConfig['type'], xKey: string, yKey: string, title: string): ChartConfig {
  return { type, xKey, yKey, title };
}

export async function runAgent(userMessage: string): Promise<AgentResponse> {
  console.log('USER:', userMessage);

  // Simple yes/no handling without context storage is delegated to frontend.
  const intent = await detectIntent(userMessage);

  try {
    switch (intent.intent) {
      case 'sql_query': {
        if (!intent.sql) {
          return { messages: buildMessage('SQL matni topilmadi. Faqat SELECT soʻrovlarini yuboring.') };
        }
        try {
          const data = await runRawSQL(intent.sql);
          return {
            messages: buildMessage('SQL natijalari tayyor. Har bir qiymat bazadan olindi.'),
            data,
          };
        } catch (err) {
          console.error(err);
          return { messages: buildMessage("Bu SQL xavfli yoki noto‘g‘ri. Faqat SELECT so‘rovlariga ruxsat beriladi.") };
        }
      }
      case 'get_stats': {
        const stats = await getDataStats();
        const message = `Mana asosiy statistikalar: foydalanuvchilar — ${stats.totalUsers} ta, mahsulotlar — ${stats.totalProducts} ta, buyurtmalar — ${stats.totalOrders} ta, jami daromad — $${stats.totalRevenue}.`;
        return { messages: buildMessage(message), stats };
      }
      case 'get_users': {
        const data = await getUsers();
        const message = `Umumiy ${data.length} ta foydalanuvchi topildi.`;
        return { messages: buildMessage(message), data };
      }
      case 'get_orders': {
        if (!intent.startDate || !intent.endDate) {
          return { messages: buildMessage("Iltimos, sanalar oralig'ini YYYY-MM-DD formatida kiriting.") };
        }
        const { orders, totalOrders, totalRevenue } = await searchOrdersByDateRange(intent.startDate, intent.endDate);
        const message = `${intent.startDate} — ${intent.endDate} oralig‘ida ${totalOrders} ta buyurtma topildi. Umumiy daromad: $${totalRevenue}.`;
        return { messages: buildMessage(message), data: orders, stats: { totalOrders, totalRevenue } };
      }
      case 'get_products': {
        const data = await getProducts({ category: intent.category, minPrice: intent.minPrice ?? undefined, maxPrice: intent.maxPrice ?? undefined });
        const message = `Topildi: ${data.length} ta mahsulot.`;
        return { messages: buildMessage(message), data };
      }
      case 'get_trends': {
        if (intent.trendType === 'monthly') {
          const stats = await getMonthlyOrderStats();
          const summary = summarizeMonthlyStats(stats);
          const message = `Oylik trend tayyor. Eng yuqori daromad oyi ${summary.bestMonth?.month ?? 'nomaʼlum'}, umumiy daromad $${summary.totalRevenue}. Diagramma ko‘rsatib beraymi? 'yes' yoki 'no' deb yozing.`;
          return {
            messages: buildMessage(message),
            data: stats,
            stats: summary,
            chartConfig: makeChartConfig('line', 'month', 'revenue', "Oylik daromad trendi"),
          };
        }
        if (intent.trendType === 'weekly') {
          const stats = await getWeeklyOrderStats();
          const summary = summarizeWeeklyStats(stats);
          const message = `Haftalik trend tayyor. Eng yuqori daromad haftasi ${summary.bestWeek?.week ?? 'nomaʼlum'}, umumiy daromad $${summary.totalRevenue}. Diagramma ko‘rsatib beraymi? 'yes' yoki 'no' deb yozing.`;
          return {
            messages: buildMessage(message),
            data: stats,
            stats: summary,
            chartConfig: makeChartConfig('line', 'week', 'revenue', "Haftalik daromad trendi"),
          };
        }
        if (intent.trendType === 'category') {
          const stats = await getCategorySales();
          const summary = summarizeCategoryStats(stats);
          const message = `Kategoriya bo‘yicha savdo tayyor. Eng kuchli kategoriya ${summary.topCategory?.category ?? 'nomaʼlum'}, umumiy daromad $${summary.totalRevenue}. Diagramma ko‘rsatib beraymi? 'yes' yoki 'no' deb yozing.`;
          return {
            messages: buildMessage(message),
            data: stats,
            stats: summary,
            chartConfig: makeChartConfig('bar', 'category', 'total', 'Kategoriya bo‘yicha daromad'),
          };
        }
        if (intent.trendType === 'product') {
          const stats = await getTopSellingProducts();
          const summary = summarizeTopList(stats);
          const message = `Eng ko‘p sotilgan mahsulotlar ro‘yxati tayyor. Eng yuqori ${summary.best?.name ?? 'nomaʼlum'}. Diagramma ko‘rsatib beraymi? 'yes' yoki 'no' deb yozing.`;
          return {
            messages: buildMessage(message),
            data: stats,
            stats: summary,
            chartConfig: makeChartConfig('bar', 'name', 'revenue', 'Eng ko‘p sotilgan mahsulotlar'),
          };
        }
        return { messages: buildMessage('Qaysi trend kerakligini aniqlay olmadim. "monthly", "weekly" yoki "category" deb ko‘rsating.') };
      }
      case 'get_top_customers': {
        const data = await getTopCustomers(10);
        const message = "Mana eng ko‘p xarid qilgan 10 ta xaridor. Jadvalda buyurtmalar soni va umumiy daromad ko‘rsatilgan. Ularni diagramma (bar chart) ko‘rinishida ham ko‘rsatib beraymi? 'yes' yoki 'no' deb yozing.";
        return {
          messages: buildMessage(message),
          data,
          chartConfig: makeChartConfig('bar', 'customerName', 'totalRevenue', "Eng ko‘p xarid qilgan 10 ta xaridor (daromad bo‘yicha)"),
        };
      }
      case 'create_ticket': {
        const subject = `So‘rov: ${userMessage.slice(0, 50)}`;
        const description = userMessage;
        const ticket = await prisma.ticket.create({ data: { subject, description } });
        const message = `📝 Support ticket yaratildi: #${ticket.id} (holati: ${ticket.status}).`;
        return { messages: buildMessage(message), ticket };
      }
      case 'general_ai_answer': {
        const completion = await groq.chat.completions.create({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content:
                'Siz Data Insights ilovasining yordamchisiz. Javoblarni faqat o‘zbek tilida bering. Agar aniq raqam so‘ralsa va bazaga murojaat qilish kerak bo‘lsa, o‘zingizdan raqam o‘ylab topmang, balki bazadan foydalanish kerakligini tushuntiring.',
            },
            { role: 'user', content: userMessage },
          ],
        });
        const content = completion.choices[0]?.message?.content ?? 'Javob topilmadi.';
        return { messages: buildMessage(content) };
      }
      default:
        return { messages: buildMessage('So‘rovni tushunmadim. Iltimos, qayta yuboring.') };
    }
  } catch (error) {
    console.error('Agent error:', error);
    return { messages: buildMessage('Xatolik yuz berdi. Keyinroq urinib ko‘ring.') };
  }
}
