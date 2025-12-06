export function summarizeMonthlyStats(stats: { month: string; orders: number; revenue: number }[]) {
  if (!stats.length) return { totalOrders: 0, totalRevenue: 0, bestMonth: null };
  const totalOrders = stats.reduce((acc, item) => acc + item.orders, 0);
  const totalRevenue = stats.reduce((acc, item) => acc + item.revenue, 0);
  const bestMonth = stats.reduce((prev, curr) => (curr.revenue > prev.revenue ? curr : prev));
  return { totalOrders, totalRevenue, bestMonth };
}

export function summarizeWeeklyStats(stats: { week: string; orders: number; revenue: number }[]) {
  if (!stats.length) return { totalOrders: 0, totalRevenue: 0, bestWeek: null };
  const totalOrders = stats.reduce((acc, item) => acc + item.orders, 0);
  const totalRevenue = stats.reduce((acc, item) => acc + item.revenue, 0);
  const bestWeek = stats.reduce((prev, curr) => (curr.revenue > prev.revenue ? curr : prev));
  return { totalOrders, totalRevenue, bestWeek };
}

export function summarizeCategoryStats(stats: { category: string; total: number }[]) {
  if (!stats.length) return { totalRevenue: 0, topCategory: null };
  const totalRevenue = stats.reduce((acc, item) => acc + item.total, 0);
  const topCategory = stats.reduce((prev, curr) => (curr.total > prev.total ? curr : prev));
  return { totalRevenue, topCategory };
}

export function summarizeTopList<T extends { revenue?: number; totalRevenue?: number; sold?: number }>(
  stats: T[],
) {
  if (!stats.length) return { best: null };
  const best = stats.reduce((prev, curr) => {
    const prevVal = prev.revenue ?? prev.totalRevenue ?? prev.sold ?? 0;
    const currVal = curr.revenue ?? curr.totalRevenue ?? curr.sold ?? 0;
    return currVal > prevVal ? curr : prev;
  });
  return { best };
}
